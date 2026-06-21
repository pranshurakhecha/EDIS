import React from 'react';
import { Shield, AlertCircle, CheckCircle, ArrowRight, CornerDownRight } from 'lucide-react';
import { formatDemandPressure } from '../utils/formatters';

export default function RecommendationPanel({ selectedStation, allocations = [] }) {
  if (!selectedStation) {
    return (
      <div className="card empty-state" style={{ minHeight: '300px' }}>
        <AlertCircle size={36} style={{ opacity: 0.3, color: 'var(--color-primary)' }} />
        <div className="empty-state-title">No Station Selected</div>
        <div className="empty-state-desc">Select a station to review its operational capacity and mutual aid status.</div>
      </div>
    );
  }

  const pressure = parseFloat(selectedStation.demand_pressure) || 0;
  const isOverloaded = pressure > 0.75;
  const loadPercentage = formatDemandPressure(selectedStation.demand_pressure);

  // Find if there is an active allocation for this station
  const stationAllocation = allocations.find(a => a.overloaded_station === selectedStation.police_station);

  return (
    <div className="card" style={{ gap: '16px' }}>
      <div className="card-header" style={{ paddingBottom: '8px', marginBottom: '8px' }}>
        <div>
          <h3 className="card-title">{selectedStation.police_station.toUpperCase()} CAPACITY BRIEF</h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            Total Officers: {selectedStation.officers} | Active Tows: {selectedStation.tow_trucks}
          </span>
        </div>
        <span className={`badge ${isOverloaded ? 'badge-critical' : 'badge-healthy'}`}>
          {isOverloaded ? 'OVERLOAD RISK' : 'STABLE CAPACITY'}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <span className="detail-section-title">Current Load Status</span>
          <div style={{ fontSize: '13.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold', color: isOverloaded ? 'var(--color-critical)' : 'var(--color-healthy)' }}>
            <span>{loadPercentage}</span>
            <span>Index: {pressure.toFixed(2)}</span>
          </div>
        </div>

        {/* Mutual Aid Section */}
        {isOverloaded ? (
          <div style={{ padding: '12px', backgroundColor: 'var(--color-warning-bg)', border: '1px solid rgba(234, 88, 12, 0.2)', borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-warning)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px' }}>
              <AlertCircle size={14} />
              <span>Mutual Aid Recommendation</span>
            </div>
            
            {stationAllocation ? (
              <div style={{ fontSize: '13px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--color-primary)' }}>
                  <span>Source Pool: <b>{stationAllocation.backup_station}</b></span>
                  <ArrowRight size={12} />
                  <span>Target: <b>{stationAllocation.overloaded_station}</b></span>
                </div>
                
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CornerDownRight size={10} /> Route <b>{stationAllocation.required_officers} Officers</b> for patrol support
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CornerDownRight size={10} /> Route <b>{stationAllocation.required_trucks} Tow Trucks</b> for immediate obstacle removal
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CornerDownRight size={10} /> Target Distance: <b>{stationAllocation.distance} km</b> Transit Time
                  </span>
                </div>

                <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--color-text-secondary)', borderTop: '1px solid rgba(234, 88, 12, 0.2)', paddingTop: '6px' }}>
                  <strong>Escalation Reason:</strong> {selectedStation.police_station} station enforcement pressure is at {(pressure * 100).toFixed(0)}%, exceeding safety threshold.
                </div>
              </div>
            ) : (
              <p style={{ fontSize: '12.5px' }}>
                Operational capacity exceeded. <b>Dispatch mutual aid backup</b> immediately to prevent severe corridor delays.
              </p>
            )}
          </div>
        ) : (
          <div style={{ padding: '12px', backgroundColor: 'var(--color-healthy-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-healthy)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px' }}>
              <CheckCircle size={14} />
              <span>Available Backup Pool</span>
            </div>
            <p style={{ fontSize: '12.5px' }}>
              This station operates within safe capacity thresholds and can supply <b>{selectedStation.spare_officers} spare officers</b> and <b>{selectedStation.spare_trucks} tow vehicles</b> to assist overloaded sectors.
            </p>
          </div>
        )}

        {/* Expected Effect vs Consequences of Inaction */}
        {isOverloaded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
            <div>
              <span className="detail-section-title" style={{ color: 'var(--color-healthy)' }}>Expected Effect of Deployment</span>
              <p style={{ fontSize: '12.5px', color: 'var(--color-text)' }}>
                Aid routing will absorb load spike, reducing local demand pressure back below <b>0.75</b> and stabilizing queue latency within 25 minutes.
              </p>
            </div>

            <div>
              <span className="detail-section-title" style={{ color: 'var(--color-critical)' }}>Consequences of Inaction</span>
              <p style={{ fontSize: '12.5px', color: 'var(--color-critical)' }}>
                Refusing mutual aid transit risks gridlock propagation to primary arterials, increasing average localized transit delay indices by <b>45%</b>.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
