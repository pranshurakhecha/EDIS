import os
import sys
import json

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(os.path.join(BASE_DIR, "src"))

from spatial_temporal_engine import SpatialTemporalEngine
from forecast_engine import ForecastEngine

def get_time_window_name(h):
    if 6 <= h < 11: return "Morning Peak"
    elif 11 <= h < 16: return "Midday"
    elif 16 <= h < 21: return "Evening Peak"
    else: return "Night Shift"

def main():
    print("Initializing engines...")
    ste = SpatialTemporalEngine()
    fe = ForecastEngine(spatial_temporal_engine=ste)
    
    # We will query for hour = 12 (which is the default in App.jsx) and 13 (which is Midday option)
    for hour in [12, 13, 8, 18, 23]:
        print(f"\n--- QUERYING FOR HOUR: {hour} ({get_time_window_name(hour)}) ---")
        active_hs = []
        for h in ste.hotspots.values():
            el, el_reason, tier, label, quality = ste.evaluate_forecast_eligibility(h["violation_count"], h["observation_span_days"], h["active_days"])
            h_copy = dict(h)
            h_copy["eligible"] = el
            h_copy["reason"] = el_reason
            h_copy["tier"] = tier
            h_copy["label"] = label
            h_copy["evidence_quality"] = quality
            
            win = get_time_window_name(hour)
            h_copy["violation_count"] = h["operational_windows"].get(win, 0)
            if h_copy["violation_count"] > 0:
                active_hs.append(h_copy)
                
        print(f"Total active hotspots: {len(active_hs)}")
        
        top_eligible = [h for h in active_hs if h["eligible"]][:30]
        temp_emerging = []
        for h in top_eligible:
            inf = fe.run_inference(h["latitude"], h["longitude"], current_hour=hour)
            if inf.get("eligible"):
                if inf.get("forecast_type") == "ML Forecast":
                    prob_val = inf.get("probability", 0.0)
                    score = prob_val * h["violation_count"]
                else:
                    window_avg = inf.get("historical_average", 0.0)
                    score = (window_avg / 10.0) * h["violation_count"]
                
                temp_emerging.append({
                    "hotspot_id": h["hotspot_id"],
                    "police_station": h["police_station"],
                    "lat_round": h["latitude"],
                    "lon_round": h["longitude"],
                    "historical_activity": h["violation_count"],
                    "probability": inf.get("probability", 0.0) if inf.get("forecast_type") == "ML Forecast" else 0.0,
                    "prediction": inf["prediction"],
                    "target_window": inf["target_window"],
                    "confidence": inf["confidence"],
                    "forecast_type": inf.get("forecast_type"),
                    "priority_score": round(score, 2),
                    "tier": h["tier"],
                    "evidence_quality": h["evidence_quality"]
                })
        temp_emerging.sort(key=lambda x: x["priority_score"], reverse=True)
        top_emerging = temp_emerging[:10]
        
        for idx, item in enumerate(top_emerging):
            print(f"{idx+1}. Station: {item['police_station']} ({item['lat_round']}, {item['lon_round']}) | "
                  f"Score: {item['priority_score']} | Prob: {item['probability']:.4f} | "
                  f"Violations: {item['historical_activity']} | Tier: {item['tier']} | "
                  f"Quality: {item['evidence_quality']} | Forecast: {item['forecast_type']}")

if __name__ == "__main__":
    main()
