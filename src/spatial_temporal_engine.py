import os
import json
import math
import pandas as pd
import numpy as np

class SpatialTemporalEngine:
    def __init__(self):
        # Resolve path to raw violations data
        self.base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.raw_csv = os.path.join(self.base_dir, "data", "raw", "violations.csv")
        self.report_json = os.path.join(self.base_dir, "data", "processed", "forecast_eligibility_report.json")
        self.index_cache_json = os.path.join(self.base_dir, "data", "processed", "hotspot_index_cache.json")
        
        self.hotspots = {} # Maps (lat_round, lon_round) -> dict of stats
        self.hotspot_coords = [] # List of tuples (lat_round, lon_round) for fast KD-tree or euclidean search
        
        self.load_and_process_data()
        self.run_forecast_eligibility_audit()

    def parse_violation_types(self, val):
        if pd.isna(val):
            return []
        val_str = str(val).strip()
        if not val_str:
            return []
        
        # Try JSON parsing
        if val_str.startswith("[") and val_str.endswith("]"):
            try:
                parsed = json.loads(val_str)
                if isinstance(parsed, list):
                    return [str(x).strip() for x in parsed if x]
            except Exception:
                pass
        
        # Fallback to splitting by comma or returning as single item
        if "," in val_str:
            return [x.strip().replace('"', '').replace('[', '').replace(']', '') for x in val_str.split(",") if x.strip()]
        return [val_str.replace('"', '').replace('[', '').replace(']', '')]

    def load_and_process_data(self):
        import time
        t_start = time.time()
        print("[Startup] Loading violations.csv...")
        if not os.path.exists(self.raw_csv):
            raise FileNotFoundError(f"Missing required raw data: {self.raw_csv}")
            
        df = pd.read_csv(self.raw_csv)
        print(f"[Startup] Completed in {time.time() - t_start:.2f} sec")
        
        t_index = time.time()
        
        # Clean coordinates and parse dates (needed for self.df and feature extraction)
        df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")
        df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")
        df = df.dropna(subset=["latitude", "longitude"])
        
        df["created_datetime"] = pd.to_datetime(df["created_datetime"], errors="coerce")
        df = df.dropna(subset=["created_datetime"])
        
        # Helper distributions
        df["hour"] = df["created_datetime"].dt.hour
        df["weekday"] = df["created_datetime"].dt.weekday # 0=Monday, 6=Sunday
        df["month"] = df["created_datetime"].dt.month # 1=Jan, 12=Dec
        df["date"] = df["created_datetime"].dt.date
        
        # Operational Window
        # Morning: 6 <= h < 11; Midday: 11 <= h < 16; Evening: 16 <= h < 21; Night: 21 <= h or h < 6
        def get_time_window(h):
            if 6 <= h < 11: return "Morning Peak"
            elif 11 <= h < 16: return "Midday"
            elif 16 <= h < 21: return "Evening Peak"
            else: return "Night Shift"
            
        df["time_window"] = df["hour"].apply(get_time_window)

        print("[Startup] Running DBSCAN spatial grouping on dataset...")
        from sklearn.cluster import DBSCAN
        
        # Run DBSCAN on unique coordinates
        unique_coords = df[['latitude', 'longitude']].drop_duplicates().copy()
        db = DBSCAN(eps=0.001, min_samples=3, metric='euclidean')
        unique_coords['cluster'] = db.fit_predict(unique_coords[['latitude', 'longitude']])
        
        # Assign unique cluster IDs to noise points (-1)
        noise_mask = unique_coords['cluster'] == -1
        num_noise = noise_mask.sum()
        unique_coords.loc[noise_mask, 'cluster'] = np.arange(100000, 100000 + num_noise)
        
        # Calculate centroids for each cluster
        cluster_centroids = unique_coords.groupby('cluster')[['latitude', 'longitude']].mean().reset_index()
        cluster_centroids = cluster_centroids.rename(columns={'latitude': 'centroid_lat', 'longitude': 'centroid_lon'})
        
        # Merge cluster and centroid information back to unique coordinates
        unique_coords = unique_coords.merge(cluster_centroids, on='cluster')
        
        # Merge cluster and centroid back to main df
        df = df.merge(unique_coords, on=['latitude', 'longitude'], how='left')
        
        df["lat_round"] = df["centroid_lat"].round(4)
        df["lon_round"] = df["centroid_lon"].round(4)
        
        # Check cache validity
        cache_valid = False
        if os.path.exists(self.index_cache_json):
            mtime_csv = os.path.getmtime(self.raw_csv)
            mtime_cache = os.path.getmtime(self.index_cache_json)
            if mtime_cache > mtime_csv:
                cache_valid = True
                
        if cache_valid:
            print("[Startup] Loading hotspot index from cache...")
            try:
                with open(self.index_cache_json, "r", encoding="utf-8") as f:
                    loaded_data = json.load(f)
                self.hotspots = {}
                for k_str, val in loaded_data.items():
                    lat_s, lon_s = k_str.split(",")
                    self.hotspots[(float(lat_s), float(lon_s))] = val
                self.hotspot_coords = list(self.hotspots.keys())
                self.df = df
                print(f"[Startup] Completed in {time.time() - t_index:.2f} sec")
                return
            except Exception as e:
                print(f"Error loading hotspot index cache, rebuilding: {e}")
        
        grouped = df.groupby(["lat_round", "lon_round"])
        total_groups = len(grouped)
        print(f"[SpatialTemporalEngine] Aggregating {total_groups} DBSCAN clusters...")
        
        for idx, (name, group) in enumerate(grouped):
            lat_r, lon_r = name
            
            # Historical activity
            violation_count = len(group)
            unique_dates = group["date"].unique()
            active_days = len(unique_dates)
            
            first_seen_dt = group["created_datetime"].min()
            last_seen_dt = group["created_datetime"].max()
            first_seen = first_seen_dt.strftime("%Y-%m-%d %H:%M:%S")
            last_seen = last_seen_dt.strftime("%Y-%m-%d %H:%M:%S")
            
            observation_span_days = (last_seen_dt.date() - first_seen_dt.date()).days + 1
            
            # Temporal Pattern Distributions
            hr_dist = [0] * 24
            for h, count in group["hour"].value_counts().items():
                hr_dist[int(h)] = int(count)
                
            wk_dist = [0] * 7
            for w, count in group["weekday"].value_counts().items():
                wk_dist[int(w)] = int(count)
                
            mo_dist = [0] * 12
            for m, count in group["month"].value_counts().items():
                mo_dist[int(m) - 1] = int(count)
                
            win_counts = group["time_window"].value_counts().to_dict()
            morning_peak_count = int(win_counts.get("Morning Peak", 0))
            midday_count = int(win_counts.get("Midday", 0))
            evening_peak_count = int(win_counts.get("Evening Peak", 0))
            night_count = int(win_counts.get("Night Shift", 0))
            
            # Vehicle type statistics
            all_veh = group["vehicle_type"].dropna().tolist()
            unique_veh_set = set(all_veh)
            veh_dist = group["vehicle_type"].value_counts().to_dict()
            top_vehicle_types = [{"vehicle_type": k, "count": int(v)} for k, v in sorted(veh_dist.items(), key=lambda x: x[1], reverse=True)[:5]]
            
            # Violation type statistics
            all_violations_flat = []
            for item in group["violation_type"].tolist():
                all_violations_flat.extend(self.parse_violation_types(item))
                
            unique_viol_set = set(all_violations_flat)
            viol_counts = {}
            for v_t in all_violations_flat:
                viol_counts[v_t] = viol_counts.get(v_t, 0) + 1
            top_violation_types = [{"violation_type": k, "count": int(v)} for k, v in sorted(viol_counts.items(), key=lambda x: x[1], reverse=True)[:5]]
            
            # Mapped police stations (most frequent one in group)
            police_station = group["police_station"].dropna().value_counts().index[0] if len(group["police_station"].dropna()) > 0 else "Unknown Station"
            
            # Diversity calculations
            vehicle_diversity = round(len(unique_veh_set) / violation_count, 3) if violation_count > 0 else 0.0
            violation_diversity = round(len(unique_viol_set) / violation_count, 3) if violation_count > 0 else 0.0
            
            # Get constituent raw coordinate locations and their violation counts
            raw_locs = group.groupby(["latitude", "longitude"]).size().reset_index(name="count")
            constituent_locations = []
            for _, row_loc in raw_locs.iterrows():
                constituent_locations.append({
                    "lat": float(row_loc["latitude"]),
                    "lon": float(row_loc["longitude"]),
                    "violation_count": int(row_loc["count"])
                })
                
            # Sample records
            # Get latest 10 records for auditability
            latest_rows = group.sort_values(by="created_datetime", ascending=False).head(10)
            sample_records = []
            for _, r in latest_rows.iterrows():
                parsed_viols = self.parse_violation_types(r.get("violation_type"))
                sample_records.append({
                    "id": str(r.get("id")),
                    "created_datetime": r["created_datetime"].strftime("%Y-%m-%d %H:%M:%S"),
                    "vehicle_number": str(r.get("vehicle_number", "N/A")),
                    "vehicle_type": str(r.get("vehicle_type", "N/A")),
                    "violation_type": parsed_viols,
                    "location": str(r.get("location", "N/A"))
                })
                
            self.hotspots[(lat_r, lon_r)] = {
                "hotspot_id": f"HS_{lat_r:.4f}_{lon_r:.4f}",
                "latitude": lat_r,
                "longitude": lon_r,
                "police_station": police_station,
                "violation_count": violation_count,
                "active_days": active_days,
                "observation_span_days": observation_span_days,
                "first_seen": first_seen,
                "last_seen": last_seen,
                "hourly_distribution": hr_dist,
                "weekday_distribution": wk_dist,
                "monthly_distribution": mo_dist,
                "operational_windows": {
                    "Morning Peak": morning_peak_count,
                    "Midday": midday_count,
                    "Evening Peak": evening_peak_count,
                    "Night Shift": night_count
                },
                "top_vehicle_types": top_vehicle_types,
                "top_violation_types": top_violation_types,
                "vehicle_diversity": vehicle_diversity,
                "violation_diversity": violation_diversity,
                "unique_vehicle_types": list(unique_veh_set),
                "unique_violation_types": list(unique_viol_set),
                "sample_records": sample_records,
                "constituent_locations": constituent_locations,
                "lineage": "Direct database query against raw violations.csv dataset observations."
            }
            if (idx + 1) % 2000 == 0 or (idx + 1) == total_groups:
                print(f"[SpatialTemporalEngine] Aggregated group {idx + 1} / {total_groups}")
            
        self.hotspot_coords = list(self.hotspots.keys())
        self.df = df
        
        # Save cache
        try:
            print("[SpatialTemporalEngine] Saving hotspot index cache...")
            cache_data = {f"{lat},{lon}": val for (lat, lon), val in self.hotspots.items()}
            os.makedirs(os.path.dirname(self.index_cache_json), exist_ok=True)
            with open(self.index_cache_json, "w", encoding="utf-8") as f:
                json.dump(cache_data, f, indent=2)
            print("[SpatialTemporalEngine] Hotspot index cache saved successfully.")
        except Exception as e:
            print(f"Error saving hotspot index cache: {e}")
            
        print(f"[Startup] Completed in {time.time() - t_index:.2f} sec")

    def run_forecast_eligibility_audit(self):
        import time
        t_audit = time.time()
        print("[Startup] Auditing forecast eligibility...")
        counts = [h["violation_count"] for h in self.hotspots.values()]
        spans = [h["observation_span_days"] for h in self.hotspots.values()]
        
        # Compute count thresholds
        count_thresholds = {
            ">=20": int(sum(1 for c in counts if c >= 20)),
            ">=50": int(sum(1 for c in counts if c >= 50)),
            ">=100": int(sum(1 for c in counts if c >= 100)),
            ">=200": int(sum(1 for c in counts if c >= 200))
        }
        
        # Compute span thresholds
        span_thresholds = {
            ">=7 days": int(sum(1 for s in spans if s >= 7)),
            ">=14 days": int(sum(1 for s in spans if s >= 14)),
            ">=30 days": int(sum(1 for s in spans if s >= 30)),
            ">=60 days": int(sum(1 for s in spans if s >= 60))
        }
        
        # Compute intersections
        combined_thresholds = {
            "count>=20 AND span>=7": int(sum(1 for h in self.hotspots.values() if h["violation_count"] >= 20 and h["observation_span_days"] >= 7)),
            "count>=50 AND span>=14": int(sum(1 for h in self.hotspots.values() if h["violation_count"] >= 50 and h["observation_span_days"] >= 14)),
            "count>=100 AND span>=30": int(sum(1 for h in self.hotspots.values() if h["violation_count"] >= 100 and h["observation_span_days"] >= 30)),
            "count>=200 AND span>=60": int(sum(1 for h in self.hotspots.values() if h["violation_count"] >= 200 and h["observation_span_days"] >= 60))
        }
        
        report = {
            "total_hotspots": len(self.hotspots),
            "count_thresholds": count_thresholds,
            "span_thresholds": span_thresholds,
            "combined_thresholds": combined_thresholds
        }
        
        os.makedirs(os.path.dirname(self.report_json), exist_ok=True)
        with open(self.report_json, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)
            
        print(f"[Startup] Completed in {time.time() - t_audit:.2f} sec")

    def find_nearest_hotspot_key(self, lat, lon):
        if not self.hotspot_coords:
            return None, 0.0
            
        best_dist = float('inf')
        best_key = None
        
        # Search nearest via simple Euclidean dist (since local Bangalore region is small)
        for k_lat, k_lon in self.hotspot_coords:
            dist = math.sqrt((k_lat - lat)**2 + (k_lon - lon)**2)
            if dist < best_dist:
                best_dist = dist
                best_key = (k_lat, k_lon)
                
        # 1 degree lat is ~111 km
        distance_km = round(best_dist * 111.0, 3)
        return best_key, distance_km

    def evaluate_forecast_eligibility(self, count, span, active_days=None):
        if active_days is None:
            active_days = max(1, int(count / 3))
        if span >= 30 or active_days >= 15:
            quality = "HIGH"
        elif span >= 14 or active_days >= 7:
            quality = "MEDIUM"
        else:
            quality = "LOW"

        if count >= 100 and span >= 30:
            tier = 1
            label = "ML Forecast"
            eligible = True
            reason = "Eligible for ML forecasting."
        elif count >= 50:
            tier = 2
            label = "Statistical Projection"
            eligible = True
            reason = "Eligible for Statistical Projection (50-99 observations)."
        else:
            tier = 3
            label = "Evidence Only"
            eligible = False
            reason = f"Insufficient historical observations ({count}/50) for forecasting."
            
        return eligible, reason, tier, label, quality

    def get_hotspot_intelligence(self, lat, lon, hour=None):
        key, distance_km = self.find_nearest_hotspot_key(lat, lon)
        if not key:
            return None
            
        info = self.hotspots[key]
        
        violation_count = info["violation_count"]
        eligible, reason, tier, label, quality = self.evaluate_forecast_eligibility(info["violation_count"], info["observation_span_days"], info["active_days"])
        
        if hour is not None:
            def get_time_window(h):
                if 6 <= h < 11: return "Morning Peak"
                elif 11 <= h < 16: return "Midday"
                elif 16 <= h < 21: return "Evening Peak"
                else: return "Night Shift"
            win = get_time_window(hour)
            violation_count = info["operational_windows"].get(win, 0)
            if violation_count == 0:
                eligible = False
                reason = f"No historical observations recorded in {win} window."
        
        return {
            "hotspot_id": info["hotspot_id"],
            "nearest_hotspot": {
                "latitude": info["latitude"],
                "longitude": info["longitude"],
                "distance_km": distance_km
            },
            "police_station": info["police_station"],
            
            "violation_count": violation_count,
            "active_days": info["active_days"],
            "observation_span_days": info["observation_span_days"],
            
            "first_seen": info["first_seen"],
            "last_seen": info["last_seen"],
            
            "hourly_distribution": info["hourly_distribution"],
            "weekday_distribution": info["weekday_distribution"],
            "monthly_distribution": info["monthly_distribution"],
            
            "operational_windows": info["operational_windows"],
            
            "top_vehicle_types": info["top_vehicle_types"],
            "top_violation_types": info["top_violation_types"],
            
            "vehicle_diversity": info["vehicle_diversity"],
            "violation_diversity": info["violation_diversity"],
            
            "sample_records": info["sample_records"],
            
            "forecast_readiness": {
                "eligible": eligible,
                "reason": reason,
                "tier": tier,
                "label": label,
                "evidence_quality": quality,
                "violation_count": violation_count,
                "observation_span_days": info["observation_span_days"]
            },
            
            "lineage": info["lineage"]
        }

if __name__ == "__main__":
    engine = SpatialTemporalEngine()
    # Test near Shivajinagar
    res = engine.get_hotspot_intelligence(12.981, 77.610)
    print("Shivajinagar Hotspot Details:")
    print(json.dumps(res, indent=2))
