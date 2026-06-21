import React from 'react';
import { Shield, TrendingUp, AlertTriangle, ShieldAlert } from 'lucide-react';
import { formatCongestionPressure, getStatusColorClass } from '../utils/formatters';

export default function RiskCard({ risk }) {
  if (!risk) return null;

  const { police_station, overload_risk, predicted_status, future_action, predicted_officers, predicted_tow_trucks } = risk;
  
  const riskPercentage = (parseFloat(overload_risk) * 100).toFixed(0);
  const isHighRisk = parseFloat(overload_risk) > 0.1;
  const statusClass = getStatusColorClass(predicted_status);

  return (
    <div className="card" style={{ gap: '16px', borderLeft: `4px solid ${isHighRisk ? 'var(--color-critical)' : 'var(--color-healthy)'}` }}>
      <div className="card-header" style={{ paddingBottom: '8px', marginBottom: '8px' }}>
        <div>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TrendingUp size={16} style={{ color: isHighRisk ? 'var(--color-critical)' : 'var(--color-primary)' }} />
            <span>{police_station.toUpperCase()} SHIFT FORECAST</span>
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            Machine Learning Predictive Capacity Assessment
          </span>
        </div>
        <span className={`badge ${statusClass}`}>
          {predicted_status}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Risk Percentage Bar */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px', fontWeight: 'bold' }}>
            <span>Projected Overload Probability</span>
            <span style={{ color: isHighRisk ? 'var(--color-critical)' : 'var(--color-text)' }}>
              {riskPercentage}%
            </span>
          </div>
          <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-app)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ 
              width: `${riskPercentage}%`, 
              height: '100%', 
              backgroundColor: isHighRisk ? 'var(--color-critical)' : 'var(--color-info)',
              borderRadius: '4px' 
            }} />
          </div>
        </div>

        {/* Pre-emptive preparation section */}
        <div style={{ padding: '12px', backgroundColor: 'var(--color-info-bg)', border: '1px solid rgba(37, 99, 235, 0.15)', borderRadius: '6px', marginTop: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-info)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px' }}>
            <ShieldAlert size={14} />
            <span>WHAT SHOULD BE PREPARED?</span>
          </div>
          <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-primary)' }}>
            {predicted_officers > 0 || predicted_tow_trucks > 0 ? (
              `Standby Reserve: Reserve ${predicted_officers} officers and ${predicted_tow_trucks} tow vehicles.`
            ) : (
              'Standard patrol levels are adequate. Maintain base shift readiness.'
            )}
          </p>
        </div>

        {/* Tactical Explanation */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '2px' }}>
            WHY DOES THIS MATTER?
          </div>
          <p style={{ fontSize: '12.5px', lineHeight: 1.5 }}>
            Historical violation density patterns and station capacity margins indicate elevated risk in {police_station} sector for the upcoming shift.
          </p>
        </div>

        {/* Pre-emptive action details */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '2px' }}>
            PRE-EMPTIVE ACTION DIRECTIVE
          </div>
          <p style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--color-primary)' }}>
            {future_action}
          </p>
        </div>
      </div>
    </div>
  );
}
