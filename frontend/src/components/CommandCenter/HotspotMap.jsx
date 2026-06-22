import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  RefreshCw, 
  AlertTriangle, 
  MapPin, 
  ShieldAlert, 
  Maximize2,
  X,
  Plus,
  Minus
} from 'lucide-react';
import { calculateParkingImpactScore, getExpectedTrafficImpactIfIgnored } from '../../utils/calculations';
import { formatPriority } from '../../utils/formatters';

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
const TILE_ATTRIB = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

export default function HotspotMap({ 
  hotspots = [], 
  stations = [], 
  allocations = [],
  selectedHotspot = null, 
  onSelectHotspot, 
  pageType = 'CommandCenter'
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({ hotspots: [], stations: [], routes: [] });

  const [activePriorities, setActivePriorities] = useState({
    P1: true,
    P2: true,
    P3: true,
    P4: true
  });

  // Local state for clicking on a hotspot to show "HOTSPOT BRIEF"
  const [briefedHotspot, setBriefedHotspot] = useState(null);

  // Synchronize briefedHotspot with selectedHotspot from parent
  useEffect(() => {
    if (selectedHotspot) {
      setBriefedHotspot(selectedHotspot);
    }
  }, [selectedHotspot]);

  // Leaflet initialization
  useEffect(() => {
    if (!mapContainerRef.current) return;
    
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        center: [12.9716, 77.5946],
        zoom: 12,
        zoomControl: false, 
      });

      L.tileLayer(TILE_URL, {
        attribution: TILE_ATTRIB,
        subdomains: 'abcd',
        maxZoom: 20
      }).addTo(mapRef.current);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Filter hotspots based on active priority states
  const filteredHotspots = hotspots.filter(h => activePriorities[h.priority]);

  // Update map markers when data or filters change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear old layers
    layersRef.current.hotspots.forEach(l => map.removeLayer(l));
    layersRef.current.stations.forEach(l => map.removeLayer(l));
    layersRef.current.routes.forEach(l => map.removeLayer(l));

    layersRef.current.hotspots = [];
    layersRef.current.stations = [];
    layersRef.current.routes = [];

    // Render Hotspots
    filteredHotspots.forEach(h => {
      const lat = parseFloat(h.lat_round);
      const lon = parseFloat(h.lon_round);
      if (isNaN(lat) || isNaN(lon)) return;

      const count = parseInt(h.violation_count) || 1;
      const prio = h.priority || 'P4';
      
      const radius = Math.min(22, Math.max(7, 5 + Math.log2(count) * 2.5));

      let color = '#64748B'; 
      if (prio === 'P1') color = '#DC2626';
      else if (prio === 'P2') color = '#EA580C';
      else if (prio === 'P3') color = '#2563EB';

      const isSelected = briefedHotspot && 
        parseFloat(briefedHotspot.lat_round) === lat && 
        parseFloat(briefedHotspot.lon_round) === lon;

      const marker = L.circleMarker([lat, lon], {
        radius: radius,
        fillColor: color,
        color: isSelected ? '#0F172A' : color,
        weight: isSelected ? 3.5 : 1.2,
        opacity: 1,
        fillOpacity: isSelected ? 0.85 : 0.45,
      });

      marker.on('click', () => {
        setBriefedHotspot(h);
        if (onSelectHotspot) onSelectHotspot(h);
      });

      // Operational tooltip layout (Sector Name, Priority, Violations, Parking Impact Score)
      const scoreObj = calculateParkingImpactScore(h.violation_count, h.parking_impact_score || h.impact_score || h.intelligence_score, h.vehicle_diversity, h.violation_diversity, h.police_station);
      const score = scoreObj.totalScore;
      const prioText = formatPriority(prio);
      marker.bindTooltip(
        `<div style="padding: 4px; font-family: 'Inter', sans-serif;">
          <div style="font-weight:700; font-size:12px; color:#1E3A5F; margin-bottom:4px;">${h.police_station} Sector</div>
          <div style="font-size:11px; margin-bottom:2px;"><b>Priority:</b> <span style="font-weight:700; color:${color}">${prioText}</span></div>
          <div style="font-size:11px; margin-bottom:2px;"><b>Parking Impact Score:</b> <b>${score}/100</b></div>
          <div style="font-size:11px;"><b>Violations:</b> ${count}</div>
          ${h.why_it_matters ? `<div style="font-size:10.5px; margin-top:4px; color:#64748B; max-width:200px;">${h.why_it_matters}</div>` : ''}
        </div>`,
        { direction: 'top', offset: [0, -5] }
      );

      marker.addTo(map);
      layersRef.current.hotspots.push(marker);
    });

    // Render Stations
    stations.forEach(s => {
      const lat = parseFloat(s.centroid_lat);
      const lon = parseFloat(s.centroid_lon);
      if (isNaN(lat) || isNaN(lon)) return;

      const isOverloaded = parseFloat(s.demand_pressure) > 0.75;
      const color = isOverloaded ? '#DC2626' : '#1E3A5F';

      const marker = L.circleMarker([lat, lon], {
        radius: 6,
        fillColor: '#FFFFFF',
        color: color,
        weight: 3.5,
        opacity: 1,
        fillOpacity: 1,
      });

      marker.bindTooltip(
        `<div>
          <div style="font-weight:700; font-size:12px; color:${color}">${s.police_station} Station</div>
          <div style="font-size:11px">Load Index: <b>${parseFloat(s.demand_pressure).toFixed(2)}</b></div>
        </div>`,
        { direction: 'top' }
      );

      marker.addTo(map);
      layersRef.current.stations.push(marker);
    });

    // Render Mutual Aid Routes
    if (pageType === 'ResourceCommand' && allocations && allocations.length > 0) {
      allocations.forEach(a => {
        if (a.status === 'ALLOCATED') {
          const recipient = stations.find(s => s.police_station === a.overloaded_station);
          const provider = stations.find(s => s.police_station === a.backup_station);

          if (recipient && provider) {
            const lat1 = parseFloat(provider.centroid_lat);
            const lon1 = parseFloat(provider.centroid_lon);
            const lat2 = parseFloat(recipient.centroid_lat);
            const lon2 = parseFloat(recipient.centroid_lon);

            if (!isNaN(lat1) && !isNaN(lon1) && !isNaN(lat2) && !isNaN(lon2)) {
              const line = L.polyline([[lat1, lon1], [lat2, lon2]], {
                color: '#2563EB',
                weight: 2.5,
                dashArray: '6, 8',
                opacity: 0.9
              });

              line.bindTooltip(
                `<div>
                  <div style="font-weight:700; font-size:10px; color:#2563EB">MUTUAL AID ROUTE</div>
                  <div style="font-size:10.5px">From Backup: <b>${a.backup_station}</b></div>
                  <div style="font-size:10.5px">To Overloaded: <b>${a.overloaded_station}</b></div>
                  <div style="font-size:10.5px; margin-top:2px">Status: <b>Active Backup Routing</b></div>
                </div>`
              );

              line.addTo(map);
              layersRef.current.routes.push(line);
            }
          }
        }
      });
    }

  }, [filteredHotspots, stations, briefedHotspot, pageType, allocations]);

  // Action: Reset View
  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    
    if (hotspots.length > 0) {
      const validCoords = hotspots
        .map(h => [parseFloat(h.lat_round), parseFloat(h.lon_round)])
        .filter(coord => !isNaN(coord[0]) && !isNaN(coord[1]));
        
      if (validCoords.length > 0) {
        map.fitBounds(L.latLngBounds(validCoords), { padding: [40, 40] });
      }
    } else {
      map.setView([12.9716, 77.5946], 12);
    }
  };

  // Action: Focus Highest Risk Hotspot
  const handleFocusHighestRisk = () => {
    const map = mapRef.current;
    if (!map || hotspots.length === 0) return;

    const sorted = [...hotspots].sort((a, b) => {
      const valA = parseInt(a.violation_count) || 0;
      const valB = parseInt(b.violation_count) || 0;
      return valB - valA;
    });

    const target = sorted[0];
    const lat = parseFloat(target.lat_round);
    const lon = parseFloat(target.lon_round);

    if (!isNaN(lat) && !isNaN(lon)) {
      setBriefedHotspot(target);
      if (onSelectHotspot) onSelectHotspot(target);
      map.setView([lat, lon], 15, { animate: true });
    }
  };

  // Action: Focus Overloaded Stations
  const handleFocusOverloadedStations = () => {
    const map = mapRef.current;
    if (!map || stations.length === 0) return;

    const overloaded = stations.filter(s => parseFloat(s.demand_pressure) > 0.75);
    if (overloaded.length === 0) return;

    const coords = overloaded
      .map(s => [parseFloat(s.centroid_lat), parseFloat(s.centroid_lon)])
      .filter(coord => !isNaN(coord[0]) && !isNaN(coord[1]));

    if (coords.length > 0) {
      map.fitBounds(L.latLngBounds(coords), { padding: [50, 50] });
    }
  };

  const togglePriority = (prio) => {
    setActivePriorities(prev => ({
      ...prev,
      [prio]: !prev[prio]
    }));
  };

  // Auto zoom on selectedHotspot from parent
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedHotspot) return;

    const lat = parseFloat(selectedHotspot.lat_round);
    const lon = parseFloat(selectedHotspot.lon_round);

    if (!isNaN(lat) && !isNaN(lon)) {
      map.setView([lat, lon], 15, { animate: true });
    }
  }, [selectedHotspot]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Map Action Bar & Filters Overlay */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        right: '12px',
        zIndex: 1000,
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        padding: '10px 14px',
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        border: '1px solid var(--border-color)',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Map Operations */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button 
            onClick={handleResetView} 
            className="btn-primary" 
            style={{ padding: '6px 12px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <Maximize2 size={12} />
            <span>Reset View</span>
          </button>
          <button 
            onClick={handleFocusHighestRisk} 
            className="btn-primary" 
            style={{ padding: '6px 12px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--color-critical)' }}
          >
            <AlertTriangle size={12} />
            <span>Focus Max Risk</span>
          </button>
          <button 
            onClick={handleFocusOverloadedStations} 
            className="btn-primary" 
            style={{ padding: '6px 12px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--color-warning)' }}
          >
            <ShieldAlert size={12} />
            <span>Focus Overloaded</span>
          </button>
          <button 
            onClick={() => { setBriefedHotspot(null); if (onSelectHotspot) onSelectHotspot(null); }} 
            className="btn-primary" 
            style={{ padding: '6px 12px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#64748B' }}
          >
            <X size={12} />
            <span>Clear Selection</span>
          </button>
        </div>

        {/* Priority Filter Toggles */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <span style={{ fontSize: '10.5px', fontWeight: 'bold', color: 'var(--color-text-secondary)', marginRight: '4px' }}>SECTORS:</span>
          {Object.keys(activePriorities).map(prio => {
            const isActive = activePriorities[prio];
            let color = '#64748B';
            if (prio === 'P1') color = '#DC2626';
            else if (prio === 'P2') color = '#EA580C';
            else if (prio === 'P3') color = '#2563EB';

            return (
              <button
                key={prio}
                onClick={() => togglePriority(prio)}
                style={{
                  padding: '4px 8px',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  borderRadius: '4px',
                  border: `1px solid ${color}`,
                  backgroundColor: isActive ? color : 'transparent',
                  color: isActive ? '#FFFFFF' : color,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
              >
                {prio}
              </button>
            );
          })}
        </div>
      </div>

      {/* Map Leaflet Container */}
      <div ref={mapContainerRef} className="leaflet-container" style={{ flexGrow: 1, borderRadius: '6px', overflow: 'hidden' }} />

      {/* OPERATIONAL LEGEND */}
      <div style={{
        position: 'absolute',
        bottom: briefedHotspot ? '200px' : '16px',
        right: '16px',
        zIndex: 1000,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        padding: '10px 12px',
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        border: '1px solid var(--border-color)',
        fontSize: '11px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        pointerEvents: 'none',
        transition: 'bottom 0.2s ease'
      }}>
        <div style={{ fontWeight: 'bold', color: 'var(--color-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px', textTransform: 'uppercase', fontSize: '9px', letterSpacing: '0.05em' }}>
          Operational Legend
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#DC2626', display: 'inline-block' }} />
          <b>P1</b>: Critical Impact Zone
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#EA580C', display: 'inline-block' }} />
          <span><b>P2</b>: High Impact Zone</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#2563EB', display: 'inline-block' }} />
          <span><b>P3</b>: Moderate Impact Zone</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#64748B', display: 'inline-block' }} />
          <span><b>P4</b>: Routine Monitoring Zone</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', borderTop: '1px solid var(--border-color)', paddingTop: '4px', marginTop: '2px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#FFFFFF', border: '2px solid #1E3A5F', display: 'inline-block' }} />
          <span>Police Station Centroid</span>
        </div>
      </div>

      {/* HOTSPOT BRIEF PANEL */}
      {briefedHotspot && (
        <div style={{
          position: 'absolute',
          bottom: '12px',
          left: '12px',
          right: '12px',
          zIndex: 1000,
          backgroundColor: '#FFFFFF',
          borderRadius: '6px',
          boxShadow: '0 -2px 16px rgba(0, 0, 0, 0.15)',
          border: '1px solid var(--border-color)',
          borderLeft: `5px solid ${briefedHotspot.priority === 'P1' ? '#DC2626' : briefedHotspot.priority === 'P2' ? '#EA580C' : '#2563EB'}`,
          padding: '16px',
          animation: 'slideUp 0.2s ease-out',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h4 style={{ margin: 0, color: 'var(--color-primary)', fontWeight: 'bold', fontSize: '13.5px' }}>
                HOTSPOT DISPATCH BRIEF — {briefedHotspot.police_station.toUpperCase()} SECTOR
              </h4>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                GPS: {parseFloat(briefedHotspot.lat_round).toFixed(4)}, {parseFloat(briefedHotspot.lon_round).toFixed(4)}
              </span>
            </div>
            <button 
              onClick={() => setBriefedHotspot(null)} 
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', fontSize: '12px' }}>
            <div>
              <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Parking Impact Score</span>
              <strong style={{ fontSize: '14px', color: 'var(--color-critical)' }}>{calculateParkingImpactScore(briefedHotspot.violation_count, briefedHotspot.parking_impact_score || briefedHotspot.impact_score || briefedHotspot.intelligence_score, briefedHotspot.vehicle_diversity, briefedHotspot.violation_diversity, briefedHotspot.police_station).totalScore}/100</strong>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Violation Intensity</span>
              <strong style={{ fontSize: '14px', color: 'var(--color-text)' }}>{calculateParkingImpactScore(briefedHotspot.violation_count, briefedHotspot.parking_impact_score || briefedHotspot.impact_score || briefedHotspot.intelligence_score, briefedHotspot.vehicle_diversity, briefedHotspot.violation_diversity, briefedHotspot.police_station).breakdown.violationIntensity}/30</strong>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Predicted Demand</span>
              <strong style={{ fontSize: '14px', color: 'var(--color-text)' }}>{calculateParkingImpactScore(briefedHotspot.violation_count, briefedHotspot.parking_impact_score || briefedHotspot.impact_score || briefedHotspot.intelligence_score, briefedHotspot.vehicle_diversity, briefedHotspot.violation_diversity, briefedHotspot.police_station).breakdown.trafficDemand}/30</strong>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '10px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Lane Availability</span>
              <strong style={{ fontSize: '14px', color: 'var(--color-text)' }}>{calculateParkingImpactScore(briefedHotspot.violation_count, briefedHotspot.parking_impact_score || briefedHotspot.impact_score || briefedHotspot.intelligence_score, briefedHotspot.vehicle_diversity, briefedHotspot.violation_diversity, briefedHotspot.police_station).breakdown.laneAvailability}/20</strong>
            </div>
          </div>

          <div style={{ padding: '8px 12px', backgroundColor: 'var(--color-warning-bg)', border: '1px solid rgba(234, 88, 12, 0.2)', borderRadius: '4px', fontSize: '12px' }}>
            <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>Why was this hotspot prioritized?</span>{' '}
            <span style={{ color: 'var(--color-text)', fontWeight: 500 }}>
              This corridor exhibits a high Parking Impact Score driven by {briefedHotspot.violation_count} active infractions on road type scoring {calculateParkingImpactScore(briefedHotspot.violation_count, briefedHotspot.parking_impact_score || briefedHotspot.impact_score || briefedHotspot.intelligence_score, briefedHotspot.vehicle_diversity, briefedHotspot.violation_diversity, briefedHotspot.police_station).breakdown.roadCharacteristics}/20.
            </span>
          </div>

          <div style={{ paddingTop: '8px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12.5px', color: 'var(--color-primary)', fontWeight: 600 }}>
              Action Directive: {formatPriority(briefedHotspot.priority)}
            </span>
            <button 
              onClick={() => {
                if (onSelectHotspot) onSelectHotspot(briefedHotspot);
              }}
              className="btn-primary" 
              style={{ width: 'auto', padding: '4px 12px', fontSize: '11px' }}
            >
              Analyze Hotspot
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
