import os
import json
import pandas as pd

class OperationalRiskEngine:
    def __init__(self):
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.stories_path = os.path.join(base_dir, "data", "processed", "hotspot_stories.csv")
        self.temporal_path = os.path.join(base_dir, "data", "processed", "temporal_metrics.json")
        
        self.hotspots_df = None
        if os.path.exists(self.stories_path):
            try:
                self.hotspots_df = pd.read_csv(self.stories_path)
            except Exception as e:
                print(f"Error loading stories: {e}")
                
        self.temporal_data = {}
        if os.path.exists(self.temporal_path):
            try:
                with open(self.temporal_path, "r", encoding="utf-8") as f:
                    self.temporal_data = json.load(f)
            except Exception as e:
                print(f"Error loading temporal metrics: {e}")

    def recalculate_sector(self, row, hour, weather, is_deployed=False):
        station = row.get("police_station", "No Station")
        lat = float(row.get("lat_round", 12.97))
        lon = float(row.get("lon_round", 77.59))
        
        # 1. Determine time window
        if 6 <= hour < 11:
            time_window = "Morning Peak"
        elif 11 <= hour < 16:
            time_window = "Midday"
        elif 16 <= hour < 21:
            time_window = "Evening Peak"
        else:
            time_window = "Night"
            
        # 2. Get actual historical temporal count for this hotspot
        key = f"{lat:.3f},{lon:.3f}"
        historical_counts = self.temporal_data.get("hotspot_temporal", {}).get(key, {})
        window_count = historical_counts.get("time_windows", {}).get(time_window, 0)
        
        # Fallback to general count if not found
        if window_count == 0:
            window_count = int(float(row.get("violation_count", 15)) / 4)
            
        # 3. Calculate dynamic intelligence score components (from notebook weights)
        # Violation Frequency weight = 0.35
        # Impact weight = 0.25
        # Vehicle Diversity weight = 0.10
        # Violation Diversity weight = 0.15
        # Station Load weight = 0.15
        
        # Normalize variables
        freq_norm = min(window_count / 100.0, 1.0)
        
        raw_impact = float(row.get("impact_score", 30.0))
        impact_norm = min(raw_impact / 100.0, 1.0)
        
        veh_div = float(row.get("vehicle_diversity", 0.5))
        vehicle_div_norm = min(veh_div, 1.0)
        
        viol_div = float(row.get("violation_diversity", 0.5))
        violation_div_norm = min(viol_div, 1.0)
        
        station_load = float(row.get("station_load", 0.5))
        station_load_norm = min(station_load, 1.0)
        
        # Compute final intelligence score
        intelligence_score = (
            0.35 * freq_norm
            + 0.25 * impact_norm
            + 0.10 * vehicle_div_norm
            + 0.15 * violation_div_norm
            + 0.15 * station_load_norm
        )
        
        # Apply deployment effect (if deployed, historical violations are suppressed or under enforcement control)
        if is_deployed:
            intelligence_score *= 0.4
            window_count = int(window_count * 0.4)
            
        final_score = round(intelligence_score, 4)
        
        # Breakdown calculations
        freq_contrib = 0.35 * freq_norm
        imp_contrib = 0.25 * impact_norm
        veh_contrib = 0.10 * vehicle_div_norm
        viol_contrib = 0.15 * violation_div_norm
        load_contrib = 0.15 * station_load_norm
        
        total_contrib = freq_contrib + imp_contrib + veh_contrib + viol_contrib + load_contrib
        if total_contrib > 0:
            # Express contributions as percentages of the final score for auditability
            freq_pct = int(round((freq_contrib / total_contrib) * 100))
            imp_pct = int(round((imp_contrib / total_contrib) * 100))
            veh_pct = int(round((veh_contrib / total_contrib) * 100))
            viol_pct = int(round((viol_contrib / total_contrib) * 100))
            load_pct = int(round((load_contrib / total_contrib) * 100))
        else:
            freq_pct = imp_pct = veh_pct = viol_pct = load_pct = 0
            
        # Explanations
        factors = []
        if freq_norm > 0.6: factors.append("high violation frequency")
        if impact_norm > 0.6: factors.append("elevated congestion impact")
        if vehicle_div_norm > 0.6: factors.append("high vehicle diversity")
        if station_load_norm > 0.6: factors.append("elevated station workload")
        
        if factors:
            why_flagged = f"Flagged due to {', '.join(factors)}."
        else:
            why_flagged = "Routine parking pressure levels."

        return {
            "police_station": station,
            "lat_round": lat,
            "lon_round": lon,
            "violation_count": window_count,
            "score": int(round(final_score * 100)),
            "intelligence_score": final_score,
            "time_window": time_window,
            "why_it_matters": why_flagged,
            "breakdown": {
                "violationFrequency": freq_pct,
                "impactContribution": imp_pct,
                "vehicleDiversity": veh_pct,
                "violationDiversity": viol_pct,
                "stationLoad": load_pct,
                "finalScore": final_score
            },
            "vehicle_diversity": veh_div,
            "violation_diversity": viol_div,
            "station_load": station_load,
            "impact_score": raw_impact
        }

    def reassess_all(self, hour=12, weather="Sunny", deployed_coords=None):
        if deployed_coords is None:
            deployed_coords = set()

        if self.hotspots_df is None or len(self.hotspots_df) == 0:
            return []

        results = []
        for idx, row in self.hotspots_df.iterrows():
            lat = float(row.get("lat_round", 12.97))
            lon = float(row.get("lon_round", 77.59))
            
            # Check if deployed
            is_deployed = False
            for dep_lat, dep_lon in deployed_coords:
                if abs(dep_lat - lat) < 0.002 and abs(dep_lon - lon) < 0.002:
                    is_deployed = True
                    break

            res = self.recalculate_sector(row, hour, weather, is_deployed)
            results.append(res)

        # Sort descending by intelligence_score
        results.sort(key=lambda x: (x["intelligence_score"], x["violation_count"]), reverse=True)
        return results
