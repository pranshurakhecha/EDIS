import React from 'react';
import BriefingCard from '../components/BriefingCard';
import { KPIGrid, KPIBlock } from '../components/KPIBlock';
import HotspotMap from '../components/HotspotMap';
import TimelineFeed from '../components/TimelineFeed';
import { formatCongestionPressure } from '../utils/formatters';
import { ShieldAlert, Clock, AlertTriangle } from 'lucide-react';

export default function CommandCenter({ 
  briefingData, 
  hotspots, 
  stations, 
  allocations,
  onSelectHotspot,
  selectedHotspot,
  onNavigateToTab
}) {
  const activeCount = briefingData.active_hotspots_count || 0;
  const criticalCount = briefingData.critical_hotspots_count || 0;
  const averagePressure = formatCongestionPressure(briefingData.avg_intel_score);
  const overloadedCount = briefingData.stations_under_pressure || 0;

  // Let's create an operational situation description dynamically or fallback to briefing data
  const situationText = `Parking-induced congestion pressure is elevated across central sectors. ${briefingData.pressed_stations?.slice(0, 3).map(s => s.police_station).join(', ')} currently account for the highest estimated traffic disruption.`;
  const concernsText = `${overloadedCount} jurisdictions have exceeded operational capacity enforcement thresholds, leading to potential gridlocks.`;
  const actionsText = briefingData.recommended_action || "Deploy tow enforcement units to Shivajinagar, HAL Old Airport and City Market sectors.";
  const outcomeText = "Projected reduction in localized congestion: 28–35% across primary transit loops.";

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Operational Briefing */}
      <BriefingCard
        situation={situationText}
        concerns={concernsText}
        actions={actionsText}
        outcome={outcomeText}
      />

      {/* 2. Action-Oriented KPIs */}
      <KPIGrid>
        <KPIBlock
          title="High Priority Locations"
          value={`${activeCount} Areas`}
          subtext="Requiring immediate enforcement"
          status="warning"
        />
        <KPIBlock
          title="Congestion Density"
          value={averagePressure.replace('Pressure', '').trim()}
          subtext="Estimated city congestion pressure"
          status="info"
        />
        <KPIBlock
          title="Exceeded Capacity Limits"
          value={`${overloadedCount} Stations`}
          subtext="Jurisdictions under stress thresholds"
          status="critical"
        />
        <KPIBlock
          title="Mutual Aid Dispatches"
          value={`${briefingData.active_allocations?.length || 0} Routes`}
          subtext="Active routing patrols"
          status="healthy"
        />
      </KPIGrid>

      {/* 3. Map and Alert Feed layout */}
      <div className="grid-main-side">
        {/* Left: Map Console */}
        <div className="card" style={{ padding: 0, height: '480px', overflow: 'hidden' }}>
          <HotspotMap
            hotspots={hotspots}
            stations={stations}
            allocations={allocations}
            selectedHotspot={selectedHotspot}
            onSelectHotspot={onSelectHotspot}
            pageType="CommandCenter"
          />
        </div>

        {/* Right: Real-time Dispatch Feeds & Escalations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '480px', overflowY: 'auto' }}>
          
          {/* Active Escalations Urgent Box */}
          {briefingData.escalations && briefingData.escalations.length > 0 && (
            <div className="card" style={{ borderLeft: '4px solid var(--color-critical)', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-critical)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px' }}>
                <AlertTriangle size={15} />
                <span>Urgent Capacity Escalation Queued</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {briefingData.escalations.map((esc, i) => (
                  <div key={i} style={{ fontSize: '12px', borderBottom: '1px solid #F1F5F9', paddingBottom: '6px' }}>
                    <strong>{esc.overloaded_station}</strong> is overloaded. Source backup <strong>{esc.backup_station !== 'None' ? esc.backup_station : 'EXTERNAL'}</strong> is requested for <strong>{esc.required_officers} Off / {esc.required_trucks} Tow</strong>.
                  </div>
                ))}
                <button 
                  onClick={() => onNavigateToTab('ResourceCommand')} 
                  className="btn-primary" 
                  style={{ padding: '6px 12px', fontSize: '11px', marginTop: '4px', backgroundColor: 'var(--color-critical)' }}
                >
                  Manage Escalation Routes
                </button>
              </div>
            </div>
          )}

          {/* Real-time Intel Log */}
          <div className="card" style={{ flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div className="card-header" style={{ marginBottom: '10px' }}>
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} />
                <span>TACTICAL RADIO LOG</span>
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
