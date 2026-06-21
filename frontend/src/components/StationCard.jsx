import React from 'react';
import { Shield, Info, MapPin, Users, Truck } from 'lucide-react';
import { formatDemandPressure, getStatusColorClass } from '../utils/formatters';

export default function StationCard({ station }) {
  if (!station) return null;

  const pressure = parseFloat(station.demand_pressure) || 0;
  const isOverloaded = pressure > 0.75;
  const statusClass = getStatusColorClass(station.status);

  return (
    <div className="card" style={{ gap: '14px' }}>
      <div className="card-header" style={{ paddingBottom: '8px', marginBottom: '8px' }}>
        <div>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={16} style={{ color: isOverloaded ? 'var(--color-critical)' : 'var(--color-primary)' }} />
            <span>{station.police_station.toUpperCase()} COMMAND</span>
          </h3>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            Primary Jurisdiction Telemetry
          </span>
        </div>
        <span className={`badge ${statusClass}`}>
          {isOverloaded ? 'OVERLOADED' : 'HEALTHY'}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Load Pressure Index */}
        <div style={{ padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            <span>Operational Congestion Index</span>
            <strong style={{ color: isOverloaded ? 'var(--color-critical)' : 'var(--color-text)' }}>
              {pressure.toFixed(2)}
            </strong>
          </div>
          <div style={{ fontSize: '13px', fontWeight: 'bold', marginTop: '2px', color: isOverloaded ? 'var(--color-critical)' : 'var(--color-healthy)' }}>
            {formatDemandPressure(station.demand_pressure)}
          </div>
        </div>

        {/* Details Table */}
        <table className="detail-metric-table">
          <tbody>
            <tr>
              <td className="detail-metric-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={12} />
                <span>Sector Hotspots</span>
              </td>
              <td className="detail-metric-value">{station.hotspot_count} active locations</td>
            </tr>
            <tr>
              <td className="detail-metric-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={12} />
                <span>Active Patrol Officers</span>
              </td>
              <td className="detail-metric-value">{station.officers} personnel</td>
            </tr>
            <tr>
              <td className="detail-metric-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Truck size={12} />
                <span>Tow Truck Pool</span>
              </td>
              <td className="detail-metric-value">{station.tow_trucks} vehicles</td>
            </tr>
            <tr>
              <td className="detail-metric-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Info size={12} />
                <span>Reserve Resources</span>
              </td>
              <td className="detail-metric-value" style={{ color: 'var(--color-healthy)' }}>
                {station.spare_officers} Off / {station.spare_trucks} Tow
              </td>
            </tr>
          </tbody>
        </table>

        {/* Action Directive Context */}
        <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
          {isOverloaded ? (
            <span style={{ color: 'var(--color-critical)', fontWeight: 600 }}>
              ⚠️ High demand alert: Requesting backup support via mutual aid pools. Required: {station.required_officers} officers, {station.required_trucks} tow vehicles.
            </span>
          ) : (
            <span style={{ color: 'var(--color-healthy)', fontWeight: 600 }}>
              🟢 Safe capacity margins: Operations operating inside normal limits. Local reserves are active.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
