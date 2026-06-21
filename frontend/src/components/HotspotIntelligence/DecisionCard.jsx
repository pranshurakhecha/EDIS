import React from 'react';
import { 
  Shield, 
  MapPin, 
  AlertTriangle, 
  Wrench, 
  CheckCircle,
  TrendingUp,
  FileText
} from 'lucide-react';
import { estimateExpectedReduction, calculateParkingImpactScore, getExpectedTrafficImpactIfIgnored } from '../../utils/calculations';
import { formatPriority } from '../../utils/formatters';

export default function DecisionCard({ hotspot, title = "Tactical Sector Decision Brief" }) {
  if (!hotspot) {
    return (
      <div className="card empty-state" style={{ minHeight: '300px' }}>
        <Shield size={36} style={{ opacity: 0.3, color: 'var(--color-primary)' }} />
        <div className="empty-state-title">No Sector Selected</div>
        <div className="empty-state-desc">Select a hotspot on the list or map to view congestion assessments.</div>
      </div>
    );
  }

  const { violation_count, priority, police_station, vehicle_diversity, violation_diversity } = hotspot;
  const scoreObj = calculateParkingImpactScore(
    violation_count,
    hotspot.parking_impact_score || hotspot.impact_score || hotspot.intelligence_score,
    vehicle_diversity,
    violation_diversity,
    police_station
  );
  
  const qualitativeOutcome = estimateExpectedReduction(violation_count, priority);
  const priorityText = formatPriority(priority);
  const trafficImpactText = getExpectedTrafficImpactIfIgnored(priority);

  return (
    <div className="card" style={{ borderLeft: '4px solid var(--color-primary)', display: 'flex', gap: '16px' }}>
      <div className="card-header" style={{ paddingBottom: '8px', marginBottom: '8px' }}>
        <div>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
            <MapPin size={16} style={{ color: '#E11D48' }} />
            <span>{police_station.toUpperCase()} SECTOR ASSESSMENTS</span>
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            {priorityText}
          </span>
        </div>
        <span className={`badge ${priority === 'P1' ? 'badge-critical' : priority === 'P2' ? 'badge-warning' : 'badge-info'}`}>
          Score: {scoreObj.totalScore}/100
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Why was this hotspot prioritized? Panel */}
        <div style={{ padding: '12px', backgroundColor: 'var(--color-info-bg)', border: '1px solid rgba(37, 99, 235, 0.15)', borderRadius: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-primary)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px' }}>
            <FileText size={14} />
            <span>Why was this hotspot prioritized?</span>
          </div>
          <ul style={{ paddingLeft: '16px', margin: 0, fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <li>• <b>Violation Intensity</b>: {scoreObj.breakdown.violationIntensity}/30 points ({violation_count} active infractions).</li>
            <li>• <b>Predicted Demand Pressure</b>: {scoreObj.breakdown.trafficDemand}/30 points (CatBoost pipeline supporting signal).</li>
            <li>• <b>Road Characteristics</b>: {scoreObj.breakdown.roadCharacteristics}/20 points (Sector classification layout).</li>
            <li>• <b>Lane Availability</b>: {scoreObj.breakdown.laneAvailability}/20 points (Blockage severity coefficient).</li>
          </ul>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '3px' }}>
            <Shield size={12} style={{ color: 'var(--color-info)' }} />
            <span>Current Congestion Status</span>
          </div>
          <p style={{ fontSize: '13px', lineHeight: 1.5 }}>
            Sector exhibits <b>{violation_count} active parking infractions</b> causing lane flow blockage and localized delay propagation.
          </p>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '3px' }}>
            <Wrench size={12} style={{ color: 'var(--color-primary)' }} />
            <span>Recommended Response Action</span>
          </div>
          <p style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-primary)' }}>
            {priorityText}
          </p>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '3px' }}>
            <AlertTriangle size={12} style={{ color: 'var(--color-warning)' }} />
            <span>Expected Traffic Impact if Ignored</span>
          </div>
          <p style={{ fontSize: '12.5px', lineHeight: 1.4, color: 'var(--color-text)' }}>
            {trafficImpactText}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: 'var(--color-healthy-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', borderRadius: '4px', marginTop: '4px' }}>
          <TrendingUp size={16} style={{ color: 'var(--color-healthy)' }} />
          <div style={{ fontSize: '12px' }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>Expected Mitigation Outcome:</span>{' '}
            <strong style={{ color: 'var(--color-healthy)', fontWeight: 600 }}>{qualitativeOutcome}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
