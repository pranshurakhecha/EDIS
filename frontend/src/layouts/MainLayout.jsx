import React from 'react';
import { 
  Shield, 
  MapPin, 
  TrendingUp, 
  Radio
} from 'lucide-react';

export default function MainLayout({ activeTab, isBackendConnected, children }) {
  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <Radio className="animate-pulse" style={{ color: '#E11D48', marginRight: '4px' }} size={20} />
            <span>EDIS OPERATIONS</span>
          </div>
          <div className="sidebar-subtitle">Traffic Command Center</div>
        </div>

        <nav className="sidebar-menu">
          <div className="sidebar-link active" style={{ cursor: 'default' }}>
            <Shield size={18} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span>Unified Command</span>
              <span style={{ fontSize: '10px', opacity: 0.6, fontWeight: 'normal' }}>Single Operational Workflow</span>
            </div>
          </div>
          
          <div style={{ padding: '16px 12px', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase' }}>Workflow Sequence</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li>📍 1. Select Sector</li>
              <li>⚡ 2. Operational Action Brief</li>
              <li>🔮 3. Forecast Intelligence</li>
              <li>📊 4. Historical Evidence</li>
              <li>⚙️ 5. Technical Audit</li>
            </ul>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div>CYCLE: {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
          <div>v4.0.0-UNIFIED</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="top-navbar">
          <div className="navbar-title-container">
            <h1 className="navbar-title">
              UNIFIED OPERATIONS COMMAND
            </h1>
            <span className="navbar-subtitle">
              EDIS: Spatial-Temporal Parking Enforcement Command
            </span>
          </div>
          <div className="system-status">
            <span 
              className="status-dot" 
              style={{ backgroundColor: isBackendConnected ? 'var(--color-healthy)' : 'var(--color-critical)' }} 
            />
            <span>
              {isBackendConnected ? 'SYSTEM CONNECTED' : 'OFFLINE MODE (DEMO DATA)'}
            </span>
          </div>
        </header>

        {/* Content View */}
        <div className="content-scrollable">
          {children}
        </div>
      </main>
    </div>
  );
}
