import React from 'react';
import { Shield, AlertCircle, CheckCircle, ArrowRight, CornerDownRight, HelpCircle } from 'lucide-react';
import { formatDemandPressure } from '../../utils/formatters';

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
            Sector Hotspots: {selectedStation.hotspot_count} Active Locations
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

        {/* Why was support requested? Section */}
        {isOverloaded && (
          <div style={{ padding: '12px', backgroundColor: 'var(--color-critical-bg)', border: '1px solid rgba(220, 38, 38, 0.15)', borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-critical)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '6px' }}>
              <HelpCircle size={14} />
              <span>Why Was Support Requested?</span>
            </div>
            <div style={{ fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div>• <b>Station Load</b>: {(pressure * 100).toFixed(0)}% capacity threshold breached.</div>
              <div>• <b>Reason</b>: High density of active hotspots ({selectedStation.hotspot_count} active locations).</div>
              <div>• <b>Requested Action</b>: Request mutual aid backup review from adjacent sectors.</div>
              {stationAllocation && (
                <div>• <b>Available Backup Sector</b>: {stationAllocation.backup_station} (Distance: {stationAllocation.distance} km).</div>
              )}
            </div>
          </div>
        )}

        {/* Mutual Aid Section */}
        {isOverloaded ? (
          <div style={{ padding: '12px', backgroundColor: 'var(--color-warning-bg)', border: '1px solid rgba(234, 88, 12, 0.2)', borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-warning)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px' }}>
              <AlertCircle size={14} />
              <span>Mutual Aid Support Review</span>
            </div>
            
            {stationAllocation ? (
              <div style={{ fontSize: '13px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--color-primary)' }}>
                  <span>Backup Source: <b>{stationAllocation.backup_station}</b></span>
                  <ArrowRight size={12} />
                  <span>Target: <b>{stationAllocation.overloaded_station}</b></span>
                </div>
                
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CornerDownRight size={10} /> Sector support route active
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CornerDownRight size={10} /> Target Distance: <b>{stationAllocation.distance} km</b> Transit Route
                  </span>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: '12.5px' }}>
                Operational capacity threshold reached. <b>Request mutual aid backup review</b> to prevent corridor congestion propagation.
              </p>
            )}
          </div>
        ) : (
          <div style={{ padding: '12px', backgroundColor: 'var(--color-healthy-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', borderRadius: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-healthy)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '4px' }}>
              <CheckCircle size={14} />
              <span>Flow Status</span>
            </div>
            <p style={{ fontSize: '12.5px' }}>
              This station operates within safe capacity thresholds. Standard flow velocity is maintained and no backup support is requested.
            </p>
          </div>
        )}

        {/* Expected Effect vs Consequences of Inaction */}
        {isOverloaded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
            <div>
              <span className="detail-section-title" style={{ color: 'var(--color-healthy)' }}>Expected Effect of Deployment</span>
              <p style={{ fontSize: '12.5px', color: 'var(--color-text)' }}>
                Aid routing will absorb load spike, reducing local demand pressure back below safety thresholds and stabilizing flow velocity.
              </p>
            </div>

            <div>
              <span className="detail-section-title" style={{ color: 'var(--color-critical)' }}>Consequences of Inaction</span>
              <p style={{ fontSize: '12.5px', color: 'var(--color-critical)' }}>
                Refusing mutual aid transit risks gridlock propagation to primary arterials, increasing average localized transit delays and creating severe bottleneck queues.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
