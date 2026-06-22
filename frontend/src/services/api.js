// API client for EDIS backend

const BASE_URL = 'http://localhost:8000';

export const MOCK_BRIEFING = {
  city_summary: {
    total_hotspots: 7814,
    priority_1_hotspots: 783,
    average_impact_index: 18.05
  },
  current_situation: "EDIS analyzed 7,814 parking hotspots across the city. 783 locations were classified as Priority 1 hotspots requiring immediate attention. The highest-impact hotspot recorded 4,411 parking violations and achieved a Parking Impact Index of 100.00.",
  why_edis_is_concerned: "Parking violations are concentrated within a relatively small set of high-impact locations. These hotspots exhibit elevated violation density, congestion impact, and intelligence scores, indicating a greater likelihood of parking-induced traffic disruption.",
  operational_insight: "While most hotspots fall within routine monitoring thresholds, 783 Priority 1 locations and 1,171 Priority 2 locations account for a significant share of observed parking pressure. Targeted enforcement at these locations is likely to produce the greatest operational benefit.",
  top_attention_areas: [
    {
      impact_index: 100.0,
      priority: "P1",
      violations: 4411,
      impact_score: 8889.0,
      police_station: "Shivajinagar",
      lat_round: 12.981,
      lon_round: 77.61,
      why_it_matters: "High concentration of parking violations | Elevated congestion impact detected | High-priority enforcement zone | Multiple vehicle categories involved",
      situation: "Parking activity remains within routine monitoring thresholds.",
      story_why_it_matters: "High violation concentration, Elevated congestion impact, Multiple vehicle categories involved",
      enforcement_focus: "Immediate field verification and targeted parking enforcement.",
      operational_note: "This hotspot ranks among the highest parking-induced congestion risks identified by EDIS."
    },
    {
      impact_index: 91.72,
      priority: "P1",
      violations: 3745,
      impact_score: 6213.0,
      police_station: "City Market",
      lat_round: 12.964,
      lon_round: 77.577,
      why_it_matters: "High concentration of parking violations | Elevated congestion impact detected | High-priority enforcement zone | Multiple vehicle categories involved",
      situation: "Parking activity remains within routine monitoring thresholds.",
      story_why_it_matters: "High violation concentration, Elevated congestion impact, Multiple vehicle categories involved",
      enforcement_focus: "Immediate field verification and targeted parking enforcement.",
      operational_note: "This hotspot ranks among the highest parking-induced congestion risks identified by EDIS."
    },
    {
      impact_index: 88.33,
      priority: "P1",
      violations: 3343,
      impact_score: 3769.0,
      police_station: "HAL Old Airport",
      lat_round: 12.934,
      lon_round: 77.691,
      why_it_matters: "High concentration of parking violations | Elevated congestion impact detected | High-priority enforcement zone | Multiple vehicle categories involved",
      situation: "Parking activity remains within routine monitoring thresholds.",
      story_why_it_matters: "High violation concentration, Elevated congestion impact, Multiple vehicle categories involved",
      enforcement_focus: "Immediate field verification and targeted parking enforcement.",
      operational_note: "This hotspot ranks among the highest parking-induced congestion risks identified by EDIS."
    }
  ]
};

export const MOCK_HOTSPOTS = [
  { lat_round: "12.9367", lon_round: "77.6192", police_station: "Adugodi", violation_count: "175", impact_score: "82", intelligence_score: "0.82", parking_impact_score: "82", priority: "P1", recommended_action: "Immediate Review", recommended_resource: "", review_frequency: "Every 30 Mins", vehicle_diversity: "0.75", violation_diversity: "0.67" },
  { lat_round: "12.9595", lon_round: "77.6118", police_station: "Ashok Nagar", violation_count: "149", impact_score: "68", intelligence_score: "0.68", parking_impact_score: "68", priority: "P2", recommended_action: "High Priority Enforcement", recommended_resource: "", review_frequency: "Hourly", vehicle_diversity: "0.62", violation_diversity: "0.55" },
  { lat_round: "12.9649", lon_round: "77.5660", police_station: "Chamarajpet", violation_count: "114", impact_score: "89", intelligence_score: "0.89", parking_impact_score: "89", priority: "P1", recommended_action: "Immediate Review", recommended_resource: "", review_frequency: "Every 15 Mins", vehicle_diversity: "0.85", violation_diversity: "0.75" },
  { lat_round: "13.0044", lon_round: "77.6535", police_station: "Banaswadi", violation_count: "198", impact_score: "79", intelligence_score: "0.79", parking_impact_score: "79", priority: "P1", recommended_action: "Immediate Review", recommended_resource: "", review_frequency: "Every 2 Hours", vehicle_diversity: "0.58", violation_diversity: "0.50" },
  { lat_round: "12.9426", lon_round: "77.5692", police_station: "Basavanagudi", violation_count: "130", impact_score: "58", intelligence_score: "0.58", parking_impact_score: "58", priority: "P2", recommended_action: "High Priority Enforcement", recommended_resource: "", review_frequency: "Hourly", vehicle_diversity: "0.70", violation_diversity: "0.60" },
  { lat_round: "12.9152", lon_round: "77.6793", police_station: "Bellandur", violation_count: "189", impact_score: "42", intelligence_score: "0.42", parking_impact_score: "42", priority: "P3", recommended_action: "High Priority Enforcement", recommended_resource: "", review_frequency: "Every 4 Hours", vehicle_diversity: "0.50", violation_diversity: "0.45" }
];

export const MOCK_STATIONS = [
  { police_station: "Adugodi", hotspot_count: "175", avg_score: "0.0284", max_score: "0.1220", capacity_score: "200", demand_pressure: "0.875", status: "Healthy", centroid_lat: "12.9367", centroid_lon: "77.6192" },
  { police_station: "Ashok Nagar", hotspot_count: "149", avg_score: "0.0282", max_score: "0.1273", capacity_score: "205", demand_pressure: "0.727", status: "Healthy", centroid_lat: "12.9595", centroid_lon: "77.6118" },
  { police_station: "Banashankari", hotspot_count: "114", avg_score: "0.0127", max_score: "0.0961", capacity_score: "265", demand_pressure: "0.430", status: "Healthy", centroid_lat: "12.9275", centroid_lon: "77.5566" },
  { police_station: "Banaswadi", hotspot_count: "198", avg_score: "0.0317", max_score: "0.3756", capacity_score: "235", demand_pressure: "0.843", status: "Healthy", centroid_lat: "13.0044", centroid_lon: "77.6536" },
  { police_station: "Basavanagudi", hotspot_count: "130", avg_score: "0.0292", max_score: "0.1646", capacity_score: "150", demand_pressure: "0.867", status: "Healthy", centroid_lat: "12.9426", centroid_lon: "77.5693" },
  { police_station: "Bellandur", hotspot_count: "189", avg_score: "0.0414", max_score: "0.1410", capacity_score: "265", demand_pressure: "0.713", status: "Healthy", centroid_lat: "12.9152", centroid_lon: "77.6793" },
  { police_station: "Chamarajpet", hotspot_count: "84", avg_score: "0.0398", max_score: "0.2629", capacity_score: "95", demand_pressure: "1.200", status: "Overloaded", centroid_lat: "12.9650", centroid_lon: "77.5660" }
];

export const MOCK_RISK = [
  { police_station: "Chamarajpet", avg_risk: "0.0412", overload_risk: "0.154", predicted_status: "OVERLOADED", future_action: "Pre-emptive assessment of parking demand based on predictive analysis." },
  { police_station: "Adugodi", avg_risk: "0.0275", overload_risk: "0.068", predicted_status: "HEALTHY", future_action: "Pre-emptive assessment of parking demand based on predictive analysis." },
  { police_station: "Basavanagudi", avg_risk: "0.0310", overload_risk: "0.082", predicted_status: "HEALTHY", future_action: "Pre-emptive assessment of parking demand based on predictive analysis." },
  { police_station: "Banaswadi", avg_risk: "0.0384", overload_risk: "0.095", predicted_status: "HEALTHY", future_action: "Pre-emptive assessment of parking demand based on predictive analysis." },
  { police_station: "Ashok Nagar", avg_risk: "0.0245", overload_risk: "0.034", predicted_status: "HEALTHY", future_action: "Pre-emptive assessment of parking demand based on predictive analysis." }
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

export async function fetchCityBriefing() {
  try {
    const res = await fetch(`${BASE_URL}/api/city-briefing`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock city briefing data due to error:", err);
    return MOCK_BRIEFING;
  }
}

export async function fetchHotspotStories(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.station) params.set('station', filters.station);
    if (filters.search) params.set('search', filters.search);
    const url = `${BASE_URL}/api/hotspot-stories${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('API response not OK');
    const data = await res.json();
    return data.results || data;
  } catch (err) {
    console.warn("Using empty hotspot stories due to error:", err);
    return [];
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
