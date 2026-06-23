import os
import pickle
import json
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

class ForecastEngine:
    def __init__(self, spatial_temporal_engine=None):
        self.base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.model_path = os.path.join(self.base_dir, "models", "high_activity_forecast.pkl")
        self.model_payload = None
        self.spatial_temporal_engine = spatial_temporal_engine
        
        # Load the model
        if os.path.exists(self.model_path):
            try:
                with open(self.model_path, "rb") as f:
                    self.model_payload = pickle.load(f)
                print("[ForecastEngine] Model loaded successfully.")
            except Exception as e:
                print(f"[ForecastEngine] Error loading model: {e}")
        else:
            print(f"[ForecastEngine] Model file not found at {self.model_path}.")

        # Profile timing variables
        self.prof_intel = 0.0
        self.prof_filter = 0.0
        self.prof_timeline = 0.0
        self.prof_features = 0.0
        self.prof_model = 0.0
        self.prof_calls = 0

    def evaluate_eligibility(self, count, span):
        eligible = count >= 100 and span >= 30
        reason = "Eligible" if eligible else "Insufficient historical observations" if count < 100 else "Insufficient temporal coverage"
        return eligible, reason

    def run_inference(self, lat, lon, current_hour=None):
        import time
        self.prof_calls += 1
        
        if not self.spatial_temporal_engine:
            return {"eligible": False, "reason": "SpatialTemporalEngine backend not available."}
            
        # Get historical intelligence
        t_intel = time.time()
        intel = self.spatial_temporal_engine.get_hotspot_intelligence(lat, lon)
        self.prof_intel += time.time() - t_intel
        if not intel:
            return {"eligible": False, "reason": "No nearby hotspot found."}
            
        # 1. Determine forecast eligibility
        eligible = intel["forecast_readiness"]["eligible"]
        reason = intel["forecast_readiness"]["reason"]
        
        if not eligible:
            return {
                "eligible": False,
                "reason": reason,
                "violation_count": intel["violation_count"],
                "observation_span_days": intel["observation_span_days"]
            }
            
        if not self.model_payload:
            return {
                "eligible": True,
                "reason": "Model loaded, but binary model file missing.",
                "probability": 0.0,
                "prediction": "Pending Model Integration",
                "target_window": "Next Window",
                "confidence": "Low"
            }
            
        # 2. Generate features for hotspot based on latest data
        # We need the chronological window counts for this hotspot.
        lat_r = intel["nearest_hotspot"]["latitude"]
        lon_r = intel["nearest_hotspot"]["longitude"]
        
        key = (lat_r, lon_r)
        
        t_filter = time.time()
        if self.spatial_temporal_engine and hasattr(self.spatial_temporal_engine, 'df'):
            df = self.spatial_temporal_engine.df
            hs_df = df[(df["lat_round"] == lat_r) & (df["lon_round"] == lon_r)].copy()
        else:
            raw_csv = os.path.join(self.base_dir, "data", "raw", "violations.csv")
            df = pd.read_csv(raw_csv)
            df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")
            df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")
            df = df.dropna(subset=["latitude", "longitude"])
            df["lat_round"] = df["latitude"].round(3)
            df["lon_round"] = df["longitude"].round(3)
            # Filter for this hotspot
            hs_df = df[(df["lat_round"] == lat_r) & (df["lon_round"] == lon_r)].copy()
            hs_df["created_datetime"] = pd.to_datetime(hs_df["created_datetime"], errors="coerce")
            hs_df = hs_df.dropna(subset=["created_datetime"])
            hs_df["date"] = hs_df["created_datetime"].dt.date
            hs_df["hour"] = hs_df["created_datetime"].dt.hour
        self.prof_filter += time.time() - t_filter
        
        t_timeline = time.time()
        def get_w_id(h):
            if 6 <= h < 11: return 0
            elif 11 <= h < 16: return 1
            elif 16 <= h < 21: return 2
            else: return 3
        hs_df["window_id"] = hs_df["hour"].apply(get_w_id)
        
        # Reconstruct timeline from min to max date
        min_d = hs_df["date"].min()
        max_d = hs_df["date"].max()
        all_ds = pd.date_range(start=min_d, end=max_d).date
        
        timeline = []
        for d in all_ds:
            for w in [0, 1, 2, 3]:
                timeline.append((d, w))
                
        t_df = pd.DataFrame(timeline, columns=["date", "window_id"])
        
        agg = hs_df.groupby(["date", "window_id"]).size().reset_index(name="violations")
        t_df = t_df.merge(agg, on=["date", "window_id"], how="left").fillna(0)
        t_df = t_df.sort_values(by=["date", "window_id"]).reset_index(drop=True)
        self.prof_timeline += time.time() - t_timeline
        
        t_features = time.time()
        # Extract features for the selected prediction point
        violations_seq = t_df["violations"].tolist()
        
        # Determine current window ID based on hour parameter
        if current_hour is not None:
            current_w_id = get_w_id(current_hour)
            matching_indices = t_df[t_df["window_id"] == current_w_id].index.tolist()
            if len(matching_indices) > 0:
                idx = matching_indices[-1]
            else:
                idx = len(t_df) - 1
        else:
            idx = len(t_df) - 1

        # We need at least 28 lags before idx to make prediction
        if idx < 28 or len(violations_seq) < 28:
            self.prof_features += time.time() - t_features
            return {
                "eligible": True,
                "reason": "Insufficient lags observed in timeline.",
                "probability": 0.0,
                "prediction": "Awaiting lag data",
                "target_window": "Next Window",
                "confidence": "Low"
            }
            
        lag_1 = violations_seq[idx]
        lag_2 = violations_seq[idx - 1]
        lag_3 = violations_seq[idx - 2]
        lag_1_d = violations_seq[idx - 4]
        lag_2_d = violations_seq[idx - 8]
        lag_1_w = violations_seq[idx - 28]
        
        roll_3 = np.mean(violations_seq[idx - 2:idx + 1])
        roll_1_d = np.mean(violations_seq[idx - 3:idx + 1])
        roll_1_w = np.mean(violations_seq[idx - 27:idx + 1])
        
        # Target window attributes (next window after the current window)
        latest_date = t_df["date"].iloc[idx]
        latest_w_id = int(t_df["window_id"].iloc[idx])
        
        target_w_id = (latest_w_id + 1) % 4
        if target_w_id == 0:
            target_date = latest_date + timedelta(days=1)
        else:
            target_date = latest_date
            
        target_dt = pd.to_datetime(target_date)
        day_of_week = target_dt.weekday()
        month = target_dt.month
        is_weekend = 1 if day_of_week >= 5 else 0
        
        # Category codes mapping
        hotspot_id = intel["hotspot_id"]
        police_station = intel["police_station"]
        
        hotspot_code = 0
        station_code = 0
        if hotspot_id in self.model_payload["hotspot_categories"]:
            hotspot_code = self.model_payload["hotspot_categories"].index(hotspot_id)
        if police_station in self.model_payload["station_categories"]:
            station_code = self.model_payload["station_categories"].index(police_station)
            
        # Construct feature vector
        features_dict = {
            "window_id": target_w_id,
            "day_of_week": day_of_week,
            "month": month,
            "is_weekend": is_weekend,
            "lag_1_window": lag_1,
            "lag_2_window": lag_2,
            "lag_3_window": lag_3,
            "lag_1_day": lag_1_d,
            "lag_2_day": lag_2_d,
            "lag_1_week": lag_1_w,
            "rolling_avg_3_windows": roll_3,
            "rolling_avg_1_day": roll_1_d,
            "rolling_avg_1_week": roll_1_w,
            "hotspot_code": hotspot_code,
            "station_code": station_code
        }
        self.prof_features += time.time() - t_features
        
        # Run inference
        t_model = time.time()
        model = self.model_payload["model"]
        features_cols = self.model_payload["features"]
        
        X = pd.DataFrame([features_dict])[features_cols]
        prob = float(model.predict_proba(X)[0, 1])
        
        threshold = self.model_payload["threshold"]
        prediction = "High Activity Likely" if prob >= 0.5 else "Routine Activity Likely"
        
        # Map window ID to name
        window_names = ["Morning Window", "Midday Window", "Evening Window", "Night Window"]
        target_window_name = f"Next {window_names[target_w_id]}"
        
        # Confidence logic
        confidence = "High" if prob >= 0.8 or prob <= 0.2 else "Moderate" if prob >= 0.6 or prob <= 0.4 else "Low"
        
        # Compute historical context
        hist_avg = round(float(np.mean(violations_seq)), 2)
        self.prof_model += time.time() - t_model
        
        if self.prof_calls % 100 == 0:
            print(f"[ForecastEngine Profile @ {self.prof_calls} calls] "
                  f"intel={self.prof_intel:.3f}s, filter={self.prof_filter:.3f}s, "
                  f"timeline={self.prof_timeline:.3f}s, features={self.prof_features:.3f}s, "
                  f"model={self.prof_model:.3f}s")
            
        return {
            "eligible": True,
            "probability": round(prob, 4),
            "prediction": prediction,
            "target_window": target_window_name,
            "confidence": confidence,
            "threshold": threshold,
            "historical_average": hist_avg,
            "features": {
                "lags": {
                    "lag_1_window": int(lag_1),
                    "lag_2_window": int(lag_2),
                    "lag_3_window": int(lag_3),
                    "lag_1_day": int(lag_1_d),
                    "lag_2_day": int(lag_2_d),
                    "lag_1_week": int(lag_1_w)
                },
                "rolling": {
                    "rolling_avg_3_windows": round(float(roll_3), 2),
                    "rolling_avg_1_day": round(float(roll_1_d), 2),
                    "rolling_avg_1_week": round(float(roll_1_w), 2)
                },
                "temporal": {
                    "window_id": int(target_w_id),
                    "day_of_week": int(day_of_week),
                    "month": int(month),
                    "is_weekend": int(is_weekend)
                }
            }
        }

if __name__ == "__main__":
    from spatial_temporal_engine import SpatialTemporalEngine
    ste = SpatialTemporalEngine()
    engine = ForecastEngine(spatial_temporal_engine=ste)
    # Test near Shivajinagar
    res = engine.run_inference(12.981, 77.610)
    print("Inference Result:")
    print(json.dumps(res, indent=2))
