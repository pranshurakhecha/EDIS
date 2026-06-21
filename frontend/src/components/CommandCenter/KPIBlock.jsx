import React from 'react';
import { getStatusColorClass } from '../../utils/formatters';

export function KPIBlock({ title, value, subtext, status }) {
  const borderClass = getStatusColorClass(status);
  return (
    <div className={`kpi-card ${borderClass}`}>
      <span className="kpi-title">{title}</span>
      <div className="kpi-value-container">
        <span className="kpi-value">{value}</span>
      </div>
      {subtext && <span className="kpi-subtext">{subtext}</span>}
    </div>
  );
}

export function KPIGrid({ children }) {
  return (
    <div className="grid-cols-4">
      {children}
    </div>
  );
}
