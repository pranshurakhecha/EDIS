import React, { useState, useEffect } from 'react';
import MainLayout from './layouts/MainLayout';
import CommandCenter from './pages/CommandCenter';

import {
  fetchBriefing,
  fetchHotspots,
  fetchCityBriefing,
  MOCK_BRIEFING,
  MOCK_HOTSPOTS
} from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('CommandCenter');
  const [loading, setLoading] = useState(true);
  const [isBackendConnected, setIsBackendConnected] = useState(true);

  // Global Environment States
  const [selectedHour, setSelectedHour] = useState(12); // Noon default
  const [selectedWeather, setSelectedWeather] = useState('Sunny');

  // Shared Data States
  const [briefingData, setBriefingData] = useState(null);
  const [cityBriefing, setCityBriefing] = useState(null);
  const [hotspots, setHotspots] = useState([]);

  // Selection state shared between CommandCenter map and other screens
  const [selectedSector, setSelectedSector] = useState(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Probe backend on mount
  useEffect(() => {
    async function probeBackend() {
      try {
        const testRes = await fetch('http://127.0.0.1:8000/api/briefing');
        if (testRes.ok) {
          setIsBackendConnected(true);
        } else {
          setIsBackendConnected(false);
        }
      } catch (err) {
        setIsBackendConnected(false);
      }
    }
    probeBackend();
  }, []);

  // Define data load helper
  const loadTelemetry = async () => {
    try {
      const params = { hour: selectedHour, weather: selectedWeather };
      const [briefing, hs, cb] = await Promise.all([
        fetchBriefing(params),
        fetchHotspots(params),
        fetchCityBriefing(params)
      ]);

      setBriefingData(briefing);
      setCityBriefing(cb);
      setHotspots(hs);

      // Reset selection when loading new telemetry to prevent cross-window state pollution
      if (hs.length > 0) {
        setSelectedSector(prev => {
          if (prev === null) {
            if (isInitialLoad) {
              setIsInitialLoad(false);
              return hs[0];
            }
            return null;
          }
          // Verify if the previously selected sector is actually active in the new window list
          const matched = hs.find(h => h.police_station === prev.police_station);
          // If not active in this window, reset to the first active hotspot of the new window
          return matched || hs[0];
        });
      } else {
        setSelectedSector(null);
      }
    } catch (err) {
      console.error("Failed to load telemetry:", err);
    }
  };

  // Reload when environment parameters change
  useEffect(() => {
    async function init() {
      setLoading(true);
      await loadTelemetry();
      setLoading(false);
    }
    init();
  }, [selectedHour, selectedWeather]);



  return (
    <MainLayout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      isBackendConnected={isBackendConnected}
    >
      {/* ⚙️ OPERATIONAL CONTROLLER BANNER */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px',
        backgroundColor: '#FFFFFF',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        marginBottom: '16px',
        boxShadow: 'var(--shadow-sm)',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-primary)' }}>
            ⚙️ Spatial-Temporal Intelligence Engine
          </span>
          <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', backgroundColor: 'var(--bg-app)', padding: '2px 6px', borderRadius: '4px' }}>
            Active Sector Intelligence
          </span>
        </div>
        
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {/* Hour Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: '500' }}>Time Window:</span>
            <select 
              value={selectedHour} 
              onChange={(e) => setSelectedHour(parseInt(e.target.value))}
              style={{
                padding: '4px 8px',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                fontSize: '11px',
                fontWeight: 'bold',
                backgroundColor: '#F8FAFC',
                color: 'var(--color-text)'
              }}
            >
              <option value={8}>Morning Peak (08:00)</option>
              <option value={13}>Midday (13:00)</option>
              <option value={18}>Evening Peak (18:00)</option>
              <option value={23}>Night Shift (23:00)</option>
            </select>
          </div>
        </div>
      </div>

      <CommandCenter
        briefingData={briefingData}
        cityBriefing={cityBriefing}
        hotspots={hotspots}
        selectedSector={selectedSector}
        onSelectSector={setSelectedSector}
        onNavigateToTab={setActiveTab}
        selectedHour={selectedHour}
        selectedWeather={selectedWeather}
        onRefreshData={loadTelemetry}
      />
    </MainLayout>
  );
}

