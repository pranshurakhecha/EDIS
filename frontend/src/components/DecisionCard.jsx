import React from 'react';
import { 
  Shield, 
  MapPin, 
  AlertTriangle, 
  Wrench, 
  CheckCircle,
  TrendingUp
} from 'lucide-react';
import { estimateExpectedReduction, calculateRequiredResources } from '../utils/calculations';
import { formatPriority } from '../utils/formatters';

export default function DecisionCard({ hotspot, title = "Tactical Sector Decision Brief" }) {
  if (!hotspot) {
    return (
      <div className="card empty-state" style={{ minHeight: '300px' }}>
        <Shield size={36} style={{ opacity: 0.3, color: 'var(--color-primary)' }} />
        <div className="empty-state-title">No Sector Selected</div>
        <div className="empty-state-desc">Select a hotspot on the list or map to view deployment recommendations.</div>
      </div>
    );
  }

  const { violation_count, priority, police_station, recommended_action } = hotspot;
  const { officers, towTrucks } = calculateRequiredResources(violation_count, priority);
  const reduction = estimateExpectedReduction(violation_count, priority);
  const priorityText = formatPriority(priority);

  return (
    <div className="card" style={{ borderLeft: '4px solid var(--color-primary)', display: 'flex', gap: '16px' }}>
      <div className="card-header" style={{ paddingBottom: '8px', marginBottom: '8px' }}>
        <div>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
            <MapPin size={16} style={{ color: '#E11D48' }} />
            <span>{police_station.toUpperCase()} SECTOR</span>
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            {priorityText}
          </span>
        </div>
        <span className={`badge ${priority === 'P1' ? 'badge-critical' : priority === 'P2' ? 'badge-warning' : 'badge-info'}`}>
          {priority}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '3px' }}>
            <Shield size={12} style={{ color: 'var(--color-info)' }} />
            <span>Operational Situation</span>
          </div>
          <p style={{ fontSize: '13px', lineHeight: 1.5 }}>
            Critical congestion pressure detected. Sector exhibits <b>{violation_count} active parking infractions</b> causing lane bottlenecks and reducing flow velocity.
          </p>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '3px' }}>
            <AlertTriangle size={12} style={{ color: 'var(--color-warning)' }} />
            <span>Congestion Impact Assessment</span>
          </div>
          <p style={{ fontSize: '13px', lineHeight: 1.5 }}>
            Bottlenecks in this sector propagate delays to adjacent transit corridors. The estimated localized traffic delay escalation is critical without immediate deployment.
          </p>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '3px' }}>
            <Wrench size={12} style={{ color: 'var(--color-primary)' }} />
            <span>Recommended Enforcement Action</span>
          </div>
          <p style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--color-primary)' }}>
            {recommended_action}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '4px' }}>
          <div className="detail-action-card" style={{ padding: '10px' }}>
            <span className="detail-action-label" style={{ fontSize: '9.5px' }}>Officers Required</span>
            <span className="detail-action-value" style={{ fontSize: '16px' }}>{officers} Patrols</span>
          </div>
          <div className="detail-action-card" style={{ padding: '10px' }}>
            <span className="detail-action-label" style={{ fontSize: '9.5px' }}>Tow Vehicles Required</span>
            <span className="detail-action-value" style={{ fontSize: '16px' }}>{towTrucks} Units</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: 'var(--color-healthy-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', borderRadius: '4px', marginTop: '4px' }}>
          <TrendingUp size={16} style={{ color: 'var(--color-healthy)' }} />
          <div style={{ fontSize: '12px' }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>Projected Congestion Reduction:</span>{' '}
            <strong style={{ color: 'var(--color-healthy)', fontWeight: 700 }}>{reduction}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
