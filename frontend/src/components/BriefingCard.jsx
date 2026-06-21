import React from 'react';
import { AlertTriangle, AlertCircle, Info, ShieldAlert } from 'lucide-react';

export default function BriefingCard({ 
  situation, 
  concerns, 
  actions, 
  outcome 
}) {
  return (
    <div className="briefing-box" style={{ borderLeftColor: '#E11D48' }}>
      <div className="briefing-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1E3A5F', fontWeight: 'bold' }}>
        <ShieldAlert size={16} style={{ color: '#E11D48' }} />
        <span>CITY OPERATIONAL BRIEFING & TACTICAL COMM</span>
      </div>
      <div className="briefing-grid">
        <div className="briefing-section">
          <div className="briefing-section-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Info size={13} style={{ color: '#2563EB' }} />
            <span>Current Situation</span>
          </div>
          <div className="briefing-text">
            {situation}
          </div>
        </div>

        <div className="briefing-section">
          <div className="briefing-section-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <AlertCircle size={13} style={{ color: '#DC2626' }} />
            <span>Critical Concerns</span>
          </div>
          <div className="briefing-text critical">
            {concerns}
          </div>
        </div>

        <div className="briefing-section">
          <div className="briefing-section-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldAlert size={13} style={{ color: '#1E3A5F' }} />
            <span>Recommended Actions</span>
          </div>
          <div className="briefing-text" style={{ fontWeight: 600 }}>
            {actions}
          </div>
        </div>

        <div className="briefing-section">
          <div className="briefing-section-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUpIcon size={13} style={{ color: '#16A34A' }} />
            <span>Expected Outcome</span>
          </div>
          <div className="briefing-text healthy" style={{ fontWeight: 600 }}>
            {outcome}
          </div>
        </div>
      </div>
    </div>
  );
}

// Local helper to avoid importing Lucide in simple elements if not needed
function TrendingUpIcon({ size, style }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      style={style}
    >
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline>
      <polyline points="16 7 22 7 22 13"></polyline>
    </svg>
  );
}
