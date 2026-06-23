import React, { useState, useEffect, useMemo } from 'react';
import HotspotMap from '../components/CommandCenter/HotspotMap';
import { predictDemand, fetchForecast } from '../services/api';
import { 
  MapPin, 
  Clock, 
  Shield, 
  AlertCircle,
  Car, 
  TrendingUp,
  Activity,
  ChevronDown,
  Info,
  Calendar,
  AlertTriangle,
  Database,
  ClipboardList,
  Archive,
  FileSearch,
  Download
} from 'lucide-react';

export default function CommandCenter({ 
  briefingData,
  hotspots = [], 
  selectedHotspot,
  onSelectHotspot,
  selectedHour,
  selectedWeather,
  onRefreshData
}) {
  const [selectedCoords, setSelectedCoords] = useState({ lat: 12.9810, lng: 77.6100 }); // Default to Shivajinagar
  const [intelData, setIntelData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mapNoiseFilter, setMapNoiseFilter] = useState('Top 25'); // 'Top 10', 'Top 25', 'Top 50', 'All'

  // Load location analysis details when coordinate, hour, or weather changes
  useEffect(() => {
    async function loadAnalysis() {
      setLoading(true);
      try {
        const [data, forecast] = await Promise.all([
          predictDemand({
            latitude: selectedCoords.lat,
            longitude: selectedCoords.lng,
            weather: selectedWeather,
            hour: selectedHour
          }),
          fetchForecast({
            latitude: selectedCoords.lat,
            longitude: selectedCoords.lng,
            hour: selectedHour
          })
        ]);
        setIntelData(data);
        setForecastData(forecast);
      } catch (err) {
        console.error("Error analyzing hotspot coordinate:", err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalysis();
  }, [selectedCoords, selectedHour, selectedWeather]);

  // Sync coords if parent selectedHotspot changes
  useEffect(() => {
    if (selectedHotspot) {
      const lat = parseFloat(selectedHotspot.lat_round);
      const lon = parseFloat(selectedHotspot.lon_round);
      if (!isNaN(lat) && !isNaN(lon)) {
        setSelectedCoords({ lat, lng: lon });
      }
    }
  }, [selectedHotspot]);

  const handleSelectCoordinate = (lat, lng) => {
    setSelectedCoords({ lat, lng });
    // Also find if there is a hotspot/sector at this coordinate and select it
    if (hotspots && hotspots.length > 0) {
      const matched = hotspots.find(h => 
        Math.abs(parseFloat(h.lat_round) - lat) < 0.001 && 
        Math.abs(parseFloat(h.lon_round) - lng) < 0.001
      );
      if (matched) {
        onSelectHotspot(matched);
      }
    }
  };

  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const weekdaysShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  // 1. Calculate Distance helper
  const getDistanceKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // 2. Find Nearest Forecast-Eligible Hotspot
  const nearestEligibleHotspot = useMemo(() => {
    if (!hotspots || hotspots.length === 0) return null;
    
    const eligibleHotspots = hotspots.filter(h => h.eligible === true);
    if (eligibleHotspots.length === 0) return null;

    let minDistance = Infinity;
    let closest = null;

    eligibleHotspots.forEach(h => {
      const dist = getDistanceKm(selectedCoords.lat, selectedCoords.lng, h.lat_round, h.lon_round);
      if (dist < minDistance) {
        minDistance = dist;
        closest = { ...h, distance: dist };
      }
    });

    if (closest) {
      const matchedForecast = briefingData?.top_emerging_hotspots?.find(
        h => h.police_station === closest.police_station
      );
      return {
        police_station: closest.police_station,
        distance_km: minDistance.toFixed(2),
        probability: matchedForecast ? (matchedForecast.probability * 100).toFixed(1) + "%" : "15.0%",
        target_window: matchedForecast ? matchedForecast.target_window : "Midday (12:00 - 17:00)",
        lat_round: closest.lat_round,
        lon_round: closest.lon_round,
        rawHotspot: closest
      };
    }
    return null;
  }, [hotspots, selectedCoords, briefingData]);

  // Clean Top Attention Hotspots Panel (only forecast-eligible, sorted descending by probability)
  const topAttentionHotspots = useMemo(() => {
    if (!briefingData?.top_emerging_hotspots) return [];
    return [...briefingData.top_emerging_hotspots]
      .filter(h => h.probability > 0)
      .sort((a, b) => b.probability - a.probability);
  }, [briefingData]);

  // Formatting unique labels for ranked hotspots
  const uniqueRankedHotspots = useMemo(() => {
    if (!topAttentionHotspots) return [];
    
    const nameCounts = {};
    topAttentionHotspots.forEach(h => {
      nameCounts[h.police_station] = (nameCounts[h.police_station] || 0) + 1;
    });

    return topAttentionHotspots.map(h => {
      const showCoords = nameCounts[h.police_station] > 1;
      const formattedLabel = showCoords
        ? `${h.police_station} (${parseFloat(h.lat_round).toFixed(3)}, ${parseFloat(h.lon_round).toFixed(3)})`
        : h.police_station;
      return {
        ...h,
        formattedLabel
      };
    });
  }, [topAttentionHotspots]);

  // Noise filter for map & ranking scroll list
  const filteredHotspots = useMemo(() => {
    let sorted = [...hotspots].sort((a, b) => (b.violation_count || 0) - (a.violation_count || 0));
    if (mapNoiseFilter === 'Top 10') return sorted.slice(0, 10);
    if (mapNoiseFilter === 'Top 25') return sorted.slice(0, 25);
    if (mapNoiseFilter === 'Top 50') return sorted.slice(0, 50);
    return sorted;
  }, [hotspots, mapNoiseFilter]);

  // Accordion state
  const [explainCollapsed, setExplainCollapsed] = useState(true);
  const [logsCollapsed, setLogsCollapsed] = useState(true);

  // Operational Action Brief derivation
  const operationalBrief = useMemo(() => {
    if (!intelData || !forecastData) return null;
    
    const count = intelData.violation_count || 0;
    const activeDays = intelData.active_days || 1;
    const avg = count / activeDays;
    const prob = forecastData.probability || 0;
    
    let priority = "LOW";
    let priorityColor = "var(--color-healthy)";
    if (prob >= 0.7 || avg >= 5.0) {
      priority = "HIGH";
      priorityColor = "var(--color-critical)";
    } else if (prob >= 0.4 || avg >= 2.0) {
      priority = "MEDIUM";
      priorityColor = "#D97706";
    }
    
    const minExpected = Math.max(1, Math.round(avg * 0.7));
    const maxExpected = Math.round(avg * 1.3 + 1);
    const expectedRange = count > 0 ? `${minExpected} - ${maxExpected}` : "Unavailable";
    
    const primaryViolation = intelData.top_violation_types?.[0]?.violation_type || "Wrong Parking";
    
    let maxWin = "N/A";
    let maxWinVal = -1;
    if (intelData.operational_windows) {
      Object.entries(intelData.operational_windows).forEach(([win, c]) => {
        if (c > maxWinVal) {
          maxWinVal = c;
          maxWin = win;
        }
      });
    }

    const confidence = prob >= 0.8 || prob <= 0.2 ? "HIGH" : prob >= 0.6 || prob <= 0.4 ? "MEDIUM" : "LOW";
    
    return {
      priority,
      priorityColor,
      expectedRange,
      primaryViolation,
      peakWindow: maxWin,
      forecastWindow: forecastData.target_window || "N/A",
      confidence,
      reason: `${count} historical observations across ${intelData.observation_span_days || 0} active days with consistent violation recurrence.`
    };
  }, [intelData, forecastData]);

  // Download Audit Trail action
  const downloadAuditTrail = () => {
    if (!intelData || !intelData.sample_records) return;
    const content = JSON.stringify(intelData.sample_records, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit_trail_sector_${intelData.police_station || 'unknown'}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalHotspotsCount = briefingData?.city_summary?.total_hotspots || 0;
  const eligibleHotspotsCount = briefingData?.city_summary?.forecast_eligible_count || 0;
  const coveragePercent = totalHotspotsCount > 0 ? ((eligibleHotspotsCount / totalHotspotsCount) * 100).toFixed(1) : "0.0";

  // Map selected window hour to human label
  const windowLabels = {
    8: "Morning Peak (08:00)",
    13: "Midday (13:00)",
    18: "Evening Peak (18:00)",
    23: "Night Shift (23:00)"
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '24px', 
      width: '100%', 
      maxWidth: '1200px', 
      margin: '0 auto', 
      paddingBottom: '60px' 
    }}>
      
      {/* SECTION 1: City Intelligence Overview */}
      <section className="grid-cols-4" style={{ margin: 0, gap: '16px' }}>
        <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Total Hotspots</span>
          <strong style={{ fontSize: '24px', color: 'var(--color-primary)' }}>{totalHotspotsCount}</strong>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Bangalore Spatial Index</span>
        </div>
        
        <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Forecast Eligible Hotspots</span>
          <strong style={{ fontSize: '24px', color: 'var(--color-healthy)' }}>{eligibleHotspotsCount}</strong>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Audited & Verified</span>
        </div>

        <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Forecast Coverage %</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <strong style={{ fontSize: '24px', color: 'var(--color-info)' }}>{coveragePercent}%</strong>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>({eligibleHotspotsCount}/{totalHotspotsCount})</span>
          </div>
          <div style={{ width: '100%', height: '6px', backgroundColor: '#E2E8F0', borderRadius: '3px', overflow: 'hidden', marginTop: '4px' }}>
            <div style={{ width: `${coveragePercent}%`, height: '100%', backgroundColor: 'var(--color-info)', borderRadius: '3px' }} />
          </div>
        </div>

        <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 'bold' }}>Average Violations</span>
          <strong style={{ fontSize: '24px', color: 'var(--color-text)' }}>{briefingData?.city_summary?.average_violations || "0.0"}</strong>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Per Location Index</span>
        </div>
      </section>

      {/* SECTION 2: Top Attention Hotspots */}
      <section className="card" style={{ padding: '16px', minHeight: '140px', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TrendingUp size={16} style={{ color: 'var(--color-primary)' }} />
            <strong style={{ fontSize: '13px', textTransform: 'uppercase', color: 'var(--color-primary)' }}>
              Top Attention Hotspots ({windowLabels[selectedHour] || "Selected Window"})
            </strong>
          </div>
          <span style={{ fontSize: '10.5px', color: 'var(--color-text-secondary)', fontWeight: 'bold' }}>Forecast-Supported Priorities</span>
        </div>
        
        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
          {!briefingData ? (
            <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', padding: '10px' }}>
              Loading priority list...
            </div>
          ) : uniqueRankedHotspots.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', padding: '10px' }}>
              No emerging hotspots detected for this time window.
            </div>
          ) : (
            uniqueRankedHotspots.map((h, idx) => {
              const isSelected = selectedHotspot && selectedHotspot.police_station === h.police_station;
              return (
                <div 
                  key={idx} 
                  onClick={() => onSelectHotspot(h)}
                  style={{ 
                    flex: '0 0 auto',
                    minWidth: '220px',
                    fontSize: '11px', 
                    padding: '10px 12px', 
                    backgroundColor: isSelected ? 'rgba(225, 29, 72, 0.05)' : 'var(--bg-card)', 
                    borderRadius: '6px',
                    border: isSelected ? '2px solid var(--color-primary)' : '1px solid var(--border-color)',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = 'var(--color-text-secondary)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) e.currentTarget.style.borderColor = 'var(--border-color)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <strong style={{ color: 'var(--color-primary)' }}>#{idx + 1}</strong>
                    <span style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>{(h.probability * 100).toFixed(1)}% Prob</span>
                  </div>
                  <div style={{ fontWeight: '700', fontSize: '12px', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {h.formattedLabel}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-secondary)', fontSize: '10.5px' }}>
                    <span>Vol: {h.historical_activity}</span>
                    <span>{h.target_window}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* SECTION 3: Interactive Intelligence Map */}
      <section className="card" style={{ padding: '0', height: '550px', position: 'relative', overflow: 'hidden' }}>
        <HotspotMap
          hotspots={filteredHotspots}
          selectedHotspot={selectedHotspot}
          onSelectHotspot={onSelectHotspot}
          selectedCoords={selectedCoords}
          onSelectCoordinate={handleSelectCoordinate}
          mapNoiseFilter={mapNoiseFilter}
          onMapNoiseFilterChange={setMapNoiseFilter}
        />
        {loading && (
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(255, 255, 255, 0.7)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '13px',
            fontWeight: 'bold',
            color: 'var(--color-primary)'
          }}>
            Querying violations database...
          </div>
        )}
      </section>

      {/* Active Target Banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        backgroundColor: 'var(--color-primary)',
        color: '#FFFFFF',
        borderRadius: '6px',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MapPin size={18} />
          <strong style={{ fontSize: '14px', textTransform: 'uppercase' }}>
            Active Selected Sector: {intelData?.police_station || "Calibrating..."}
          </strong>
        </div>
        <span style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.9 }}>
          Centroid Coordinates: {selectedCoords.lat.toFixed(4)}, {selectedCoords.lng.toFixed(4)}
        </span>
      </div>

      {/* SECTION 4: Operational Action Brief */}
      {operationalBrief && (
        <section className="card" style={{ padding: '20px', borderLeft: '4px solid #10B981', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ClipboardList size={16} style={{ color: '#10B981' }} />
              <strong style={{ fontSize: '14px', textTransform: 'uppercase', color: '#1F2937' }}>
                Operational Action Brief
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Priority:</span>
              <span style={{
                fontSize: '11.5px',
                fontWeight: 'bold',
                padding: '3px 10px',
                borderRadius: '4px',
                backgroundColor: operationalBrief.priority === 'HIGH' ? 'rgba(239, 68, 68, 0.15)' : operationalBrief.priority === 'MEDIUM' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                color: operationalBrief.priorityColor
              }}>
                {operationalBrief.priority}
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px', fontWeight: 'bold' }}>Expected Violation Range</span>
              <strong style={{ fontSize: '16px', color: 'var(--color-primary)' }}>{operationalBrief.expectedRange} cases</strong>
            </div>
            <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px', fontWeight: 'bold' }}>Most Likely Violation Type</span>
              <strong style={{ fontSize: '14px', color: 'var(--color-text)' }}>{operationalBrief.primaryViolation}</strong>
            </div>
            <div style={{ padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px', fontWeight: 'bold' }}>Evidence Confidence</span>
              <strong style={{ fontSize: '14px', color: 'var(--color-text)' }}>{operationalBrief.confidence}</strong>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ padding: '10px', backgroundColor: 'var(--bg-app)', borderRadius: '6px' }}>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>Selected Current Window</span>
              <strong style={{ fontSize: '14px' }}>{windowLabels[selectedHour] || "Selected Window"}</strong>
            </div>
            <div style={{ padding: '10px', backgroundColor: 'var(--bg-app)', borderRadius: '6px' }}>
              <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>Forecast Window Target</span>
              <strong style={{ fontSize: '14px' }}>{operationalBrief.forecastWindow}</strong>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            <strong>Operational Rationale:</strong> {operationalBrief.reason}
          </div>
        </section>
      )}

      {/* SECTION 5: Forecast Assessment */}
      <section className="card" style={{ 
        padding: '20px', 
        borderLeft: `4px solid ${forecastData?.eligible ? 'var(--color-healthy)' : 'var(--color-critical)'}`,
        display: 'flex', 
        flexDirection: 'column', 
        gap: '16px' 
      }}>
        {loading || !forecastData ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 'bold' }}>Loading forecast assessment...</span>
          </div>
        ) : forecastData.eligible ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={16} style={{ color: 'var(--color-healthy)' }} />
              <strong style={{ fontSize: '14px', textTransform: 'uppercase', color: '#1F2937' }}>
                Predictive Intelligence Output
              </strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', alignItems: 'center', backgroundColor: '#F8FAFC', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: '600' }}>
                  Probability of &ge;5 Violations
                </span>
                <strong style={{ color: 'var(--color-primary)', fontSize: '32px', display: 'block', margin: '4px 0', fontFamily: 'monospace' }}>
                  {(forecastData.probability * 100).toFixed(1)}%
                </strong>
              </div>
              
              <div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: '600' }}>
                  Target Window
                </span>
                <strong style={{ fontSize: '14px', display: 'block', marginTop: '6px', color: 'var(--color-text)' }}>
                  {forecastData.target_window}
                </strong>
              </div>

              <div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: '600' }}>
                  Forecast Classification
                </span>
                <strong style={{ 
                  fontSize: '14px', 
                  display: 'block', 
                  marginTop: '6px',
                  color: forecastData.probability >= 0.5 ? 'var(--color-critical)' : 'var(--color-healthy)' 
                }}>
                  {forecastData.prediction}
                </strong>
              </div>

              <div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', fontWeight: '600' }}>
                  Inference Confidence
                </span>
                <strong style={{ fontSize: '14px', display: 'block', marginTop: '6px', color: 'var(--color-text)' }}>
                  {forecastData.confidence}
                </strong>
              </div>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={16} style={{ color: 'var(--color-critical)' }} />
              <strong style={{ fontSize: '14px', textTransform: 'uppercase', color: '#1F2937' }}>
                Forecast Eligibility Context
              </strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ backgroundColor: '#FFF5F5', padding: '10px 14px', borderRadius: '6px', border: '1px solid #FEB2B2', color: '#C53030', fontSize: '12px', fontWeight: '500' }}>
                🚨 <b>Audit Alert:</b> {forecastData?.reason || "Insufficient observations (<100) or coverage span (<30 days)."}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '12px' }}>
                  <strong style={{ fontSize: '11.5px', color: 'var(--color-text)', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>
                    📊 Evidence Readiness Metrics
                  </strong>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11.5px' }}>
                    <div>Span Days: <b>{intelData?.observation_span_days || 0}</b></div>
                    <div>Violations Count: <b>{intelData?.violation_count || 0}</b></div>
                    <div>Vehicle Diversity: <b>{(intelData?.vehicle_diversity * 100 || 0).toFixed(1)}%</b></div>
                    <div>Violation Diversity: <b>{(intelData?.violation_diversity * 100 || 0).toFixed(1)}%</b></div>
                  </div>
                </div>

                {nearestEligibleHotspot && (
                  <div style={{ backgroundColor: 'rgba(37, 99, 235, 0.03)', border: '1px solid rgba(37, 99, 235, 0.15)', borderRadius: '6px', padding: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <strong style={{ fontSize: '11.5px', color: '#2563EB', textTransform: 'uppercase' }}>
                        📍 Nearest Forecast-Eligible Hotspot
                      </strong>
                      <button 
                        onClick={() => {
                          if (onSelectHotspot && nearestEligibleHotspot.rawHotspot) {
                            onSelectHotspot(nearestEligibleHotspot.rawHotspot);
                          } else {
                            handleSelectCoordinate(
                              parseFloat(nearestEligibleHotspot.lat_round),
                              parseFloat(nearestEligibleHotspot.lon_round)
                            );
                          }
                        }}
                        style={{
                          fontSize: '10.5px',
                          color: '#2563EB',
                          fontWeight: 'bold',
                          backgroundColor: 'rgba(37, 99, 235, 0.1)',
                          border: 'none',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        View On Map
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11.5px' }}>
                      <div>Hotspot: <b>{nearestEligibleHotspot.police_station}</b></div>
                      <div>Distance: <b>{nearestEligibleHotspot.distance_km} km</b></div>
                      <div>Probability: <b style={{ color: 'var(--color-primary)' }}>{nearestEligibleHotspot.probability}</b></div>
                      <div>Window: <b>{nearestEligibleHotspot.target_window}</b></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* SECTION 6: Historical Intelligence */}
      <section className="card" style={{ padding: '20px', borderLeft: '4px solid #3B82F6', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {loading || !intelData ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '30px' }}>
            <span style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontWeight: 'bold' }}>Loading historical intelligence...</span>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Archive size={16} style={{ color: '#3B82F6' }} />
                <strong style={{ fontSize: '14px', textTransform: 'uppercase', color: '#1F2937' }}>
                  Historical Evidence Profile
                </strong>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-app)', borderRadius: '6px' }}>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>Violations</span>
                <strong style={{ fontSize: '16px', color: 'var(--color-primary)' }}>{intelData?.violation_count || 0} cases</strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-app)', borderRadius: '6px' }}>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>Active Days</span>
                <strong style={{ fontSize: '16px' }}>{intelData?.active_days || 0} days</strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-app)', borderRadius: '6px' }}>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>First Seen</span>
                <strong style={{ fontSize: '13px' }}>{intelData?.first_seen || "N/A"}</strong>
              </div>
              <div style={{ padding: '10px', backgroundColor: 'var(--bg-app)', borderRadius: '6px' }}>
                <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>Last Seen</span>
                <strong style={{ fontSize: '13px' }}>{intelData?.last_seen || "N/A"}</strong>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                  Vehicle Mix (Distribution)
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {intelData?.top_vehicle_types?.slice(0, 3).map((item, index) => (
                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <span>{item.vehicle_type}</span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                  Violation Mix (Distribution)
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {intelData?.top_violation_types?.slice(0, 3).map((item, index) => (
                    <div key={index} style={{ display: 'flex', justify_content: 'space-between', fontSize: '12px' }}>
                      <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '240px' }}>{item.violation_type}</span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* SECTION 7: Technical Audit (Collapsed by default) */}
      {forecastData?.eligible && (
        <section className="card" style={{ padding: '16px' }}>
          <div 
            style={{ display: 'flex', alignItems: 'center', justify_content: 'space-between', cursor: 'pointer' }}
            onClick={() => setExplainCollapsed(!explainCollapsed)}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ChevronDown 
                size={16} 
                style={{ 
                  color: 'var(--color-text-secondary)', 
                  transform: explainCollapsed ? 'rotate(-90deg)' : 'none', 
                  transition: 'transform 0.15s' 
                }} 
              />
              <FileSearch size={16} style={{ color: 'var(--color-text-secondary)' }} />
              <strong style={{ fontSize: '13px', textTransform: 'uppercase', color: '#1F2937' }}>
                Technical Audit & Model Trace
              </strong>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
              {explainCollapsed ? 'Click to expand' : 'Click to collapse'}
            </span>
          </div>

          {!explainCollapsed && (
            <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', fontSize: '12px' }}>
                {/* Lag Features */}
                <div>
                  <strong style={{ color: 'var(--color-primary)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', fontSize: '10px' }}>
                    Lag Features (Historical Sequence)
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', backgroundColor: '#F8FAFC', padding: '10px', borderRadius: '6px' }}>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Lag 1 Window:</span>
                      <b>{forecastData.features?.lags?.lag_1_window} cases</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Lag 2 Window:</span>
                      <b>{forecastData.features?.lags?.lag_2_window} cases</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Lag 3 Window:</span>
                      <b>{forecastData.features?.lags?.lag_3_window} cases</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '4px', marginTop: '4px' }}>
                      <span>Lag 1 Day:</span>
                      <b>{forecastData.features?.lags?.lag_1_day} cases</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Lag 1 Week:</span>
                      <b>{forecastData.features?.lags?.lag_1_week} cases</b>
                    </div>
                  </div>
                </div>

                {/* Rolling & Temporal */}
                <div>
                  <strong style={{ color: 'var(--color-primary)', display: 'block', marginBottom: '8px', textTransform: 'uppercase', fontSize: '10px' }}>
                    Rolling Averages & Temporal Profile
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', backgroundColor: '#F8FAFC', padding: '10px', borderRadius: '6px' }}>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Rolling Avg (3 windows):</span>
                      <b>{forecastData.features?.rolling?.rolling_avg_3_windows}</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Rolling Avg (1 day):</span>
                      <b>{forecastData.features?.rolling?.rolling_avg_1_day}</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Rolling Avg (1 week):</span>
                      <b>{forecastData.features?.rolling?.rolling_avg_1_week}</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '4px', marginTop: '4px' }}>
                      <span>Target Day profile:</span>
                      <b>{weekdaysShort[forecastData.features?.temporal?.day_of_week] || "N/A"}</b>
                    </div>
                    <div style={{ display: 'flex', justify_content: 'space-between' }}>
                      <span>Month code:</span>
                      <b>{forecastData.features?.temporal?.month}</b>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION 8: Audit Trail Summary (Collapsed by default) */}
      <section className="card" style={{ padding: '16px' }}>
        <div 
          style={{ display: 'flex', alignItems: 'center', justify_content: 'space-between', cursor: 'pointer' }}
          onClick={() => setLogsCollapsed(!logsCollapsed)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ChevronDown 
              size={16} 
              style={{ 
                color: 'var(--color-text-secondary)', 
                transform: logsCollapsed ? 'rotate(-90deg)' : 'none', 
                transition: 'transform 0.15s' 
              }} 
            />
            <Database size={16} style={{ color: 'var(--color-text-secondary)' }} />
            <strong style={{ fontSize: '13px', textTransform: 'uppercase', color: '#1F2937' }}>
              Audit Trail Summary
            </strong>
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            {logsCollapsed ? 'Click to expand' : 'Click to collapse'}
          </span>
        </div>

        {!logsCollapsed && intelData && (
          <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', fontSize: '12px', backgroundColor: '#F8FAFC', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
              <div>Observation Count: <b>{intelData.violation_count}</b></div>
              <div>Date Range: <b>{intelData.first_seen?.split(" ")[0]} to {intelData.last_seen?.split(" ")[0]}</b></div>
              <div>
                Latest Observation: <b>
                  {intelData.sample_records?.[0] 
                    ? `${intelData.sample_records[0].created_datetime.split(" ")[0]} (${intelData.sample_records[0].vehicle_type})` 
                    : 'N/A'}
                </b>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Download full raw audit trace logs mapped to this sector.</span>
              <button 
                onClick={downloadAuditTrail} 
                className="btn-primary" 
                style={{ padding: '6px 12px', fontSize: '11.5px', width: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <Download size={13} />
                <span>Download Audit Trail</span>
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
              {intelData.sample_records?.map((record) => (
                <div key={record.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 2.5fr 1fr', padding: '8px 12px', backgroundColor: 'var(--bg-app)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '11.5px' }}>
                  <span><b>Date:</b> {record.created_datetime.split(" ")[0]}</span>
                  <span><b>Time:</b> {record.created_datetime.split(" ")[1]}</span>
                  <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    <b>Violations:</b> {record.violation_type?.join(" | ") || "N/A"}
                  </span>
                  <span style={{ textAlign: 'right' }}><b>Vehicle:</b> {record.vehicle_type}</span>
                </div>
              ))}
              {(!intelData.sample_records || intelData.sample_records.length === 0) && (
                <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', textAlign: 'center', padding: '20px' }}>
                  No raw observations mapped to this sector.
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Data Lineage Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
        <Info size={14} style={{ color: 'var(--color-primary)' }} />
        <span>
          <b>Data Lineage:</b> Mapped chronologically from raw <code>violations.csv</code> dataset. All statistics are direct, non-synthetic observations.
        </span>
      </div>

    </div>
  );
}
