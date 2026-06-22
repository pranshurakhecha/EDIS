import React, { useMemo, useState, useEffect } from 'react';
import HotspotMap from '../components/CommandCenter/HotspotMap';
import { useHotspots } from '../hooks/useHotspots';
import { fetchHotspotStories } from '../services/api';
import { Search, ArrowLeft, ArrowRight, MapPin, AlertCircle, ShieldAlert, Eye } from 'lucide-react';
import { formatPriorityLabel, getStatusColorClass } from '../utils/formatters';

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

  // Load hotspot stories for narrative content
  const [stories, setStories] = useState([]);
  useEffect(() => {
    async function loadStories() {
      const data = await fetchHotspotStories();
      setStories(data);
    }
    loadStories();
  }, []);

  const activeSelected = selectedHotspot || paginatedHotspots[0];

  // Find the matching story for the selected hotspot
  const selectedStory = useMemo(() => {
    if (!activeSelected || stories.length === 0) return null;
    // Try exact match on lat/lon/station
    const exact = stories.find(s => 
      s.police_station === activeSelected.police_station && 
      String(s.lat_round) === String(activeSelected.lat_round) &&
      String(s.lon_round) === String(activeSelected.lon_round)
    );
    if (exact) return exact;
    // Fallback: match on station name
    return stories.find(s => s.police_station === activeSelected.police_station) || null;
  }, [activeSelected, stories]);

  // If the selected hotspot itself has narrative fields (from hotspot_stories loaded as main data), use those
  const storyData = useMemo(() => {
    if (selectedStory) return selectedStory;
    // Check if activeSelected already has story fields from the main hotspots data
    if (activeSelected?.situation || activeSelected?.story_why_it_matters) {
      return activeSelected;
    }
    return null;
  }, [selectedStory, activeSelected]);

  const handleSelect = (h) => {
    onSelectHotspot(h);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* 3-Panel Layout: LEFT list | CENTER map | RIGHT intelligence */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 5fr 4fr', gap: '20px', alignItems: 'start' }}>
        
        {/* ═══ LEFT PANEL: Ranked Hotspot List ═══ */}
        <div className="card" style={{ gap: '12px', maxHeight: '700px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ marginBottom: '4px', paddingBottom: '8px' }}>
            <div>
              <h3 className="card-title">Hotspot Registry</h3>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                {filteredHotspots.length} zones identified
              </span>
            </div>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search station..."
                style={{
                  width: '100%',
                  padding: '6px 10px 6px 28px',
                  fontSize: '12px',
                  borderRadius: '4px',
                  border: '1px solid var(--border-color)',
                  outline: 'none'
                }}
              />
              <Search size={13} style={{ position: 'absolute', left: '8px', top: '9px', color: 'var(--color-text-secondary)' }} />
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                style={{ flex: 1, padding: '5px', fontSize: '11px', borderRadius: '4px', border: '1px solid var(--border-color)', outline: 'none' }}
              >
                <option value="All">All priorities</option>
                <option value="P1">P1 — Critical</option>
                <option value="P2">P2 — High</option>
                <option value="P3">P3 — Moderate</option>
                <option value="P4">P4 — Routine</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{ flex: 1, padding: '5px', fontSize: '11px', borderRadius: '4px', border: '1px solid var(--border-color)', outline: 'none' }}
              >
                <option value="Impact">By impact</option>
                <option value="Violations">By violations</option>
                <option value="Priority">By priority</option>
              </select>
            </div>
          </div>

          {/* Hotspot List */}
          <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {paginatedHotspots.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px' }}>
                <MapPin size={20} style={{ opacity: 0.3 }} />
                <div className="empty-state-title">No zones found</div>
              </div>
            ) : (
              paginatedHotspots.map((h, i) => {
                const isSelected = activeSelected && h.police_station === activeSelected.police_station && h.lat_round === activeSelected.lat_round;
                const statusClass = getStatusColorClass(h.priority);
                const impactIdx = parseFloat(h.parking_impact_index || h.parking_impact_score || h.impact_score || 0);
                
                return (
                  <div
                    key={i}
                    onClick={() => handleSelect(h)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '4px',
                      border: isSelected ? '1.5px solid var(--color-primary)' : '1px solid var(--border-color)',
                      borderLeft: isSelected ? '4px solid var(--color-primary)' : '1px solid var(--border-color)',
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ fontSize: '12.5px', color: 'var(--color-primary)' }}>
                          {h.police_station}
                        </strong>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '1px' }}>
                          {h.violation_count} violations · Impact: {impactIdx.toFixed(1)}
                        </div>
                      </div>
                      <span className={`badge ${statusClass}`} style={{ padding: '2px 5px', fontSize: '9px' }}>
                        {h.priority}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-primary)', fontWeight: 600, marginTop: '4px' }}>
                      {formatPriorityLabel(h.priority)}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '8px' }}>
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                Page {currentPage} of {totalPages}
              </span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => p - 1)}
                  className="btn-primary"
                  style={{ padding: '4px 8px', fontSize: '10px', width: 'auto', backgroundColor: currentPage === 1 ? '#CBD5E1' : 'var(--color-primary)', cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}
                >
                  <ArrowLeft size={10} />
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="btn-primary"
                  style={{ padding: '4px 8px', fontSize: '10px', width: 'auto', backgroundColor: currentPage === totalPages ? '#CBD5E1' : 'var(--color-primary)', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}
                >
                  <ArrowRight size={10} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ═══ CENTER PANEL: Map ═══ */}
        <div className="card" style={{ padding: 0, height: '700px', overflow: 'hidden' }}>
          <HotspotMap
            hotspots={hotspots}
            stations={[]}
            allocations={[]}
            selectedHotspot={activeSelected}
            onSelectHotspot={onSelectHotspot}
            pageType="HotspotIntelligence"
          />
        </div>

        {/* ═══ RIGHT PANEL: Intelligence Brief ═══ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '700px', overflowY: 'auto' }}>
          
          {activeSelected ? (
            <>
              {/* Hotspot Header */}
              <div className="card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
                <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
                  <div>
                    <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MapPin size={14} style={{ color: '#E11D48' }} />
                      <span>{activeSelected.police_station?.toUpperCase()}</span>
                    </h3>
                    <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                      {formatPriorityLabel(activeSelected.priority)}
                    </span>
                  </div>
                  <span className={`badge ${activeSelected.priority === 'P1' ? 'badge-critical' : activeSelected.priority === 'P2' ? 'badge-warning' : 'badge-info'}`}>
                    {activeSelected.priority}
                  </span>
                </div>

                {/* Metrics Row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                  <div style={{ padding: '8px 12px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Violations</div>
                    <strong style={{ fontSize: '15px', color: 'var(--color-primary)' }}>{activeSelected.violation_count}</strong>
                  </div>
                  <div style={{ padding: '8px 12px', backgroundColor: 'var(--bg-app)', borderRadius: '4px' }}>
                    <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Impact index</div>
                    <strong style={{ fontSize: '15px', color: 'var(--color-critical)' }}>
                      {parseFloat(activeSelected.parking_impact_index || activeSelected.parking_impact_score || activeSelected.impact_score || 0).toFixed(1)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Narrative Sections from Backend Stories */}
              {storyData ? (
                <>
                  {/* Situation */}
                  <div className="card" style={{ borderLeft: '4px solid var(--color-info)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-info)', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ShieldAlert size={12} />
                      <span>Situation</span>
                    </div>
                    <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--color-text)' }}>
                      {storyData.situation || 'No situation data available.'}
                    </p>
                  </div>

                  {/* Why It Matters */}
                  <div className="card" style={{ borderLeft: '4px solid var(--color-warning)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-warning)', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertCircle size={12} />
                      <span>Why it matters</span>
                    </div>
                    <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--color-text)' }}>
                      {storyData.story_why_it_matters || storyData.why_it_matters || 'No details available.'}
                    </p>
                  </div>

                  {/* Enforcement Focus */}
                  <div className="card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-primary)', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Eye size={12} />
                      <span>Enforcement focus</span>
                    </div>
                    <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--color-text)' }}>
                      {storyData.enforcement_focus || 'No enforcement focus available.'}
                    </p>
                  </div>

                  {/* Operational Note */}
                  <div className="card" style={{ borderLeft: '4px solid var(--color-healthy)', backgroundColor: 'var(--color-healthy-bg)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-healthy)', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Eye size={12} />
                      <span>Operational note</span>
                    </div>
                    <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--color-text)' }}>
                      {storyData.operational_note || 'No operational note available.'}
                    </p>
                  </div>
                </>
              ) : (
                <div className="card" style={{ borderLeft: '4px solid var(--color-info)' }}>
                  <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>
                    Intelligence narrative loading for {activeSelected.police_station}...
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="card empty-state" style={{ minHeight: '300px' }}>
              <MapPin size={32} style={{ opacity: 0.3, color: 'var(--color-primary)' }} />
              <div className="empty-state-title">No hotspot selected</div>
              <div className="empty-state-desc">Select a hotspot from the list or map to view intelligence.</div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
