import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Maximize2, AlertTriangle, Shield, MapPin, Eye } from 'lucide-react';

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
const TILE_ATTRIB = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

export default function HotspotMap({ 
  hotspots = [], 
  selectedHotspot = null, 
  onSelectHotspot, 
  selectedCoords = null,
  onSelectCoordinate,
  mapNoiseFilter,
  onMapNoiseFilterChange
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  
  // Keep layers in persistent layer groups
  const sectorLayerGroupRef = useRef(null);
  const activeSelectionLayerGroupRef = useRef(null);

  // 1. Initial Map Creation
  useEffect(() => {
    if (!mapContainerRef.current) return;
    
    if (!mapRef.current) {
      console.log("[HotspotMap] Initializing Leaflet MapContainer...");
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

      sectorLayerGroupRef.current = L.layerGroup().addTo(mapRef.current);
      activeSelectionLayerGroupRef.current = L.layerGroup().addTo(mapRef.current);

      mapRef.current.on('click', (e) => {
        const { lat, lng } = e.latlng;
        if (onSelectCoordinate) {
          onSelectCoordinate(lat, lng);
        }
      });
    }

    return () => {
      if (mapRef.current) {
        console.log("[HotspotMap] Destroying map instance on unmount.");
        mapRef.current.off('click');
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // 2. Render Sector Markers & Focus Ring Highlights
  useEffect(() => {
    const map = mapRef.current;
    const sectorGroup = sectorLayerGroupRef.current;
    if (!map || !sectorGroup) return;

    sectorGroup.clearLayers();

    hotspots.forEach(s => {
      const lat = parseFloat(s.lat_round);
      const lon = parseFloat(s.lon_round);
      if (isNaN(lat) || isNaN(lon)) return;

      const eligible = s.eligible;
      const count = s.violation_count || 0;
      
      let color = '#DC2626'; // Red
      let confidenceText = 'LOW';
      if (eligible) {
        color = '#16A34A'; // Green
        confidenceText = 'HIGH';
      } else if (count >= 50) {
        color = '#D97706'; // Amber
        confidenceText = 'MEDIUM';
      }

      // Draw Sector Centroid Marker
      const marker = L.circleMarker([lat, lon], {
        radius: s.constituent_locations && s.constituent_locations.length > 1 ? 12 : 8,
        fillColor: color,
        color: '#FFFFFF',
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.8
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (onSelectHotspot) {
          onSelectHotspot(s);
        }
      });

      // Format constituent location rows for popup transparency
      let constituentRows = "";
      if (s.constituent_locations && s.constituent_locations.length > 0) {
        constituentRows = s.constituent_locations.map(loc => 
          `<div style="font-size: 10px; border-bottom: 1px solid #F1F5F9; padding: 2px 0; display: flex; justify-content: space-between; gap: 8px;">
            <span>📍 ${loc.lat.toFixed(3)}, ${loc.lon.toFixed(3)}</span>
            <b>Vol: ${loc.violation_count}</b>
          </div>`
        ).join('');
      }

      marker.bindTooltip(
        `<div style="padding: 6px 10px; font-family: 'Inter', sans-serif; line-height: 1.4; max-width: 250px;">
          <div style="font-weight:700; font-size:12.5px; color:#0F172A; margin-bottom:4px; border-bottom:1px solid #E2E8F0; padding-bottom:2px; display:flex; justify-content:space-between;">
            <span>${s.police_station}</span>
          </div>
          <div style="font-size:11px; color:#475569;"><b>Aggregated Violations:</b> ${s.violation_count}</div>
          <div style="font-size:11px; color:#475569;"><b>Observation Span:</b> ${s.observation_span_days} days</div>
          <div style="font-size:11px; color:#475569; margin-bottom:4px;">
            <b>Evidence Readiness:</b> 
            <span style="font-weight:700; color:${color}">${confidenceText}</span>
          </div>
          ${constituentRows ? `
            <div style="font-weight:700; font-size:10.5px; color:#0F172A; margin-top:6px; margin-bottom:2px; text-transform:uppercase;">Constituent Sites (${s.constituent_locations.length}):</div>
            <div style="max-height: 80px; overflow-y: auto;">
              ${constituentRows}
            </div>
          ` : ''}
        </div>`,
        { direction: 'top', offset: [0, -5] }
      );

      marker.addTo(sectorGroup);
    });

  }, [hotspots]);

  // 3. Selection overlays (Highlights selected sector focus boundary)
  useEffect(() => {
    const map = mapRef.current;
    const activeGroup = activeSelectionLayerGroupRef.current;
    if (!map || !activeGroup) return;

    activeGroup.clearLayers();

    if (selectedCoords) {
      L.circleMarker([selectedCoords.lat, selectedCoords.lng], {
        radius: 6,
        fillColor: '#E11D48',
        color: '#FFFFFF',
        weight: 1.5,
        fillOpacity: 1.0
      }).addTo(activeGroup);
    }

    if (selectedHotspot) {
      const lat = parseFloat(selectedHotspot.lat_round);
      const lon = parseFloat(selectedHotspot.lon_round);
      if (!isNaN(lat) && !isNaN(lon)) {
        // Draw sector focus ring (250m)
        L.circle([lat, lon], {
          radius: 250,
          color: '#E11D48',
          fillColor: '#E11D48',
          weight: 3,
          opacity: 0.9,
          fillOpacity: 0.05,
          dashArray: '5, 5'
        }).addTo(activeGroup);

        // Also draw lines connecting constituent locations to center if any
        if (selectedHotspot.constituent_locations) {
          selectedHotspot.constituent_locations.forEach(loc => {
            L.polyline([[lat, lon], [loc.lat, loc.lon]], {
              color: '#E11D48',
              weight: 1.5,
              opacity: 0.6
            }).addTo(activeGroup);

            L.circleMarker([loc.lat, loc.lon], {
              radius: 4,
              fillColor: '#E11D48',
              color: '#FFFFFF',
              weight: 1,
              fillOpacity: 0.8
            }).addTo(activeGroup);
          });
        }
      }
    }
  }, [selectedCoords, selectedHotspot]);

  // View control actions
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

  const handleFocusHighestRisk = () => {
    const map = mapRef.current;
    if (!map || hotspots.length === 0) return;

    const sorted = [...hotspots].sort((a, b) => (b.violation_count || 0) - (a.violation_count || 0));
    const target = sorted[0];
    const lat = parseFloat(target.lat_round);
    const lon = parseFloat(target.lon_round);

    if (!isNaN(lat) && !isNaN(lon)) {
      if (onSelectHotspot) onSelectHotspot(target);
      map.setView([lat, lon], 14, { animate: true });
    }
  };

  // Zoom to selected hotspot
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedHotspot) return;

    const lat = parseFloat(selectedHotspot.lat_round);
    const lon = parseFloat(selectedHotspot.lon_round);

    if (!isNaN(lat) && !isNaN(lon)) {
      map.setView([lat, lon], 14, { animate: true });
    }
  }, [selectedHotspot]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Map Action Bar Overlay */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        right: '12px',
        zIndex: 1000,
        display: 'flex',
        gap: '8px',
        backgroundColor: '#FFFFFF',
        padding: '8px 12px',
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        border: '1px solid var(--border-color)',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button 
            onClick={handleResetView} 
            className="btn-primary" 
            style={{ padding: '4px 10px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <Maximize2 size={12} />
            <span>Reset View</span>
          </button>
          <button 
            onClick={handleFocusHighestRisk} 
            className="btn-primary" 
            style={{ padding: '4px 10px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--color-critical)' }}
          >
            <AlertTriangle size={12} />
            <span>Focus Max Activity</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', fontSize: '11px', fontWeight: 'bold' }}>
          {/* Priority filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Filter Priority:</span>
            <select
              value={mapNoiseFilter}
              onChange={(e) => onMapNoiseFilterChange(e.target.value)}
              style={{
                padding: '2px 6px',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                fontSize: '11px',
                fontWeight: 'bold',
                backgroundColor: '#F8FAFC'
              }}
            >
              <option value="Top 10">Top 10</option>
              <option value="Top 25">Top 25</option>
              <option value="Top 50">Top 50</option>
              <option value="All">All Sectors</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16A34A', display: 'inline-block' }} />
              <span>Forecast Ready</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#D97706', display: 'inline-block' }} />
              <span>Med Evidence</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#DC2626', display: 'inline-block' }} />
              <span>Low Evidence</span>
            </div>
          </div>
        </div>
      </div>

      {/* Map Leaflet Container */}
      <div ref={mapContainerRef} className="leaflet-container" style={{ flexGrow: 1, borderRadius: '6px', overflow: 'hidden' }} />
    </div>
  );
}
