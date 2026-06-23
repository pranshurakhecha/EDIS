import os
import json
import pandas as pd
import numpy as np

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    raw_csv = os.path.join(base_dir, "data", "raw", "violations.csv")
    out_json = os.path.join(base_dir, "data", "processed", "temporal_metrics.json")
    
    print(f"Reading raw data from: {raw_csv}")
    if not os.path.exists(raw_csv):
        print(f"Error: {raw_csv} does not exist.")
        return
        
    df = pd.read_csv(raw_csv)
    print(f"Loaded {len(df)} rows. Parsing timestamps...")
    
    # Parse datetime
    df["created_datetime"] = pd.to_datetime(df["created_datetime"], errors="coerce")
    df = df.dropna(subset=["created_datetime"])
    
    # Extract temporal features
    df["hour"] = df["created_datetime"].dt.hour
    df["weekday"] = df["created_datetime"].dt.weekday  # 0=Monday, 6=Sunday
    df["month"] = df["created_datetime"].dt.month
    
    # Round coordinates to 3 decimals
    df["lat_round"] = df["latitude"].round(3)
    df["lon_round"] = df["longitude"].round(3)
    
    print("Computing global distributions...")
    hourly_dist = df.groupby("hour").size().to_dict()
    weekday_dist = df.groupby("weekday").size().to_dict()
    monthly_dist = df.groupby("month").size().to_dict()
    
    # Convert keys to strings
    hourly_dist = {str(k): int(v) for k, v in hourly_dist.items()}
    weekday_dist = {str(k): int(v) for k, v in weekday_dist.items()}
    monthly_dist = {str(k): int(v) for k, v in monthly_dist.items()}
    
    print("Computing coordinate-level temporal matrices...")
    # Define time windows
    def get_time_window(h):
        if 6 <= h < 11:
            return "Morning Peak"
        elif 11 <= h < 16:
            return "Midday"
        elif 16 <= h < 21:
            return "Evening Peak"
        else:
            return "Night"
            
    df["time_window"] = df["hour"].apply(get_time_window)
    
    # Group by rounded lat/lon and hour, and time window
    coord_hour = df.groupby(["lat_round", "lon_round", "hour"]).size().reset_index(name="count")
    coord_window = df.groupby(["lat_round", "lon_round", "time_window"]).size().reset_index(name="count")
    
    hotspot_temporal = {}
    
    # Process hourly
    for _, row in coord_hour.iterrows():
        lat, lon, hr, count = row["lat_round"], row["lon_round"], int(row["hour"]), int(row["count"])
        key = f"{lat:.3f},{lon:.3f}"
        if key not in hotspot_temporal:
            hotspot_temporal[key] = {
                "hourly_counts": [0] * 24,
                "time_windows": {
                    "Morning Peak": 0,
                    "Midday": 0,
                    "Evening Peak": 0,
                    "Night": 0
                }
            }
        hotspot_temporal[key]["hourly_counts"][hr] = count

    # Process time windows
    for _, row in coord_window.iterrows():
        lat, lon, tw, count = row["lat_round"], row["lon_round"], row["time_window"], int(row["count"])
        key = f"{lat:.3f},{lon:.3f}"
        if key in hotspot_temporal:
            hotspot_temporal[key]["time_windows"][tw] = count
            
    output_data = {
        "hourly": hourly_dist,
        "weekday": weekday_dist,
        "monthly": monthly_dist,
        "hotspot_temporal": hotspot_temporal
    }
    
    print(f"Writing output to {out_json}...")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(output_data, f, indent=2)
        
    print("Done aggregating temporal data.")

if __name__ == "__main__":
    main()
