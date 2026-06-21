// Computations and calculations for operational metrics

/**
 * Calculates expected congestion reduction range based on hotspot priority and violation count
 */
export function estimateExpectedReduction(violationCount, priority) {
  const count = parseInt(violationCount) || 0;
  let baseMin = 15;
  let baseMax = 22;

  if (priority === 'P1') {
    baseMin = 28;
    baseMax = 35;
  } else if (priority === 'P2') {
    baseMin = 20;
    baseMax = 28;
  } else if (priority === 'P3') {
    baseMin = 12;
    baseMax = 20;
  }

  // Adjust slightly by count
  const adjustment = Math.min(5, Math.floor(count / 50));
  return `${baseMin + adjustment}%–${baseMax + adjustment}%`;
}

/**
 * Computes resources needed for a sector
 */
export function calculateRequiredResources(violationCount, priority) {
  const count = parseInt(violationCount) || 0;
  let officers = 1;
  let towTrucks = 0;

  if (priority === 'P1' || count > 120) {
    officers = 4;
    towTrucks = 2;
  } else if (priority === 'P2' || count > 80) {
    officers = 2;
    towTrucks = 1;
  } else if (priority === 'P3' || count > 40) {
    officers = 2;
    towTrucks = 0;
  }

  return { officers, towTrucks };
}

/**
 * Aggregates summary statistics for display
 */
export function aggregateSummary(hotspots, stations) {
  const activeCount = hotspots.filter(h => ['P1', 'P2', 'P3'].includes(h.priority)).length;
  const criticalCount = hotspots.filter(h => h.priority === 'P1').length;
  const overloadedStationsCount = stations.filter(s => parseFloat(s.demand_pressure) > 0.75).length;
  
  return {
    activeCount,
    criticalCount,
    overloadedStationsCount
  };
}
