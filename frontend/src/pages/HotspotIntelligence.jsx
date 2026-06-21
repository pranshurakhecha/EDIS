import React, { useMemo, useState } from 'react';
import DecisionCard from '../components/HotspotIntelligence/DecisionCard';
import { useHotspots } from '../hooks/useHotspots';
import { Search, SlidersHorizontal, ArrowLeft, ArrowRight, MapPin, AlertCircle, ShieldAlert, Award } from 'lucide-react';
import { formatCongestionPressure, getStatusColorClass, formatPriority } from '../utils/formatters';
import { calculateParkingImpactScore, getExpectedTrafficImpactIfIgnored } from '../utils/calculations';

export default function HotspotIntelligence({ 
  hotspots, 
  selectedHotspot, 
  onSelectHotspot 
}) {
  const {
    filteredHotspots,
    paginatedHotspots,
    searchQuery,
    setSearchQuery,
    priorityFilter,
    setPriorityFilter,
    sortBy,
    setSortBy,
    currentPage,
    setCurrentPage,
    totalPages
  } = useHotspots();

  // Find the active selected hotspot
  const activeSelected = selectedHotspot || paginatedHotspots[0];

  const handleSelect = (h) => {
    onSelectHotspot(h);
  };

  // Rank the top 3 hotspots by Parking Impact Score for the TOP HOTSPOTS section
  const topRankedHotspots = useMemo(() => {
    return [...hotspots]
      .map(h => {
        const scoreObj = calculateParkingImpactScore(h.violation_count, h.parking_impact_score || h.impact_score || h.intelligence_score, h.vehicle_diversity, h.violation_diversity, h.police_station);
        return { ...h, calculatedScore: scoreObj.totalScore };
      })
      .sort((a, b) => b.calculatedScore - a.calculatedScore)
      .slice(0, 3);
  }, [hotspots]);

  // Generate natural language explaining why the selected hotspot matters
  const whySelectedMattersText = useMemo(() => {
    if (!activeSelected) return "";
    const scoreObj = calculateParkingImpactScore(
      activeSelected.violation_count,
      activeSelected.parking_impact_score || activeSelected.impact_score || activeSelected.intelligence_score,
      activeSelected.vehicle_diversity,
      activeSelected.violation_diversity,
      activeSelected.police_station
    );
    
    return `Prioritized with a Parking Impact Score of ${scoreObj.totalScore}/100. This is derived from:
- Violation Intensity: ${scoreObj.breakdown.violationIntensity}/30 (${activeSelected.violation_count} active infractions)
- Predicted Traffic Demand: ${scoreObj.breakdown.trafficDemand}/30
- Road Characteristics: ${scoreObj.breakdown.roadCharacteristics}/20 (${activeSelected.police_station} zone layout)
- Lane Availability: ${scoreObj.breakdown.laneAvailability}/20 (reduced lane flow width due to blockage).

${getExpectedTrafficImpactIfIgnored(activeSelected.priority)}`;
  }, [activeSelected]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Top Hotspots Ranked Cards (Decision-First UI) */}
      <div>
        <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award size={18} style={{ color: 'var(--color-warning)' }} />
          <h3 style={{ fontSize: '14px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--color-primary)' }}>
            TOP HOTSPOTS (RANKED BY PARKING IMPACT SCORE)
          </h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          {topRankedHotspots.map((h, i) => {
            const isSelected = activeSelected && h.police_station === activeSelected.police_station && h.lat_round === activeSelected.lat_round;

            return (
              <div
                key={i}
                onClick={() => handleSelect(h)}
                className="clickable card"
                style={{
                  padding: '16px',
                  borderLeft: isSelected ? '4px solid var(--color-primary)' : '1px solid var(--border-color)',
                  backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                  boxShadow: 'var(--shadow-sm)',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                {/* Ranking Badge */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary)',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  #{i + 1}
                </div>

                <div>
                  <strong style={{ fontSize: '13.5px', color: 'var(--color-primary)' }}>
                    {h.police_station} Sector
                  </strong>
                  <div style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    GPS: {parseFloat(h.lat_round).toFixed(3)}, {parseFloat(h.lon_round).toFixed(3)}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                  <div>
                    <span style={{ display: 'block', fontSize: '9px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Active Violations</span>
                    <strong style={{ fontSize: '12.5px' }}>{h.violation_count}</strong>
                  </div>
                  <div>
                    <span style={{ display: 'block', fontSize: '9px', color: 'var(--color-text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Parking Impact Score</span>
                    <strong style={{ fontSize: '12.5px', color: 'var(--color-critical)' }}>
                      {h.calculatedScore}/100
                    </strong>
                  </div>
                </div>

                <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--color-primary)', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                  Response: {formatPriority(h.priority)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Main Grid Layout */}
      <div className="grid-main-side" style={{ alignItems: 'start' }}>
        
        {/* Left Pane: Secondary Searchable Registry Table */}
        <div className="card" style={{ gap: '16px' }}>
          <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
            <div>
              <h3 className="card-title">Sectors Registry</h3>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                Searchable operational inventory of all congestion zones ({filteredHotspots.length} matching)
              </span>
            </div>
          </div>

          {/* Filters Bar */}
          <div style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            backgroundColor: 'var(--bg-app)',
            padding: '12px',
            borderRadius: '4px',
            border: '1px solid var(--border-color)'
          }}>
            {/* Search Input */}
            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '180px' }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>Search Sectors</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search station or action..."
                  style={{
                    width: '100%',
                    padding: '6px 10px 6px 28px',
                    fontSize: '12.5px',
                    borderRadius: '4px',
                    border: '1px solid var(--border-color)',
                    outline: 'none'
                  }}
                />
                <Search size={14} style={{ position: 'absolute', left: '8px', top: '9px', color: 'var(--color-text-secondary)' }} />
              </div>
            </div>

            {/* Priority Filter */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '100px' }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>Priority Level</label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                style={{
                  padding: '6px',
                  fontSize: '12.5px',
                  borderRadius: '4px',
                  border: '1px solid var(--border-color)',
                  outline: 'none',
                  backgroundColor: '#FFFFFF'
                }}
              >
                <option value="All">All Levels</option>
                <option value="P1">P1 - Critical</option>
                <option value="P2">P2 - High</option>
                <option value="P3">P3 - Medium</option>
                <option value="P4">P4 - Routine</option>
              </select>
            </div>

            {/* Sorting Control */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '120px' }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>Sort Order</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  padding: '6px',
                  fontSize: '12.5px',
                  borderRadius: '4px',
                  border: '1px solid var(--border-color)',
                  outline: 'none',
                  backgroundColor: '#FFFFFF'
                }}
              >
                <option value="Impact">Congestion Impact</option>
                <option value="Violations">Violation Count</option>
                <option value="Priority">Priority Index</option>
              </select>
            </div>
          </div>

          {/* List of Hotspots formatted as a clean registry table */}
          {paginatedHotspots.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px' }}>
              <MapPin size={24} style={{ opacity: 0.3 }} />
              <div className="empty-state-title">No Sectors Found</div>
              <div className="empty-state-desc">Try clearing filters or typing a different search query.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {paginatedHotspots.map((h, i) => {
                const isSelected = activeSelected && h.police_station === activeSelected.police_station && h.lat_round === activeSelected.lat_round;
                const pressureText = formatCongestionPressure(h.intelligence_score || h.impact_score);
                const statusClass = getStatusColorClass(h.priority);
                
                return (
                  <div
                    key={i}
                    onClick={() => handleSelect(h)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '4px',
                      border: '1px solid var(--border-color)',
                      borderLeft: isSelected ? '4px solid var(--color-primary)' : '1px solid var(--border-color)',
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'all 0.15s ease'
                    }}
                    className="clickable"
                  >
                    <div>
                      <strong style={{ fontSize: '13px', color: 'var(--color-primary)' }}>
                        {h.police_station} Sector
                      </strong>
                      <div style={{ fontSize: '11.5px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                        <span>{h.violation_count} Active Violations | {pressureText}</span>
                      </div>
                    </div>
                    <span className={`badge ${statusClass}`} style={{ padding: '2px 6px', fontSize: '10px' }}>
                      {h.priority}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              borderTop: '1px solid var(--border-color)', 
              paddingTop: '12px',
              marginTop: '8px'
            }}>
              <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                Page {currentPage} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className="btn-primary"
                  style={{ 
                    width: 'auto', 
                    padding: '6px 12px', 
                    fontSize: '11px',
                    backgroundColor: currentPage === 1 ? '#CBD5E1' : 'var(--color-primary)',
                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                  }}
                >
                  <ArrowLeft size={12} style={{ marginRight: '2px' }} />
                  <span>Prev</span>
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="btn-primary"
                  style={{ 
                    width: 'auto', 
                    padding: '6px 12px', 
                    fontSize: '11px',
                    backgroundColor: currentPage === totalPages ? '#CBD5E1' : 'var(--color-primary)',
                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                  }}
                >
                  <span>Next</span>
                  <ArrowRight size={12} style={{ marginLeft: '2px' }} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Pane: Decision Brief Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* WHY THIS HOTSPOT MATTERS panel */}
          {activeSelected && (
            <div className="card" style={{ borderLeft: '4px solid var(--color-warning)', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-warning)', fontWeight: 'bold', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px' }}>
                <AlertCircle size={15} />
                <span>WHY THIS HOTSPOT MATTERS</span>
              </div>
              <p style={{ fontSize: '12.5px', lineHeight: 1.5, color: 'var(--color-text)' }}>
                {whySelectedMattersText}
              </p>
            </div>
          )}

          <DecisionCard hotspot={activeSelected} />
        </div>

      </div>

    </div>
  );
}
