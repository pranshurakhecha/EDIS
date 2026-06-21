// Computations and calculations for operational metrics

/**
 * Calculates expected congestion reduction range based on hotspot priority and violation count
 */
export function estimateExpectedReduction(violationCount, priority) {
  if (priority === 'P1') {
    return "Likely high reduction in localized congestion pressure and bottleneck resolution if review occurs promptly.";
  } else if (priority === 'P2') {
    return "Moderate reduction in traffic backup and corridor delay if enforcement action is taken.";
  } else if (priority === 'P3') {
    return "Minor improvement in flow velocity; assists in local patrol visibility.";
  }
  return "Routine baseline flow support.";
}

/**
 * Computes Parking Impact Score (0-100) based on four pillars:
 * 1. Parking Violation Intensity (30%)
 * 2. Predicted Traffic Demand (30%)
 * 3. Road Characteristics (20%)
 * 4. Lane Availability (20%)
 */
export function calculateParkingImpactScore(violationCount, impactScore, vehicleDiversity, violationDiversity, policeStation) {
  const count = parseFloat(violationCount) || 0;
  const rawImpact = parseFloat(impactScore) || 0;
  const vehDiv = parseFloat(vehicleDiversity) || 0.5;
  const violDiv = parseFloat(violationDiversity) || 0.5;
  
  // 1. Violation Intensity (30% weight) - scales with violation count up to 150
  const violationIntensity = Math.min(count / 150.0, 1.0) * 30.0;
  
  // 2. Predicted Traffic Demand (30% weight) - scales with predictive model impact
  const normalizedImpact = rawImpact > 10.0 ? rawImpact / 150.0 : rawImpact;
  const trafficDemand = Math.min(normalizedImpact, 1.0) * 30.0;
  
  // 3. Road Characteristics (20% weight) - major corridors score higher
  let roadCharacteristics = 8.0; 
  const stationLower = (policeStation || '').toLowerCase();
  if (stationLower.includes('chamarajpet') || stationLower.includes('shivajinagar') || stationLower.includes('city market') || stationLower.includes('upparpet')) {
    roadCharacteristics = 20.0; // Major Arterial
  } else if (stationLower.includes('adugodi') || stationLower.includes('ashok nagar') || stationLower.includes('bellandur') || stationLower.includes('hsr')) {
    roadCharacteristics = 15.0; // Commercial Corridor
  } else if (stationLower.includes('banaswadi') || stationLower.includes('basavanagudi') || stationLower.includes('jayanagara')) {
    roadCharacteristics = 12.0; // Collector Road
  }
  
  // 4. Lane Availability (20% weight) - higher diversity of blockage reduces availability
  const laneBlockageFactor = 0.3 + 0.7 * Math.max(vehDiv, violDiv);
  const laneAvailability = (1.0 - Math.min(laneBlockageFactor, 1.0)) * 20.0;
  
  const totalScore = violationIntensity + trafficDemand + roadCharacteristics + laneAvailability;
  
  return {
    totalScore: Math.round(Math.min(Math.max(totalScore, 0), 100)),
    breakdown: {
      violationIntensity: Math.round(violationIntensity),
      trafficDemand: Math.round(trafficDemand),
      roadCharacteristics: Math.round(roadCharacteristics),
      laneAvailability: Math.round(laneAvailability)
    }
  };
}

/**
 * Returns qualitative consequence of ignoring the parking congestion
 */
export function getExpectedTrafficImpactIfIgnored(priority) {
  if (priority === 'P1') {
    return "Severe corridor backup. Double-parked obstacles will choke traffic throughput, causing arterial spillover and localized delays of up to 45 minutes.";
  } else if (priority === 'P2' || priority === 'P3') {
    return "Moderate flow degradation. Prolonged blockages will reduce average vehicle velocity on commercial loops and collector junctions.";
  }
  return "Negligible traffic flow risk; minor street-level parking clutter.";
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

