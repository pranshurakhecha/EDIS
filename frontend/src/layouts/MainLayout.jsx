import React from 'react';
import { 
  Shield, 
  MapPin, 
  Users, 
  TrendingUp, 
  Cpu, 
  Radio
} from 'lucide-react';

export default function MainLayout({ activeTab, setActiveTab, isBackendConnected, children }) {
  const menuItems = [
    { id: 'CommandCenter', label: 'Command Center', icon: Shield, desc: 'City Congestion Briefing' },
    { id: 'HotspotIntelligence', label: 'Hotspot Intelligence', icon: MapPin, desc: 'Prioritized Violation Sectors' },
    { id: 'ResourceCommand', label: 'Resource Command', icon: Users, desc: 'Sector Flow Capacity & Load' },
    { id: 'PredictiveRisk', label: 'Predictive Risk', icon: TrendingUp, desc: 'CatBoost Supporting Forecasts' },
    { id: 'LiveAnalysis', label: 'Live Incident Analysis', icon: Cpu, desc: 'Explainable Impact Assessment' }
  ];

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <Radio className="animate-pulse" style={{ color: '#E11D48', marginRight: '4px' }} size={20} />
            <span>EDIS PLATFORM</span>
          </div>
          <div className="sidebar-subtitle">PARKING CONGESTION INTELLIGENCE</div>
        </div>

        <nav className="sidebar-menu">
          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span>{item.label}</span>
                  <span style={{ fontSize: '10px', opacity: 0.6, fontWeight: 'normal' }}>{item.desc}</span>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>CYCLE: {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
          <div>v3.0.0-PRO</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="top-navbar">
          <div className="navbar-title-container">
            <h1 className="navbar-title">
              {menuItems.find(i => i.id === activeTab)?.label.toUpperCase()}
            </h1>
            <span className="navbar-subtitle">
              EDIS Enforcement Decision Support System
            </span>
          </div>
          <div className="system-status">
            <span 
              className="status-dot" 
              style={{ backgroundColor: isBackendConnected ? 'var(--color-healthy)' : 'var(--color-critical)' }} 
            />
            <span>
              {isBackendConnected ? 'TELEMETRY CONNECTED (LOCAL_PORT_8000)' : 'OFFLINE MODE (FALLBACK MOCK ACTIVE)'}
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
