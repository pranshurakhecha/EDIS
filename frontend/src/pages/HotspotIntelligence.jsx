import React from 'react';
import DecisionCard from '../components/DecisionCard';
import { useHotspots } from '../hooks/useHotspots';
import { Search, SlidersHorizontal, ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { formatCongestionPressure, getStatusColorClass, formatPriority } from '../utils/formatters';

export default function HotspotIntelligence({ 
  hotspots, 
  selectedHotspot, 
  onSelectHotspot 
}) {
  const {
    filteredHotspots,
    paginatedHotspots,
    setSelectedHotspot,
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

  // Connect local hook selection to parent map selection when needed
  const activeSelected = selectedHotspot || paginatedHotspots[0];

  const handleSelect = (h) => {
    onSelectHotspot(h);
  };

  return (
    <div className="grid-main-side" style={{ alignItems: 'start' }}>
      
      {/* Left Pane: Search, Filter, Sort and Paginated Hotspots List */}
      <div className="card" style={{ gap: '16px' }}>
        <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
          <div>
            <h3 className="card-title">Enforcement Sectors Directory</h3>
            <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
              Prioritized list of congestion bottlenecks requiring intervention ({filteredHotspots.length} matching)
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

        {/* List of Hotspots */}
        {paginatedHotspots.length === 0 ? (
          <div className="empty-state" style={{ padding: '32px' }}>
            <MapPin size={24} style={{ opacity: 0.3 }} />
            <div className="empty-state-title">No Sectors Found</div>
            <div className="empty-state-desc">Try clearing filters or typing a different search query.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {paginatedHotspots.map((h, i) => {
              const isSelected = activeSelected && h.police_station === activeSelected.police_station && h.lat_round === activeSelected.lat_round;
              const pressureText = formatCongestionPressure(h.intelligence_score || h.impact_score);
              const statusClass = getStatusColorClass(h.priority);
              
              return (
                <div
                  key={i}
                  onClick={() => handleSelect(h)}
                  style={{
                    padding: '12px 16px',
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
                    <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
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
      <div>
        <DecisionCard hotspot={activeSelected} />
      </div>

    </div>
  );
}
