import React, { useMemo } from 'react';
import BriefingCard from '../components/CommandCenter/BriefingCard';
import { KPIGrid, KPIBlock } from '../components/CommandCenter/KPIBlock';
import HotspotMap from '../components/CommandCenter/HotspotMap';
import TimelineFeed from '../components/CommandCenter/TimelineFeed';
import { formatCongestionPressure, formatPriority } from '../utils/formatters';
import { calculateParkingImpactScore, getExpectedTrafficImpactIfIgnored } from '../utils/calculations';
import { ShieldAlert, Clock, AlertTriangle, ListFilter, AlertCircle, CheckCircle2, Info, BookOpen } from 'lucide-react';

export default function CommandCenter({ 
  briefingData, 
  hotspots, 
  stations, 
  allocations,
  onSelectHotspot,
  selectedHotspot,
  onNavigateToTab
}) {
  const overloadedCount = briefingData.stations_under_pressure || 0;

  // Compute Parking Impact Score for all hotspots and sort them
  const hotspotsWithScore = useMemo(() => {
    return hotspots.map(h => {
      const scoreObj = calculateParkingImpactScore(
        h.violation_count,
        h.parking_impact_score || h.impact_score || h.intelligence_score,
        h.vehicle_diversity,
        h.violation_diversity,
        h.police_station
      );
      return {
        ...h,
        parking_impact_score: scoreObj.totalScore,
        scoreBreakdown: scoreObj.breakdown
      };
    }).sort((a, b) => b.parking_impact_score - a.parking_impact_score);
  }, [hotspots]);

  // Determine active selected hotspot
  const activeSelected = useMemo(() => {
    if (!selectedHotspot && hotspotsWithScore.length > 0) {
      return hotspotsWithScore[0];
    }
    // Find selectedHotspot in our hotspotsWithScore to have breakdown details
    if (selectedHotspot) {
      const found = hotspotsWithScore.find(h => h.police_station === selectedHotspot.police_station && h.lat_round === selectedHotspot.lat_round);
      if (found) return found;
    }
    return selectedHotspot;
  }, [selectedHotspot, hotspotsWithScore]);

  // City-wide average Parking Impact Score
  const avgParkingImpactScore = useMemo(() => {
    if (hotspotsWithScore.length === 0) return 0;
    const sum = hotspotsWithScore.reduce((acc, curr) => acc + curr.parking_impact_score, 0);
    return Math.round(sum / hotspotsWithScore.length);
  }, [hotspotsWithScore]);

  const mostCriticalSector = useMemo(() => {
    if (hotspotsWithScore.length > 0) {
      return `${hotspotsWithScore[0].police_station}`;
    }
    return 'Shivajinagar';
  }, [hotspotsWithScore]);

  // Top 3 hotspots for quick selection list
  const topSectors = useMemo(() => {
    return hotspotsWithScore.slice(0, 3).map((h, index) => {
      return {
        sector: h.police_station,
        score: h.parking_impact_score,
        violations: h.violation_count,
        priority: h.priority,
        action: h.recommended_action || "Immediate Review",
        h: h
      };
    });
  }, [hotspotsWithScore]);

  // Expected outcome and impact description
  const expectedImpactIfIgnoredText = useMemo(() => {
    if (!activeSelected) return "Select a hotspot to view expected traffic impact.";
    return getExpectedTrafficImpactIfIgnored(activeSelected.priority);
  }, [activeSelected]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Top Section: Operational Story layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: '24px' }}>
        
        {/* Left Card: Current City Status & Prioritization Answers */}
        <div className="card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
          <div className="card-header" style={{ marginBottom: '12px', paddingBottom: '8px' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldAlert size={15} />
              <span>CONGESTION STATUS & PRIORITIZATION INTELLIGENCE</span>
            </h3>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '16px' }}>
            <div style={{ padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Avg Parking Impact</div>
              <strong style={{ fontSize: '16px', color: avgParkingImpactScore > 75 ? 'var(--color-critical)' : 'var(--color-warning)' }}>
                {avgParkingImpactScore}/100
              </strong>
            </div>
            
            <div style={{ padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Highest-Impact Sector</div>
              <strong style={{ fontSize: '16px', color: 'var(--color-primary)' }}>{mostCriticalSector}</strong>
            </div>
 
            <div style={{ padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Overloaded Sectors</div>
              <strong style={{ fontSize: '16px', color: overloadedCount > 0 ? 'var(--color-critical)' : 'var(--color-healthy)' }}>
                {overloadedCount} Districts
              </strong>
            </div>
 
            <div style={{ padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Recommended Response</div>
              <strong style={{ fontSize: '15px', color: activeSelected && activeSelected.priority === 'P1' ? 'var(--color-critical)' : 'var(--color-warning)' }}>
                {activeSelected ? formatPriority(activeSelected.priority) : "Routine Monitoring"}
              </strong>
            </div>
          </div>
 
          {/* Answer Panel to the 3 Core Questions */}
          {activeSelected && (
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              
              {/* Question 1: What is the highest-impact hotspot? */}
              <div>
                <span style={{ fontSize: '11px', color: 'var(--color-primary)', fontWeight: 'bold', textTransform: 'uppercase', display: 'block' }}>
                  1. Current Selected Hotspot
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>
                  {activeSelected.police_station} Sector (GPS: {parseFloat(activeSelected.lat_round).toFixed(3)}, {parseFloat(activeSelected.lon_round).toFixed(3)}) — Parking Impact Score: <span style={{ color: 'var(--color-critical)' }}>{activeSelected.parking_impact_score}/100</span>
                </span>
              </div>
 
              {/* Question 2: Why are they important? (Explanation Panel) */}
              <div style={{ padding: '10px 12px', backgroundColor: 'var(--color-info-bg)', border: '1px solid rgba(37, 99, 235, 0.1)', borderRadius: '4px' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-info)', fontWeight: 'bold', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <Info size={12} />
                  <span>2. Why was this hotspot prioritized?</span>
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', fontSize: '11.5px' }}>
                  <div>• Violation Intensity: <b>{activeSelected.scoreBreakdown?.violationIntensity}/30</b></div>
                  <div>• Predicted Demand: <b>{activeSelected.scoreBreakdown?.trafficDemand}/30</b></div>
                  <div>• Road Class: <b>{activeSelected.scoreBreakdown?.roadCharacteristics}/20</b></div>
                  <div>• Lane Availability: <b>{activeSelected.scoreBreakdown?.laneAvailability}/20</b></div>
                </div>
              </div>
 
              {/* Question 3: What traffic impact is expected if ignored? */}
              <div>
                <span style={{ fontSize: '11px', color: 'var(--color-warning)', fontWeight: 'bold', textTransform: 'uppercase', display: 'block' }}>
                  3. Expected Traffic Impact if Ignored
                </span>
                <p style={{ fontSize: '12.5px', lineHeight: 1.4, color: 'var(--color-text)', marginTop: '2px' }}>
                  {expectedImpactIfIgnoredText}
                </p>
              </div>
 
            </div>
          )}
        </div>
 
        {/* Right Card: High-Impact Hotspots List */}
        <div className="card" style={{ borderLeft: '4px solid var(--color-warning)' }}>
          <div className="card-header" style={{ marginBottom: '12px', paddingBottom: '8px' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertCircle size={15} style={{ color: 'var(--color-warning)' }} />
              <span>HIGHEST-IMPACT PARKING HOTSPOTS</span>
            </h3>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Top 3 Ranked</span>
          </div>
 
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topSectors.map((s, idx) => {
              const isSelected = activeSelected && s.sector === activeSelected.police_station && s.h.lat_round === activeSelected.lat_round;
              return (
                <div 
                  key={idx} 
                  className="clickable"
                  onClick={() => onSelectHotspot(s.h)}
                  style={{ 
                    padding: '10px 12px', 
                    backgroundColor: isSelected ? 'var(--color-info-bg)' : 'var(--bg-app)', 
                    borderRadius: '4px',
                    border: isSelected ? '1.5px solid var(--color-info)' : '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12.5px'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ color: 'var(--color-primary)' }}>#{idx + 1} {s.sector}</strong>
                      <span className={`badge ${s.priority === 'P1' ? 'badge-critical' : 'badge-warning'}`} style={{ fontSize: '9px', padding: '1px 4px' }}>
                        Score: {s.score}
                      </span>
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)' }}>
                      Response: {formatPriority(s.priority)}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '11.5px' }}>
                    <strong style={{ display: 'block', color: 'var(--color-primary)' }}>{s.violations} Infractions</strong>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Lat: {parseFloat(s.h.lat_round).toFixed(3)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
 
      </div>
 
      {/* 2. Map and Alert Feed layout */}
      <div className="grid-main-side">
        {/* Left: Map Console */}
        <div className="card" style={{ padding: 0, height: '480px', overflow: 'hidden' }}>
          <HotspotMap
            hotspots={hotspotsWithScore}
            stations={stations}
            allocations={allocations}
            selectedHotspot={activeSelected}
            onSelectHotspot={onSelectHotspot}
            pageType="CommandCenter"
          />
        </div>
 
        {/* Right: Tactical Radio Log Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '480px', overflowY: 'auto' }}>
          
          <div className="card" style={{ flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div className="card-header" style={{ marginBottom: '10px' }}>
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} />
                <span>TACTICAL CONGESTION LOG</span>
              </span>
            </div>
            <div style={{ flexGrow: 1, overflowY: 'auto', paddingRight: '4px' }}>
              <TimelineFeed findings={briefingData.recent_findings} />
            </div>
          </div>
 
        </div>
      </div>
    </div>
  );
}
