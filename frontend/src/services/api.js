// API client for EDIS backend
const BASE_URL = 'http://127.0.0.1:8000';

export const MOCK_BRIEFING = {
  city_summary: {
    total_hotspots: 7814,
    forecast_eligible_count: 594,
    average_violations: 38.19
  },
  current_situation: "EDIS spatial analysis index contains 7,814 recorded parking hotspots. Out of these, 594 hotspots are audited as ready for future predictive forecasting model integration.",
  top_attention_areas: []
};

export const MOCK_HOTSPOTS = [
  { lat_round: 12.981, lon_round: 77.61, police_station: "Shivajinagar", violation_count: 4411, active_days: 149, observation_span_days: 151, vehicle_diversity: 0.003, violation_diversity: 0.003, eligible: true, reason: "Eligible for forecasting." }
];

export async function fetchBriefing(params = {}) {
  try {
    const query = params.hour !== undefined ? `?hour=${params.hour}` : '';
    const url = `${BASE_URL}/api/briefing${query}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock briefing data due to error:", err);
    return MOCK_BRIEFING;
  }
}

export async function fetchHotspots(params = {}) {
  try {
    const query = params.hour !== undefined ? `?hour=${params.hour}` : '';
    const url = `${BASE_URL}/api/hotspots${query}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Using mock hotspots data due to error:", err);
    return MOCK_HOTSPOTS;
  }
}

export async function fetchCityBriefing(params = {}) {
  return fetchBriefing(params);
}

export async function fetchForecastEligibility() {
  try {
    const res = await fetch(`${BASE_URL}/api/forecast-eligibility`);
    if (!res.ok) throw new Error('API response not OK');
    return await res.json();
  } catch (err) {
    console.warn("Error fetching forecast eligibility:", err);
    return null;
  }
}

export async function predictDemand(params) {
  try {
    const res = await fetch(`${BASE_URL}/api/location-analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    });
    if (!res.ok) {
      throw new Error('Location analysis failed');
    }
    return await res.json();
  } catch (err) {
    console.warn("predictDemand failed, using offline fallback:", err);
    return {
      hotspot_id: `HS_${params.latitude.toFixed(3)}_${params.longitude.toFixed(3)}`,
      nearest_hotspot: {
        latitude: params.latitude,
        longitude: params.longitude,
        distance_km: 0.0
      },
      police_station: "Calibration Area (Offline)",
      violation_count: 0,
      active_days: 0,
      observation_span_days: 0,
      first_seen: "N/A",
      last_seen: "N/A",
      hourly_distribution: Array(24).fill(0),
      weekday_distribution: Array(7).fill(0),
      monthly_distribution: Array(12).fill(0),
      operational_windows: {
        "Morning Peak": 0,
        "Midday": 0,
        "Evening Peak": 0,
        "Night Shift": 0
      },
      top_vehicle_types: [],
      top_violation_types: [],
      vehicle_diversity: 0.0,
      violation_diversity: 0.0,
      sample_records: [],
      forecast_readiness: {
        eligible: false,
        reason: "Offline fallback mode active.",
        violation_count: 0,
        observation_span_days: 0
      },
      lineage: "System offline fallback data structure."
    };
  }
}

export async function fetchForecast(params) {
  try {
    const res = await fetch(`${BASE_URL}/api/forecast`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    });
    if (!res.ok) {
      throw new Error('Forecast failed');
    }
    return await res.json();
  } catch (err) {
    console.warn("fetchForecast failed, using offline fallback:", err);
    return {
      eligible: false,
      reason: "Offline fallback mode active.",
      latitude: params.latitude,
      longitude: params.longitude,
      prediction: "Routine Activity Likely",
      probability: 0.0,
      confidence: "LOW",
      target_window: "N/A",
      features: {},
      operational_brief: {
        priority: "LOW",
        priorityColor: "var(--color-healthy)",
        priorityExplanation: "• Offline fallback active.",
        expectedRange: "0",
        primaryViolation: "Wrong Parking",
        peakWindow: "N/A",
        forecastWindow: "N/A",
        confidence: "LOW",
        reason: "Offline fallback mode."
      }
    };
  }
}

// Keep empty legacy methods to prevent import errors in unused modules during refactor
export async function fetchStations() { return []; }
export async function fetchAllocations() { return []; }
export async function fetchRisk() { return []; }
export async function deploySector() { return { status: "success" }; }
export async function clearDeployments() { return { status: "success" }; }
export async function analyzeIncident() { return {}; }
