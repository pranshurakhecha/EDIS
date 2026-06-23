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
  onMapNoiseFilterChange,
  isMapExpanded = false,
  onToggleExpand,
  detailLevel = '1',
  setDetailLevel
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
        preferCanvas: true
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

  // Handle container resizing when map is expanded
  useEffect(() => {
    const map = mapRef.current;
    if (map) {
      setTimeout(() => {
        map.invalidateSize();
      }, 350); // Wait for transition animation to complete
    }
  }, [isMapExpanded]);

  // 2. Render Sector Markers & Focus Ring Highlights
  useEffect(() => {
    const map = mapRef.current;
    const sectorGroup = sectorLayerGroupRef.current;
    if (!map || !sectorGroup) return;

    // Temporarily remove from map to prevent canvas redraw loops during marker insertion
    sectorGroup.remove();
    sectorGroup.clearLayers();

    // If we are at L4 and a sector is selected, do not let the user visit or view other hotspots
    const visibleHotspots = (detailLevel === '4' && selectedHotspot)
      ? hotspots.filter(s => 
          Math.abs(parseFloat(s.lat_round) - parseFloat(selectedHotspot.lat_round)) < 0.001 &&
          Math.abs(parseFloat(s.lon_round) - parseFloat(selectedHotspot.lon_round)) < 0.001
        )
      : hotspots;

    visibleHotspots.forEach(s => {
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

      // Optimisation: Only format constituent list details when detail level is high/L4 to avoid heavy HTML rendering overhead in L1/L2/L3 hovers.
      let constituentRows = "";
      if (detailLevel === '4' && s.constituent_locations && s.constituent_locations.length > 0) {
        constituentRows = s.constituent_locations.map(loc => 
          `<div style="font-size: 10px; border-bottom: 1px solid #F1F5F9; padding: 2px 0; display: flex; justify-content: space-between; gap: 8px;">
            <span>📍 ${loc.lat.toFixed(3)}, ${loc.lon.toFixed(3)}</span>
            <b>Vol: ${loc.violation_count}</b>
          </div>`
        ).join('');
      }

      const totalConstituentsText = s.constituent_locations ? s.constituent_locations.length : 0;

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
            <div style="font-weight:700; font-size:10.5px; color:#0F172A; margin-top:6px; margin-bottom:2px; text-transform:uppercase;">Constituent Sites (${totalConstituentsText}):</div>
            <div style="max-height: 80px; overflow-y: auto;">
              ${constituentRows}
            </div>
          ` : `<div style="font-size: 9.5px; color: #64748B; border-top: 1px dashed #E2E8F0; padding-top: 4px; margin-top: 4px;">Contains <b>${totalConstituentsText}</b> constituent hotspot locations.</div>`}
        </div>`,
        { direction: 'bottom', offset: [0, 10], sticky: true }
      );

      marker.addTo(sectorGroup);
    });

    // Add back to map in a single drawing pass
    sectorGroup.addTo(map);

  }, [hotspots, detailLevel, selectedHotspot]);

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
        // Draw sector focus ring (Level 1+)
        L.circle([lat, lon], {
          radius: 250,
          color: '#E11D48',
          fillColor: '#E11D48',
          weight: 2,
          opacity: 0.8,
          fillOpacity: 0.02,
          dashArray: '5, 5',
          interactive: false
        }).addTo(activeGroup);

        // Draw tactical radar concentric density rings (Level 2, 3, 4)
        if (detailLevel === '2' || detailLevel === '3' || detailLevel === '4') {
          const violationVolume = selectedHotspot.violation_count || 0;
          const baseRadius = violationVolume > 1000 ? 300 : violationVolume > 200 ? 200 : 100;
          for (let i = 1; i <= 3; i++) {
            L.circle([lat, lon], {
              radius: baseRadius * (i * 0.4),
              color: '#E11D48',
              fillColor: '#E11D48',
              weight: 1,
              opacity: 0.25 / i,
              fillOpacity: 0.03 / i,
              interactive: false
            }).addTo(activeGroup);
          }
        }

        // Draw lines connecting ONLY the top 5 sub-hubs (Level 3)
        if (detailLevel === '3' && selectedHotspot.constituent_locations) {
          const topConstituents = [...selectedHotspot.constituent_locations]
            .sort((a, b) => b.violation_count - a.violation_count)
            .slice(0, 5);

          topConstituents.forEach(loc => {
            L.polyline([[lat, lon], [loc.lat, loc.lon]], {
              color: '#E11D48',
              weight: 1.5,
              opacity: 0.6,
              dashArray: '4, 4',
              interactive: false
            }).addTo(activeGroup);

            L.circleMarker([loc.lat, loc.lon], {
              radius: 4,
              fillColor: '#E11D48',
              color: '#FFFFFF',
              weight: 1,
              fillOpacity: 0.8,
              interactive: false
            }).addTo(activeGroup);
          });
        }

        // Draw detailed bounding box and binned intensity-scaled road heatmap + pinpoint dots (Level 4)
        if (detailLevel === '4' && selectedHotspot.constituent_locations && selectedHotspot.constituent_locations.length > 0) {
          // 1. Draw dashed tactical boundary rectangle
          const lats = selectedHotspot.constituent_locations.map(l => l.lat);
          const lons = selectedHotspot.constituent_locations.map(l => l.lon);
          const minLat = Math.min(...lats);
          const maxLat = Math.max(...lats);
          const minLon = Math.min(...lons);
          const maxLon = Math.max(...lons);
          
          L.rectangle([[minLat, minLon], [maxLat, maxLon]], {
            color: '#E11D48',
            weight: 1.5,
            fillColor: '#E11D48',
            fillOpacity: 0.02,
            dashArray: '3, 3',
            interactive: false
          }).addTo(activeGroup);

          // 2. Perform dynamic spatial grid-binning (approx. 110m street block cells)
          const binned = {};
          selectedHotspot.constituent_locations.forEach(loc => {
            const latKey = parseFloat(loc.lat).toFixed(3);
            const lonKey = parseFloat(loc.lon).toFixed(3);
            const binKey = `${latKey},${lonKey}`;
            if (!binned[binKey]) {
              binned[binKey] = {
                lat: parseFloat(latKey),
                lon: parseFloat(lonKey),
                violation_count: 0
              };
            }
            binned[binKey].violation_count += (loc.violation_count || 1);
          });
          
          const binnedList = Object.values(binned);

          // 3. Draw MultiPolyline connecting the binned hubs
          const lineLatLngs = binnedList.map(loc => [
            [lat, lon], [loc.lat, loc.lon]
          ]);
          
          L.polyline(lineLatLngs, {
            color: '#E11D48',
            weight: 0.8,
            opacity: 0.25,
            dashArray: '2, 2',
            interactive: false
          }).addTo(activeGroup);

          // 4. Draw intensity-scaled binned glow circles & pinpoint dots
          binnedList.forEach(loc => {
            const count = loc.violation_count;
            const glowOpacity = Math.min(0.35, 0.04 + (count * 0.01));
            const glowRadius = Math.min(22, 8 + (count * 0.2));
            
            L.circleMarker([loc.lat, loc.lon], {
              radius: glowRadius,
              fillColor: '#E11D48',
              stroke: false,
              fillOpacity: glowOpacity,
              interactive: false
            }).addTo(activeGroup);

            L.circleMarker([loc.lat, loc.lon], {
              radius: 2,
              fillColor: '#B91C1C',
              color: '#FFFFFF',
              weight: 0.5,
              fillOpacity: 0.8,
              interactive: false
            }).addTo(activeGroup);
          });
        }
      }
    }
  }, [selectedCoords, selectedHotspot, detailLevel]);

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
        zIndex: 2500,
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
          {onToggleExpand && (
            <button 
              onClick={onToggleExpand} 
              className="btn-primary" 
              style={{ padding: '4px 10px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#475569' }}
            >
              <Maximize2 size={12} />
              <span>{isMapExpanded ? "Minimize Map" : "Expand Map"}</span>
            </button>
          )}
          <button 
            onClick={handleFocusHighestRisk} 
            className="btn-primary" 
            style={{ padding: '4px 10px', fontSize: '11px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--color-critical)' }}
          >
            <AlertTriangle size={12} />
            <span>Focus Max Activity</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', position: 'relative' }}>
            <span style={{ fontSize: '11px', color: '#475569', fontWeight: 'bold' }}>Map Detail:</span>
            <select 
              value={detailLevel} 
              onChange={(e) => setDetailLevel(e.target.value)}
              style={{
                padding: '4px 8px',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                fontSize: '11px',
                fontWeight: 'bold',
                backgroundColor: '#F8FAFC',
                cursor: 'pointer'
              }}
            >
              <option value="1">L1: Overview</option>
              <option value="2">L2: Density (Radar)</option>
              <option value="3">L3: Hubs (Top 5)</option>
              <option value="4">L4: Detailed (All)</option>
            </select>
            {detailLevel === '4' && selectedHotspot && (
              <span style={{
                fontSize: '10px',
                color: 'var(--color-primary)',
                backgroundColor: 'rgba(225, 29, 72, 0.08)',
                padding: '3px 8px',
                borderRadius: '4px',
                fontWeight: 'bold',
                marginLeft: '4px',
                border: '1px solid rgba(225, 29, 72, 0.15)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <Eye size={12} />
                <span>Isolated Mode (Switch L1-L3 to see others)</span>
              </span>
            )}
          </div>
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
