// Utility formatting functions for operational terminology

/**
 * Format raw priority level to dispatcher priority category
 */
export function formatPriority(priority) {
  switch (priority) {
    case 'P1': return 'Immediate Review';
    case 'P2': return 'High Priority Enforcement';
    case 'P3': return 'High Priority Enforcement';
    case 'P4': return 'Routine Monitoring';
    default: return 'Routine Monitoring';
  }
}

/**
 * Converts average intelligence score to Estimated City Congestion Pressure percentage
 */
export function formatCongestionPressure(score) {
  const num = parseFloat(score);
  if (isNaN(num)) return 'Stable (0.0%)';
  
  // Scale score to a user-friendly percentage
  const percentage = (num * 100).toFixed(1);
  if (num > 0.1) return `Critical Pressure (${percentage}%)`;
  if (num > 0.07) return `Elevated Pressure (${percentage}%)`;
  if (num > 0.03) return `Moderate Pressure (${percentage}%)`;
  return `Stable Pressure (${percentage}%)`;
}

/**
 * Format demand pressure ratio into operational load capacity text
 */
export function formatDemandPressure(pressure) {
  const num = parseFloat(pressure);
  if (isNaN(num)) return 'Capacity Stable';
  
  const percentage = Math.round(num * 100);
  if (num > 1.1) return `Critical Overload (${percentage}% Capacity)`;
  if (num > 0.95) return `Operational Peak (${percentage}% Capacity)`;
  if (num > 0.75) return `High Activity (${percentage}% Capacity)`;
  return `Normal Operations (${percentage}% Capacity)`;
}

/**
 * Format status color class based on state
 */
export function getStatusColorClass(status) {
  if (!status) return 'badge-info';
  const val = status.toLowerCase();
  if (val.includes('overload') || val.includes('critical') || val.includes('escalation')) {
    return 'badge-critical';
  }
  if (val.includes('high') || val.includes('warning') || val.includes('elevated')) {
    return 'badge-warning';
  }
  if (val.includes('healthy') || val.includes('stable') || val.includes('normal')) {
    return 'badge-healthy';
  }
  if (val === 'p1') return 'badge-critical';
  if (val === 'p2') return 'badge-warning';
  if (val === 'p3') return 'badge-info';
  if (val === 'p4') return 'badge-healthy';
  return 'badge-info';
}

/**
 * Format priority level to human-readable impact zone label
 */
export function formatPriorityLabel(priority) {
  switch (priority) {
    case 'P1': return 'Critical Impact Zone';
    case 'P2': return 'High Impact Zone';
    case 'P3': return 'Moderate Impact Zone';
    case 'P4': return 'Routine Monitoring Zone';
    default: return 'Routine Monitoring Zone';
  }
}
