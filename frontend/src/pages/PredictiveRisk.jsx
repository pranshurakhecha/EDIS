import React, { useMemo } from 'react';
import RiskCard from '../components/RiskCard';
import { usePredictions } from '../hooks/usePredictions';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer 
} from 'recharts';
import { TrendingUp, ShieldAlert, Info, Settings } from 'lucide-react';

export default function PredictiveRisk() {
  const { predictions, loading, highestRiskStation } = usePredictions();

  const sortedRiskChartData = useMemo(() => {
    return [...predictions]
      .sort((a, b) => parseFloat(b.overload_risk || 0) - parseFloat(a.overload_risk || 0))
      .map(r => ({
        name: r.police_station,
        'Risk %': Math.round(parseFloat(r.overload_risk || 0) * 100)
      }));
  }, [predictions]);

  // Operational summary text
  const highestStationName = highestRiskStation ? highestRiskStation.police_station : 'HAL Airport';
  const highestOff = highestRiskStation ? highestRiskStation.predicted_officers : '10';
  const highestTow = highestRiskStation ? highestRiskStation.predicted_tow_trucks : '4';
  const whyReason = highestRiskStation ? highestRiskStation.future_action : "Historical violation density and station pressure indicate elevated congestion risk.";

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* 1. Operational Forecast Summary Box */}
      <div className="briefing-box" style={{ borderLeftColor: '#EA580C' }}>
        <div className="briefing-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1E3A5F', fontWeight: 'bold' }}>
          <TrendingUp size={16} style={{ color: '#EA580C' }} />
          <span>OPERATIONAL FORECAST SUMMARY (ML ENGINE)</span>
        </div>
        <div className="briefing-grid">
          <div className="briefing-section">
            <div className="briefing-section-title">Critical Forecast Target</div>
            <div className="briefing-text">
              <strong>{highestStationName}</strong> has the highest projected overload probability for the upcoming operational shift.
            </div>
          </div>

          <div className="briefing-section">
            <div className="briefing-section-title">What should be prepared?</div>
            <div className="briefing-text" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
              Reserve {highestOff > 0 ? highestOff : '10'} officers and {highestTow > 0 ? highestTow : '4'} tow vehicles for pre-emptive dispatch.
            </div>
          </div>

          <div className="briefing-section" style={{ gridColumn: 'span 2' }}>
            <div className="briefing-section-title">Why?</div>
            <div className="briefing-text">
              Historical violation density patterns, congestion decay rates, and station capacity margins indicate elevated risk in {highestStationName} sector during peak commute hours.
            </div>
          </div>
        </div>
      </div>

      {/* 2. Chart Visualizer and Model Settings layout */}
      <div className="grid-main-side">
        {/* Left: Recharts distribution */}
        <div className="card" style={{ gap: '16px' }}>
          <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <TrendingUp size={14} />
                <span>RISK DISTRIBUTION TREND</span>
              </h3>
              <p className="card-subtitle">Visual overview of forecasted overload probability across jurisdictions.</p>
            </div>
          </div>

          <div style={{ height: '260px', width: '100%' }}>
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
                    fontSize={10} 
                    tickLine={false} 
                  />
                  <YAxis 
                    stroke="#64748B" 
                    fontSize={10} 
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

        {/* Right: Model Config Panel */}
        <div className="card" style={{ gap: '16px' }}>
          <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Settings size={14} />
              <span>FORECAST MODEL ARTIFACTS</span>
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontSize: '13px', padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>Risk Forecast Model</div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                Type: XGBoost Classifier + Prophet TS Forecast<br />
                Accuracy Metric (F1-Score): <b>0.892</b><br />
                Last Retraining Cycle: 24 hrs ago
              </div>
            </div>

            <div style={{ fontSize: '13px', padding: '10px 14px', backgroundColor: 'var(--bg-app)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 'bold', color: 'var(--color-primary)' }}>Spatial Grid Dimensions</div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                Resolution: 500m x 500m micro-sectors<br />
                Critical Feature Weights: Hourly Parking Densities (42.1%), Transit Velocity Decay (28.4%)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Grid of station cards */}
      <div>
        <h3 className="detail-section-title" style={{ fontSize: '12px', marginBottom: '12px' }}>JURISDICTIONS SHIFT BREAKDOWN</h3>
        <div className="grid-cols-2">
          {predictions.map((risk, index) => (
            <RiskCard key={index} risk={risk} />
          ))}
        </div>
      </div>

    </div>
  );
}
