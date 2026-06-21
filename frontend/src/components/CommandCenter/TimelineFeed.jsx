import React from 'react';
import { Shield, Clock, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { formatCongestionPressure, getStatusColorClass } from '../../utils/formatters';

export default function TimelineFeed({ findings = [] }) {
  if (findings.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '24px' }}>
        <Clock size={24} style={{ opacity: 0.3 }} />
        <div style={{ marginTop: '8px', fontSize: '12px' }}>No active incident telemetry feeds.</div>
      </div>
    );
  }

  return (
    <div className="feed-container">
      {findings.map((item, index) => {
        const priority = item.priority || 'P4';
        let iconColor = '#2563EB';
        let borderLeftColor = '#2563EB';
        let Icon = Info;

        if (priority === 'P1') {
          iconColor = '#DC2626';
          borderLeftColor = '#DC2626';
          Icon = AlertTriangle;
        } else if (priority === 'P2') {
          iconColor = '#EA580C';
          borderLeftColor = '#EA580C';
          Icon = AlertCircle;
        }

        const pressureText = formatCongestionPressure(item.intelligence_score);

        return (
          <div 
            key={index} 
            className="feed-item" 
            style={{ 
              borderLeft: `4px solid ${borderLeftColor}`,
              padding: '12px 16px',
              backgroundColor: 'var(--bg-card)',
              borderRadius: '4px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div className="feed-item-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="feed-item-meta" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                <Clock size={12} />
                <span>{item.time} hrs</span>
              </span>
              <span className={`badge ${getStatusColorClass(priority)}`} style={{ padding: '2px 6px', fontSize: '10px' }}>
                {priority}
              </span>
            </div>

            <div className="feed-item-title" style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-primary)' }}>
              {item.police_station} Jurisdiction Alert
            </div>

            <div className="feed-item-desc" style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              Detected <b>{item.violation_count} parking violations</b>. {pressureText}.
            </div>

            <div style={{ 
              fontSize: '11.5px', 
              fontWeight: 600, 
              color: 'var(--color-primary)', 
              backgroundColor: 'var(--bg-app)', 
              padding: '4px 8px', 
              borderRadius: '3px',
              marginTop: '4px'
            }}>
              Direct: {item.recommended_action}
            </div>
          </div>
        );
      })}
    </div>
  );
}
