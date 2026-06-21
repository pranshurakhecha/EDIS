// API client for EDIS backend

const BASE_URL = 'http://localhost:8000';

export const MOCK_BRIEFING = {
  total_hotspots_count: 512,
  active_hotspots_count: 391,
  critical_hotspots_count: 14,
  total_stations: 24,
  stations_under_pressure: 8,
  avg_intel_score: 0.0384,
  recommended_action: "Deploy tow enforcement units to Shivajinagar, HAL Old Airport and City Market sectors.",
  escalations: [
    { overloaded_station: "Chamarajpet", backup_station: "Adugodi", distance: "2.14", required_officers: "4", required_trucks: "1", status: "ESCALATION_REQUIRED" },
    { overloaded_station: "Shivajinagar", backup_station: "None", distance: "0.00", required_officers: "6", required_trucks: "2", status: "ESCALATION_REQUIRED" }
  ],
  pressed_stations: [
    { police_station: "Chamarajpet", hotspot_count: "84", avg_score: "0.0398", demand_pressure: "1.20", status: "Overloaded" },
    { police_station: "Adugodi", hotspot_count: "175", avg_score: "0.0284", demand_pressure: "0.88", status: "Healthy" },
    { police_station: "Banaswadi", hotspot_count: "198", avg_score: "0.0317", demand_pressure: "0.84", status: "Healthy" },
    { police_station: "Basavanagudi", hotspot_count: "130", avg_score: "0.0292", demand_pressure: "0.87", status: "Healthy" },
    { police_station: "Byatarayanapura", hotspot_count: "160", avg_score: "0.0429", demand_pressure: "0.84", status: "Healthy" }
  ],
  active_allocations: [
    { overloaded_station: "Chamarajpet", backup_station: "Adugodi", distance: "2.145", required_officers: "4", required_trucks: "1", status: "ALLOCATED" },
    { overloaded_station: "Basavanagudi", backup_station: "Banashankari", distance: "1.890", required_officers: "3", required_trucks: "0", status: "ALLOCATED" },
    { overloaded_station: "Banaswadi", backup_station: "Bellandur", distance: "4.312", required_officers: "5", required_trucks: "2", status: "ALLOCATED" }
  ],
  recent_findings: [
    { time: "18:30", police_station: "Adugodi", violation_count: "45", intelligence_score: "0.1219", priority: "P1", recommended_action: "Tow Away Zones Enforcement" },
    { time: "18:15", police_station: "Ashok Nagar", violation_count: "38", intelligence_score: "0.0984", priority: "P2", recommended_action: "Deploy Mobile Patrols" },
    { time: "18:00", police_station: "Chamarajpet", violation_count: "50", intelligence_score: "0.0892", priority: "P1", recommended_action: "Establish Temporary No Parking" },
    { time: "17:45", police_station: "Bellandur", violation_count: "27", intelligence_score: "0.0714", priority: "P3", recommended_action: "Issue Citations" },
    { time: "17:30", police_station: "Banaswadi", violation_count: "31", intelligence_score: "0.0654", priority: "P2", recommended_action: "Deploy Mobile Patrols" }
  ]
};

export const MOCK_HOTSPOTS = [
  { lat_round: "12.9367", lon_round: "77.6192", police_station: "Adugodi", violation_count: "175", impact_score: "0.88", intelligence_score: "0.1219", priority: "P1", recommended_action: "Tow Away Zones Enforcement", recommended_resource: "4 Officers / 2 Tow Trucks", review_frequency: "Every 30 Mins", vehicle_diversity: "0.75", violation_diversity: "0.67" },
  { lat_round: "12.9595", lon_round: "77.6118", police_station: "Ashok Nagar", violation_count: "149", impact_score: "0.72", intelligence_score: "0.0984", priority: "P2", recommended_action: "Deploy Mobile Patrols", recommended_resource: "2 Officers / 1 Tow Truck", review_frequency: "Hourly", vehicle_diversity: "0.62", violation_diversity: "0.55" },
  { lat_round: "12.9649", lon_round: "77.5660", police_station: "Chamarajpet", violation_count: "114", impact_score: "1.20", intelligence_score: "0.1542", priority: "P1", recommended_action: "Tow Away Zones Enforcement", recommended_resource: "4 Officers / 2 Tow Trucks", review_frequency: "Every 15 Mins", vehicle_diversity: "0.85", violation_diversity: "0.75" },
  { lat_round: "13.0044", lon_round: "77.6535", police_station: "Banaswadi", violation_count: "198", impact_score: "0.84", intelligence_score: "0.1012", priority: "P2", recommended_action: "Deploy Mobile Patrols", recommended_resource: "3 Officers / 1 Tow Truck", review_frequency: "Every 2 Hours", vehicle_diversity: "0.58", violation_diversity: "0.50" },
  { lat_round: "12.9426", lon_round: "77.5692", police_station: "Basavanagudi", violation_count: "130", impact_score: "0.87", intelligence_score: "0.0924", priority: "P2", recommended_action: "Deploy Mobile Patrols", recommended_resource: "2 Officers / 1 Tow Truck", review_frequency: "Hourly", vehicle_diversity: "0.70", violation_diversity: "0.60" },
  { lat_round: "12.9152", lon_round: "77.6793", police_station: "Bellandur", violation_count: "189", impact_score: "0.71", intelligence_score: "0.0714", priority: "P3", recommended_action: "Issue Citations", recommended_resource: "2 Officers", review_frequency: "Every 4 Hours", vehicle_diversity: "0.50", violation_diversity: "0.45" }
];

export const MOCK_STATIONS = [
  { police_station: "Adugodi", hotspot_count: "175", avg_score: "0.0284", max_score: "0.1220", officers: "10", tow_trucks: "4", capacity_score: "200", demand_pressure: "0.875", status: "Healthy", centroid_lat: "12.9367", centroid_lon: "77.6192", spare_officers: "3", spare_trucks: "2", required_officers: "0", required_trucks: "0" },
  { police_station: "Ashok Nagar", hotspot_count: "149", avg_score: "0.0282", max_score: "0.1273", officers: "18", tow_trucks: "1", capacity_score: "205", demand_pressure: "0.727", status: "Healthy", centroid_lat: "12.9595", centroid_lon: "77.6118", spare_officers: "5", spare_trucks: "1", required_officers: "0", required_trucks: "0" },
  { police_station: "Banashankari", hotspot_count: "114", avg_score: "0.0127", max_score: "0.0961", officers: "14", tow_trucks: "5", capacity_score: "265", demand_pressure: "0.430", status: "Healthy", centroid_lat: "12.9275", centroid_lon: "77.5566", spare_officers: "4", spare_trucks: "2", required_officers: "0", required_trucks: "0" },
  { police_station: "Banaswadi", hotspot_count: "198", avg_score: "0.0317", max_score: "0.3756", officers: "11", tow_trucks: "5", capacity_score: "235", demand_pressure: "0.843", status: "Healthy", centroid_lat: "13.0044", centroid_lon: "77.6536", spare_officers: "3", spare_trucks: "2", required_officers: "0", required_trucks: "0" },
  { police_station: "Basavanagudi", hotspot_count: "130", avg_score: "0.0292", max_score: "0.1646", officers: "10", tow_trucks: "2", capacity_score: "150", demand_pressure: "0.867", status: "Healthy", centroid_lat: "12.9426", centroid_lon: "77.5693", spare_officers: "3", spare_trucks: "1", required_officers: "0", required_trucks: "0" },
  { police_station: "Bellandur", hotspot_count: "189", avg_score: "0.0414", max_score: "0.1410", officers: "14", tow_trucks: "5", capacity_score: "265", demand_pressure: "0.713", status: "Healthy", centroid_lat: "12.9152", centroid_lon: "77.6793", spare_officers: "4", spare_trucks: "2", required_officers: "0", required_trucks: "0" },
  { police_station: "Chamarajpet", hotspot_count: "84", avg_score: "0.0398", max_score: "0.2629", officers: "7", tow_trucks: "1", capacity_score: "95", demand_pressure: "1.200", status: "Overloaded", centroid_lat: "12.9650", centroid_lon: "77.5660", spare_officers: "2", spare_trucks: "1", required_officers: "4", required_trucks: "1" }
];

export const MOCK_RISK = [
  { police_station: "Chamarajpet", avg_risk: "0.0412", overload_risk: "0.154", predicted_status: "OVERLOADED", future_action: "Pre-emptively Deploy standby tow vehicle from Adugodi Pool.", predicted_officers: "4", predicted_tow_trucks: "1" },
  { police_station: "Adugodi", avg_risk: "0.0275", overload_risk: "0.068", predicted_status: "HEALTHY", future_action: "Maintain standard shift patrol levels.", predicted_officers: "0", predicted_tow_trucks: "0" },
  { police_station: "Basavanagudi", avg_risk: "0.0310", overload_risk: "0.082", predicted_status: "HEALTHY", future_action: "Monitor baseline demand indexes.", predicted_officers: "0", predicted_tow_trucks: "0" },
  { police_station: "Banaswadi", avg_risk: "0.0384", overload_risk: "0.095", predicted_status: "HEALTHY", future_action: "Prepare provider standby contract.", predicted_officers: "0", predicted_tow_trucks: "0" },
  { police_station: "Ashok Nagar", avg_risk: "0.0245", overload_risk: "0.034", predicted_status: "HEALTHY", future_action: "No action required.", predicted_officers: "0", predicted_tow_trucks: "0" }
];

export async function fetchBriefing() {
  try {
    const res = await fetch(`${BASE_URL}/api/briefing`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock briefing data due to error:", err);
    return MOCK_BRIEFING;
  }
}

export async function fetchHotspots() {
  try {
    const res = await fetch(`${BASE_URL}/api/hotspots`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock hotspots data due to error:", err);
    return MOCK_HOTSPOTS;
  }
}

export async function fetchStations() {
  try {
    const res = await fetch(`${BASE_URL}/api/stations`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock stations data due to error:", err);
    return MOCK_STATIONS;
  }
}

export async function fetchAllocations() {
  try {
    const res = await fetch(`${BASE_URL}/api/allocations`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock allocations data due to error:", err);
    return MOCK_BRIEFING.active_allocations;
  }
}

export async function fetchRisk() {
  try {
    const res = await fetch(`${BASE_URL}/api/risk`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock risk data due to error:", err);
    return MOCK_RISK;
  }
}

export async function analyzeIncident(params) {
  const res = await fetch(`${BASE_URL}/api/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(params)
  });
  if (!res.ok) {
    throw new Error('Analysis failed or connection error');
  }
  return await res.json();
}
