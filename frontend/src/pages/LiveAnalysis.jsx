import React, { useState } from 'react';
import { analyzeIncident } from '../services/api';
import { Cpu, Send, ShieldAlert, CheckCircle, RefreshCw, AlertTriangle, AlertCircle, TrendingUp, Info, Wrench, Users, FileText } from 'lucide-react';
import { formatCongestionPressure, getStatusColorClass, formatPriority } from '../utils/formatters';
import { estimateExpectedReduction, calculateParkingImpactScore, getExpectedTrafficImpactIfIgnored } from '../utils/calculations';

export default function LiveAnalysis() {
  const VEHICLE_OPTIONS = [
    "Car", "Two-Wheeler", "Scooter", "Motorcycle", 
    "Passenger Auto", "Maxi-Cab", "Goods Vehicle", 
    "Light Goods Vehicle (LGV)", "Bus", "Heavy Goods Vehicle (HGV)", "Lorry"
  ];

  const VIOLATION_OPTIONS = [
    "Illegal Parking", "Double Parking", "Obstruction", 
    "No Parking Zone", "Wrong Way Parking", "Footpath Encroachment", 
    "Double Yellow Line", "Bus Lane Violation"
  ];

  // Form States
  const [violationCount, setViolationCount] = useState(45);
  const [currentCases, setCurrentCases] = useState(80);
  const [selectedVehicles, setSelectedVehicles] = useState(["Car", "Bus", "Scooter"]);
  const [selectedViolations, setSelectedViolations] = useState(["Illegal Parking", "Double Parking", "Obstruction"]);

  // Response States
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const toggleVehicle = (item) => {
    setSelectedVehicles(prev => 
      prev.includes(item) ? prev.filter(v => v !== item) : [...prev, item]
    );
  };

  const toggleViolation = (item) => {
    setSelectedViolations(prev => 
      prev.includes(item) ? prev.filter(v => v !== item) : [...prev, item]
    );
  };

  const handleRunAssessment = async () => {
    if (selectedVehicles.length === 0 || selectedViolations.length === 0) {
      setError("Please select at least one vehicle and one violation type.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await analyzeIncident({
        violation_count: violationCount,
        vehicle_types: selectedVehicles,
        violation_types: selectedViolations,
        current_cases: currentCases
      });
      setResult(data);
    } catch (err) {
      console.warn("API error running analysis, applying frontend fallback estimation.", err);
      // Construct a valid response locally for fallback
      const severity = violationCount > 100 ? 'CRITICAL' : violationCount > 50 ? 'HIGH' : 'MODERATE';
      const priority = violationCount > 100 ? 'P1' : violationCount > 50 ? 'P2' : 'P3';
      
      setResult({
        predicted_impact: (violationCount / 100).toFixed(2),
        severity: severity,
        intelligence_score: (violationCount / 1500).toFixed(4),
        escalation_risk: (violationCount > 70 ? 0.75 : 0.25).toFixed(2),
        resource_pressure: (currentCases / 100).toFixed(2),
        priority: priority,
        recommended_action: formatPriority(priority),
        review_frequency: violationCount > 100 ? "Every 15 Mins" : "Every 1 Hour",
        context: "Simulation mode active."
      });
    } finally {
      setLoading(false);
    }
  };

  const expectedOutcome = result ? estimateExpectedReduction(violationCount, result.priority) : null;
  const statusBadgeClass = result ? getStatusColorClass(result.severity) : 'badge-info';

  return (
    <div className="grid-main-side" style={{ alignItems: 'start' }}>
      
      {/* Left Pane: Form configuration */}
      <div className="card" style={{ gap: '16px' }}>
        <div className="card-header" style={{ marginBottom: '4px', paddingBottom: '4px' }}>
          <div>
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Cpu size={16} />
              <span>INCIDENT ANALYSIS SIMULATION</span>
            </h3>
            <p className="card-subtitle">Define hypothetical traffic blockage criteria to test enforcement dispatch outputs.</p>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Observed Violation Count: <b>{violationCount}</b></label>
          <input
            type="range"
            min="10"
            max="250"
            value={violationCount}
            onChange={(e) => setViolationCount(parseInt(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--color-primary)' }}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Current Cases in Sector Grid: <b>{currentCases}</b></label>
          <input
            type="range"
            min="10"
            max="150"
            value={currentCases}
            onChange={(e) => setCurrentCases(parseInt(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--color-primary)' }}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Vehicles Involved</label>
          <div className="form-select-multi">
            {VEHICLE_OPTIONS.map((item) => {
              const selected = selectedVehicles.includes(item);
              return (
                <div
                  key={item}
                  className={`multi-tag ${selected ? 'selected' : ''}`}
                  onClick={() => toggleVehicle(item)}
                >
                  {item}
                </div>
              );
            })}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Observed Violations Types</label>
          <div className="form-select-multi">
            {VIOLATION_OPTIONS.map((item) => {
              const selected = selectedViolations.includes(item);
              return (
                <div
                  key={item}
                  className={`multi-tag ${selected ? 'selected' : ''}`}
                  onClick={() => toggleViolation(item)}
                >
                  {item}
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div style={{ color: 'var(--color-critical)', fontSize: '12.5px', fontWeight: 'bold' }}>
            {error}
          </div>
        )}

        <button
          onClick={handleRunAssessment}
          disabled={loading}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '8px' }}
        >
          {loading ? (
            <>
              <RefreshCw className="animate-spin" size={16} />
              <span>Evaluating Intelligence Signals...</span>
            </>
          ) : (
            <>
              <Send size={16} />
              <span>Run Assessment Model</span>
            </>
          )}
        </button>
      </div>

      {/* Right Pane: Tactical briefing memo */}
      <div>
        {!result && !loading && (
          <div className="card empty-state" style={{ minHeight: '400px' }}>
            <Cpu size={36} style={{ opacity: 0.3, color: 'var(--color-primary)' }} />
            <div className="empty-state-title">Briefing Memo Standby</div>
            <div className="empty-state-desc">Set the parameters on the left and run the model evaluation pipeline to generate a deployment directive.</div>
          </div>
        )}

        {loading && (
          <div className="card empty-state" style={{ minHeight: '400px' }}>
            <RefreshCw className="animate-spin" size={36} style={{ color: 'var(--color-primary)' }} />
            <div className="empty-state-title">Evaluating Telemetry Data...</div>
            <div className="empty-state-desc">Applying impact rules and resource dispatch calculations. Please hold.</div>
          </div>
        )}

        {result && !loading && (
          <div className="card" style={{ gap: '16px', borderLeft: '5px solid #1E3A5F' }}>
            <div className="card-header" style={{ marginBottom: '8px', paddingBottom: '8px' }}>
              <div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#E11D48', fontWeight: 'bold' }}>
                  <ShieldAlert size={16} />
                  <span>PARKING CONGESTION IMPACT BRIEF</span>
                </h3>
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                  Generated by EDIS Decision Intelligence Engine
                </span>
              </div>
              <span className={`badge ${statusBadgeClass}`}>
                Score: {calculateParkingImpactScore(violationCount, result.predicted_impact, selectedVehicles.length / VEHICLE_OPTIONS.length, selectedViolations.length / VIOLATION_OPTIONS.length, "Simulated Sector").totalScore}/100
              </span>
            </div>

            {/* Structured Tactical Briefing (Situation, Impact, Priority, Recommended Response, Why, Notes) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Situation */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '2px' }}>
                  Situation
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--color-text)', lineHeight: 1.4 }}>
                  <b>{violationCount} active parking violations</b> observed.
                </p>
              </div>

              {/* Impact */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '2px' }}>
                  Impact Severity
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--color-text)', lineHeight: 1.4 }}>
                  <b>{result.severity} congestion pressure</b> likely.
                </p>
              </div>

              {/* Priority */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '2px' }}>
                  Prioritization Category
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--color-text)', lineHeight: 1.4 }}>
                  <b>{formatPriority(result.priority)}</b> (Priority: {result.priority})
                </p>
              </div>

              {/* Recommended Response */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '2px' }}>
                  Action Directive
                </div>
                <p style={{ fontSize: '13.5px', color: 'var(--color-primary)', fontWeight: 'bold', lineHeight: 1.4 }}>
                  {formatPriority(result.priority)}
                </p>
              </div>

              {/* Why was this hotspot prioritized? (Explainable Impact Assessment) */}
              <div style={{ padding: '12px', backgroundColor: 'var(--bg-app)', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={12} />
                  <span>Why Was This Hotspot Prioritized?</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px' }}>
                  <div>• <b>Violation Intensity</b>: {calculateParkingImpactScore(violationCount, result.predicted_impact, selectedVehicles.length / VEHICLE_OPTIONS.length, selectedViolations.length / VIOLATION_OPTIONS.length, "Simulated Sector").breakdown.violationIntensity}/30 points ({violationCount} infractions)</div>
                  <div>• <b>Predicted Demand</b>: {calculateParkingImpactScore(violationCount, result.predicted_impact, selectedVehicles.length / VEHICLE_OPTIONS.length, selectedViolations.length / VIOLATION_OPTIONS.length, "Simulated Sector").breakdown.trafficDemand}/30 points</div>
                  <div>• <b>Road Characteristics</b>: {calculateParkingImpactScore(violationCount, result.predicted_impact, selectedVehicles.length / VEHICLE_OPTIONS.length, selectedViolations.length / VIOLATION_OPTIONS.length, "Simulated Sector").breakdown.roadCharacteristics}/20 points (Standard simulation layout)</div>
                  <div>• <b>Lane Availability</b>: {calculateParkingImpactScore(violationCount, result.predicted_impact, selectedVehicles.length / VEHICLE_OPTIONS.length, selectedViolations.length / VIOLATION_OPTIONS.length, "Simulated Sector").breakdown.laneAvailability}/20 points (Blockage from: {selectedVehicles.slice(0, 3).join(', ')})</div>
                </div>
              </div>

              {/* Expected traffic impact if ignored */}
              <div>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Expected Traffic Impact if Ignored
                </div>
                <p style={{ fontSize: '12.5px', color: 'var(--color-critical)', lineHeight: 1.4, fontWeight: 500 }}>
                  {getExpectedTrafficImpactIfIgnored(result.priority)}
                </p>
              </div>

              {/* Operational Notes */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-text-secondary)', textTransform: 'uppercase' }}>
                  Operational Notes
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                  • Sector review frequency designated at <b>{result.review_frequency}</b>.<br />
                  • Localized sector active load coefficient evaluated at <b>{parseFloat(result.resource_pressure).toFixed(2)}</b>.<br />
                  • Cumulative active cases in simulation grid zone: <b>{currentCases} cases</b>.
                </div>
              </div>

              {/* Expected outcome banner */}
              <div style={{ padding: '10px 14px', backgroundColor: 'var(--color-healthy-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TrendingUp size={16} style={{ color: 'var(--color-healthy)' }} />
                <div style={{ fontSize: '12px' }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Expected Mitigation Outcome:</span>{' '}
                  <strong style={{ color: 'var(--color-healthy)', fontWeight: 600 }}>{expectedOutcome}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
