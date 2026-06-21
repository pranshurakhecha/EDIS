import React, { useMemo, useState } from 'react';
import RiskCard from '../components/PredictiveRisk/RiskCard';
import { usePredictions } from '../hooks/usePredictions';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer 
} from 'recharts';
import { TrendingUp, AlertTriangle, Search, ArrowLeft, ArrowRight, ShieldAlert, BadgeAlert } from 'lucide-react';

export default function PredictiveRisk() {
  const { predictions, loading, highestRiskStation } = usePredictions();

  // Search & Pagination States for the registry table
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Chart Data
  const sortedRiskChartData = useMemo(() => {
    return [...predictions]
      .sort((a, b) => parseFloat(b.overload_risk || 0) - parseFloat(a.overload_risk || 0))
      .map(r => ({
        name: r.police_station,
        'Risk %': Math.round(parseFloat(r.overload_risk || 0) * 100)
      }));
  }, [predictions]);

  // Top 5 Ranked Future Risks
  const topRisks = useMemo(() => {
    return [...predictions]
      .sort((a, b) => parseFloat(b.overload_risk || 0) - parseFloat(a.overload_risk || 0))
      .slice(0, 5);
  }, [predictions]);

  // Filtered predictions for the secondary registry table (excluding top 5 to avoid duplication if desired, or showing all. Let's show all for completeness, but allow searching)
  const filteredPredictions = useMemo(() => {
    let result = [...predictions];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(r => r.police_station.toLowerCase().includes(q) || r.predicted_status.toLowerCase().includes(q));
    }
    return result;
  }, [predictions, searchQuery]);

  // Paginated predictions for the table
  const paginatedPredictions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPredictions.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPredictions, currentPage]);

  const totalPages = Math.ceil(filteredPredictions.length / itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Operational forecast summary targets
  const highestStationName = highestRiskStation ? highestRiskStation.police_station : 'HAL Airport';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Operational Forecast Summary Box */}
      <div className="briefing-box" style={{ borderLeftColor: '#EA580C' }}>
        <div className="briefing-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1E3A5F', fontWeight: 'bold' }}>
          <TrendingUp size={16} style={{ color: '#EA580C' }} />
          <span>Operational Forecast Summary</span>
        </div>
        <div className="briefing-grid">
          <div className="briefing-section">
            <div className="briefing-section-title">Critical Forecast Target</div>
            <div className="briefing-text">
              <strong>{highestStationName}</strong> exhibits the highest projected overload risk probability for the upcoming cycle.
            </div>
          </div>

          <div className="briefing-section">
            <div className="briefing-section-title">Preparation Directive</div>
            <div className="briefing-text" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
              Flag {highestStationName} sector for immediate review and initiate pre-emptive parking demand checks.
            </div>
          </div>

          <div className="briefing-section" style={{ gridColumn: 'span 2' }}>
            <div className="briefing-section-title">Forecast Methodology Context</div>
            <div className="briefing-text" style={{ color: 'var(--color-text-secondary)' }}>
              Note: This forecast utilizes predictions from the CatBoost demand prediction pipeline as a supporting signal alongside historical patterns and road telemetry, rather than as a standalone forecasting tool.
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Future Risks (Top 5 only, ranked) and Risk Distribution Chart */}
      <div className="grid-main-side">
        
        {/* Left: Top 5 ranked risks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <BadgeAlert size={16} style={{ color: 'var(--color-critical)' }} />
            <h3 style={{ fontSize: '13.5px', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--color-primary)' }}>
              TOP FUTURE RISKS (TOP 5 RANKED)
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topRisks.map((r, index) => {
              const riskPercent = Math.round(parseFloat(r.overload_risk) * 100);

              return (
                <div 
                  key={index} 
                  style={{
                    padding: '12px 16px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    borderLeft: `4px solid ${riskPercent > 10 ? 'var(--color-critical)' : 'var(--color-warning)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--color-primary)' }}>
                      #{index + 1} {r.police_station} Sector
                    </span>
                    <span className={`badge ${riskPercent > 10 ? 'badge-critical' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                      {riskPercent}% Overload Prob.
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    <b>Supporting Signal:</b> CatBoost demand forecast signal indicates elevated parking intensity.
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 600, marginTop: '2px' }}>
                    <b>Directive:</b> {riskPercent > 10 ? 'Immediate Review' : 'Routine Monitoring'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Chart showing overall risk trend (Operational Command Visual) */}
        <div className="card" style={{ gap: '16px', height: '100%' }}>
          <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <TrendingUp size={14} />
                <span>RISK DISTRIBUTION TREND</span>
              </h3>
              <p className="card-subtitle">Forecasted overload probability distribution across all city jurisdictions.</p>
            </div>
          </div>

          <div style={{ height: '240px', width: '100%' }}>
            {sortedRiskChartData.length === 0 ? (
              <div className="empty-state" style={{ height: '100%' }}>Loading telemetry trends...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sortedRiskChartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                >
                  <XAxis 
                    dataKey="name" 
                    stroke="#64748B" 
                    fontSize={9} 
                    tickLine={false} 
                  />
                  <YAxis 
                    stroke="#64748B" 
                    fontSize={9} 
                    tickLine={false} 
                    unit="%" 
                  />
                  <ChartTooltip
                    contentStyle={{ 
                      backgroundColor: '#1E3A5F', 
                      border: 'none', 
                      borderRadius: '4px',
                      color: '#FFFFFF',
                      fontSize: '11px'
                    }}
                    itemStyle={{ color: '#FFFFFF' }}
                    labelStyle={{ fontWeight: 700, marginBottom: '4px' }}
                  />
                  <Bar 
                    dataKey="Risk %" 
                    fill="var(--color-warning)" 
                    radius={[3, 3, 0, 0]} 
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* 3. Searchable Registry Table of all stations (replaces 54 cards) */}
      <div className="card" style={{ gap: '16px' }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', paddingBottom: '8px' }}>
          <div>
            <h3 className="card-title">All Sector Risk Telemetry Registry</h3>
            <p className="card-subtitle">Searchable database of future risk coefficients, status predictions, and pre-emptive directives.</p>
          </div>
          
          {/* Search bar */}
          <div style={{ position: 'relative', width: '240px' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jurisdiction..."
              style={{
                width: '100%',
                padding: '6px 10px 6px 28px',
                fontSize: '12px',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                outline: 'none'
              }}
            />
            <Search size={14} style={{ position: 'absolute', left: '8px', top: '8px', color: 'var(--color-text-secondary)' }} />
          </div>
        </div>

        {/* Search Results Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--color-text-secondary)', fontWeight: 'bold' }}>
                <th style={{ padding: '8px 12px' }}>Jurisdiction</th>
                <th style={{ padding: '8px 12px' }}>Overload Risk</th>
                <th style={{ padding: '8px 12px' }}>Predicted Status</th>
                <th style={{ padding: '8px 12px' }}>Pre-emptive Action Directive</th>
              </tr>
            </thead>
            <tbody>
              {paginatedPredictions.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                    No jurisdictions found.
                  </td>
                </tr>
              ) : (
                paginatedPredictions.map((r, i) => {
                  const riskPercent = Math.round(parseFloat(r.overload_risk) * 100);
                  const isHigh = riskPercent > 10;
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-color)', hover: { backgroundColor: 'var(--bg-app)' } }}>
                      <td style={{ padding: '10px 12px', fontWeight: 'bold', color: 'var(--color-primary)' }}>{r.police_station}</td>
                      <td style={{ padding: '10px 12px', color: isHigh ? 'var(--color-critical)' : 'var(--color-text)' }}><b>{riskPercent}%</b></td>
                      <td style={{ padding: '10px 12px' }}>
                        <span className={`badge ${r.predicted_status.includes('OVERLOAD') ? 'badge-critical' : 'badge-healthy'}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                          {r.predicted_status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--color-text-secondary)' }}>{r.future_action}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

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
                onClick={() => handlePageChange(currentPage - 1)}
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
                onClick={() => handlePageChange(currentPage + 1)}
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

    </div>
  );
}
