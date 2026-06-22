import React, { useState, useEffect } from 'react';
import MainLayout from './layouts/MainLayout';
import CommandCenter from './pages/CommandCenter';
import HotspotIntelligence from './pages/HotspotIntelligence';
import ResourceCommand from './pages/ResourceCommand';
import PredictiveRisk from './pages/PredictiveRisk';
import LiveAnalysis from './pages/LiveAnalysis';

import {
  fetchBriefing,
  fetchHotspots,
  fetchStations,
  fetchAllocations,
  fetchRisk,
  fetchCityBriefing,
  MOCK_BRIEFING,
  MOCK_HOTSPOTS,
  MOCK_STATIONS
} from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('CommandCenter');
  const [loading, setLoading] = useState(true);
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  // Shared Data States
  const [briefingData, setBriefingData] = useState(MOCK_BRIEFING);
  const [cityBriefing, setCityBriefing] = useState(MOCK_BRIEFING);
  const [hotspots, setHotspots] = useState(MOCK_HOTSPOTS);
  const [stations, setStations] = useState(MOCK_STATIONS);
  const [allocations, setAllocations] = useState(MOCK_BRIEFING.active_allocations);
  const [riskData, setRiskData] = useState([]);

  // Selection state shared between CommandCenter map and other screens
  const [selectedHotspot, setSelectedHotspot] = useState(null);

  // Load telemetry data on mount
  useEffect(() => {
    async function loadTelemetry() {
      setLoading(true);
      try {
        // Probe endpoint to determine server connection status
        const testRes = await fetch('http://localhost:8000/api/briefing');
        if (testRes.ok) {
          setIsBackendConnected(true);
        } else {
          setIsBackendConnected(false);
        }
      } catch (err) {
        setIsBackendConnected(false);
      }

      // Load data (endpoints fall back to mocks internally on network error)
      const [briefing, hs, stat, alloc, rsk, cb] = await Promise.all([
        fetchBriefing(),
        fetchHotspots(),
        fetchStations(),
        fetchAllocations(),
        fetchRisk(),
        fetchCityBriefing()
      ]);

      setBriefingData(briefing);
      setCityBriefing(cb);
      setHotspots(hs);
      setStations(stat);
      setAllocations(alloc);
      setRiskData(rsk);

      if (hs.length > 0) {
        setSelectedHotspot(hs[0]);
      }
      setLoading(false);
    }

    loadTelemetry();
  }, []);

  if (loading) {
    return (
      <div 
        style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100vh',
          backgroundColor: '#F8FAFC',
          fontFamily: "'Inter', sans-serif"
        }}
      >
        <div className="loading-spinner" />
        <div style={{ marginTop: '16px', fontWeight: 'bold', color: 'var(--color-primary)' }}>
          EDIS PLATFORM ONLINE
        </div>
        <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
          Loading operational intelligence...
        </div>
      </div>
    );
  }

  return (
    <MainLayout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      isBackendConnected={isBackendConnected}
    >
      {activeTab === 'CommandCenter' && (
        <CommandCenter
          briefingData={briefingData}
          cityBriefing={cityBriefing}
          hotspots={hotspots}
          stations={stations}
          allocations={allocations}
          selectedHotspot={selectedHotspot}
          onSelectHotspot={setSelectedHotspot}
          onNavigateToTab={setActiveTab}
        />
      )}

      {activeTab === 'HotspotIntelligence' && (
        <HotspotIntelligence
          hotspots={hotspots}
          selectedHotspot={selectedHotspot}
          onSelectHotspot={setSelectedHotspot}
        />
      )}

      {activeTab === 'ResourceCommand' && (
        <ResourceCommand />
      )}

      {activeTab === 'PredictiveRisk' && (
        <PredictiveRisk />
      )}

      {activeTab === 'LiveAnalysis' && (
        <LiveAnalysis />
      )}
    </MainLayout>
  );
}
