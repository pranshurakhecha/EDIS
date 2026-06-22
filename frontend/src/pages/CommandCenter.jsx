import React, { useMemo } from 'react';
import HotspotMap from '../components/CommandCenter/HotspotMap';
import { formatPriorityLabel } from '../utils/formatters';
import { AlertTriangle, MapPin, FileText, Eye, Info } from 'lucide-react';

export default function CommandCenter({ 
  briefingData, 
  cityBriefing,
  hotspots, 
  stations, 
  allocations,
  onSelectHotspot,
  selectedHotspot,
  onNavigateToTab
}) {
  // Use city briefing data (from city_briefing.json via backend)
  const situation = cityBriefing?.current_situation || 'Loading city situation...';
  const concerns = cityBriefing?.why_edis_is_concerned || 'Loading intelligence assessment...';
  const operationalInsight = cityBriefing?.operational_insight || 'Loading operational insight...';
  const topAreas = cityBriefing?.top_attention_areas || [];
  const citySummary = cityBriefing?.city_summary || {};

  // Compute scored hotspots for map (use parking_impact_index from backend if available)
  const hotspotsWithScore = useMemo(() => {
    return hotspots.map(h => ({
      ...h,
      parking_impact_score: parseFloat(h.parking_impact_index || h.parking_impact_score || h.impact_score || 0)
    })).sort((a, b) => b.parking_impact_score - a.parking_impact_score);
  }, [hotspots]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* ═══ SECTION 1: CURRENT CITY SITUATION ═══ */}
      <div className="briefing-box" style={{ borderLeftColor: '#1E3A5F' }}>
        <div className="briefing-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1E3A5F' }}>
          <FileText size={16} style={{ color: '#1E3A5F' }} />
          <span>CURRENT CITY SITUATION</span>
        </div>
        <p className="briefing-text" style={{ fontSize: '15px', lineHeight: 1.7 }}>
          {situation}
        </p>
        {citySummary.total_hotspots && (
          <div style={{ display: 'flex', gap: '24px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
            <div style={{ padding: '10px 16px', backgroundColor: 'var(--color-critical-bg)', borderRadius: '4px', border: '1px solid rgba(220,38,38,0.15)' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Total hotspots</div>
              <strong style={{ fontSize: '18px', color: 'var(--color-primary)' }}>{citySummary.total_hotspots?.toLocaleString()}</strong>
            </div>
            <div style={{ padding: '10px 16px', backgroundColor: 'var(--color-critical-bg)', borderRadius: '4px', border: '1px solid rgba(220,38,38,0.15)' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Critical hotspots (P1)</div>
              <strong style={{ fontSize: '18px', color: 'var(--color-critical)' }}>{citySummary.priority_1_hotspots?.toLocaleString()}</strong>
            </div>
            <div style={{ padding: '10px 16px', backgroundColor: 'var(--color-warning-bg)', borderRadius: '4px', border: '1px solid rgba(234,88,12,0.15)' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Average impact index</div>
              <strong style={{ fontSize: '18px', color: 'var(--color-warning)' }}>{citySummary.average_impact_index}</strong>
            </div>
            <div style={{ padding: '10px 16px', backgroundColor: 'var(--color-info-bg)', borderRadius: '4px', border: '1px solid rgba(37,99,235,0.15)' }}>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 'bold', textTransform: 'uppercase' }}>Stations under pressure</div>
              <strong style={{ fontSize: '18px', color: 'var(--color-info)' }}>{briefingData?.stations_under_pressure || 0}</strong>
            </div>
          </div>
        )}
      </div>

      {/* ═══ SECTION 2: WHY EDIS IS CONCERNED ═══ */}
      <div className="briefing-box" style={{ borderLeftColor: '#DC2626' }}>
        <div className="briefing-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#DC2626' }}>
          <AlertTriangle size={16} style={{ color: '#DC2626' }} />
          <span>WHY EDIS IS CONCERNED</span>
        </div>
        <p className="briefing-text" style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--color-text)' }}>
          {concerns}
        </p>
      </div>

      {/* ═══ SECTION 3: TOP ATTENTION AREAS ═══ */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: '12px', paddingBottom: '8px' }}>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Eye size={15} style={{ color: 'var(--color-warning)' }} />
            <span>TOP ATTENTION AREAS</span>
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Ranked by parking impact index</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {topAreas.slice(0, 5).map((area, idx) => {
            const priorityLabel = formatPriorityLabel(area.priority);
            const borderColor = area.priority === 'P1' ? 'var(--color-critical)' : area.priority === 'P2' ? 'var(--color-warning)' : 'var(--color-info)';
            
            return (
              <div 
                key={idx}
                style={{ 
                  padding: '14px 18px', 
                  backgroundColor: 'var(--bg-app)', 
                  borderRadius: '6px',
                  borderLeft: `4px solid ${borderColor}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: borderColor,
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    #{idx + 1}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--color-primary)' }}>
                      {area.police_station || priorityLabel}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                      {area.violations?.toLocaleString()} violations recorded · {priorityLabel}
                    </div>
                    {area.situation && (
                      <div style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>
                        {area.situation}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Impact index</div>
                    <strong style={{ fontSize: '16px', color: borderColor }}>{area.impact_index}</strong>
                  </div>
                  <span className={`badge ${area.priority === 'P1' ? 'badge-critical' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                    {area.priority}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══ SECTION 4: CITY MAP ═══ */}
      <div className="card" style={{ padding: 0, height: '500px', overflow: 'hidden' }}>
        <HotspotMap
          hotspots={hotspotsWithScore}
          stations={stations}
          allocations={allocations}
          selectedHotspot={selectedHotspot}
          onSelectHotspot={onSelectHotspot}
          pageType="CommandCenter"
        />
      </div>

      {/* ═══ SECTION 5: OPERATIONAL INSIGHT ═══ */}
      <div className="briefing-box" style={{ borderLeftColor: '#16A34A' }}>
        <div className="briefing-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#16A34A' }}>
          <Info size={16} style={{ color: '#16A34A' }} />
          <span>OPERATIONAL INSIGHT</span>
        </div>
        <p className="briefing-text" style={{ fontSize: '14px', lineHeight: 1.7 }}>
          {operationalInsight}
        </p>
      </div>

    </div>
  );
}
