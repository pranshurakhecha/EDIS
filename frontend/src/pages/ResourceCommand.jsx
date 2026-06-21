import React, { useState } from 'react';
import HotspotMap from '../components/HotspotMap';
import StationCard from '../components/StationCard';
import RecommendationPanel from '../components/RecommendationPanel';
import { useStations } from '../hooks/useStations';
import { Shield, ArrowRight, Activity, AlertTriangle, Truck } from 'lucide-react';
import { formatDemandPressure, getStatusColorClass } from '../utils/formatters';

export default function ResourceCommand() {
  const {
    stations,
    filteredStations,
    allocations,
    selectedStation,
    setSelectedStation,
    overloadedStations,
    capableBackupStations,
    loading,
    searchQuery,
    setSearchQuery
  } = useStations();

  return (
    <div className="grid-main-side" style={{ alignItems: 'start' }}>
      
      {/* Left Column: Dispatch map showing active routing lines */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div className="card" style={{ padding: 0, height: '400px', overflow: 'hidden' }}>
          <HotspotMap
            hotspots={[]} // We don't draw hotspots on this map to keep it clear for mutual aid
            stations={stations}
            allocations={allocations}
            selectedHotspot={null}
            onSelectHotspot={null}
            pageType="ResourceCommand"
          />
        </div>

        {/* Mutual Aid Active Transits Log */}
        <div className="card" style={{ gap: '12px' }}>
          <div className="card-header" style={{ marginBottom: '4px', paddingBottom: '4px' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Truck size={14} />
              <span>ACTIVE MUTUAL AID DISPATCHES</span>
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
            {allocations.map((a, i) => (
              <div 
                key={i} 
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '8px 12px',
                  backgroundColor: 'var(--bg-app)',
                  borderRadius: '4px',
                  border: '1px solid var(--border-color)',
                  fontSize: '12.5px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span><b>{a.backup_station}</b> Pool</span>
                  <ArrowRight size={12} style={{ color: 'var(--color-info)' }} />
                  <span><b>{a.overloaded_station}</b> sector</span>
                </div>
                <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                  {a.required_officers} Officers / {a.required_trucks} Tow ({a.distance} km)
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Station telemetry list and detailed panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Telemetry Search List */}
        <div className="card" style={{ gap: '12px', maxHeight: '250px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '4px', paddingBottom: '4px' }}>
            <h3 className="card-title">JURISDICTIONS MONITOR</h3>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search police station..."
            style={{
              padding: '6px 10px',
              fontSize: '12.5px',
              borderRadius: '4px',
              border: '1px solid var(--border-color)',
              outline: 'none',
              marginBottom: '6px'
            }}
          />
          <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {filteredStations.map((s, i) => {
              const isSelected = selectedStation && s.police_station === selectedStation.police_station;
              const pressure = parseFloat(s.demand_pressure) || 0;
              const isOver = pressure > 0.75;

              return (
                <div
                  key={i}
                  onClick={() => setSelectedStation(s)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '4px',
                    border: isSelected ? '1.5px solid var(--color-primary)' : '1px solid var(--border-color)',
                    backgroundColor: isSelected ? 'var(--color-info-bg)' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '12.5px'
                  }}
                >
                  <span style={{ fontWeight: isSelected ? 'bold' : 'normal' }}>{s.police_station}</span>
                  <span style={{ 
                    color: isOver ? 'var(--color-critical)' : 'var(--color-healthy)',
                    fontWeight: 600
                  }}>
                    {(pressure * 100).toFixed(0)}% Load
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Station capacity details & Mutual Aid Recommendation Panel */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
          <StationCard station={selectedStation} />
          <RecommendationPanel selectedStation={selectedStation} allocations={allocations} />
        </div>

      </div>

    </div>
  );
}
