import os
import json
import pandas as pd
import numpy as np

class ForecastingPipeline:
    def __init__(self, target_threshold=5):
        self.base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.raw_csv = os.path.join(self.base_dir, "data", "raw", "violations.csv")
        self.target_threshold = target_threshold

    def build_dataset(self):
        print(f"[ForecastingPipeline] Loading raw data: {self.raw_csv}")
        df = pd.read_csv(self.raw_csv)
        
        df["latitude"] = pd.to_numeric(df["latitude"], errors="coerce")
        df["longitude"] = pd.to_numeric(df["longitude"], errors="coerce")
        df = df.dropna(subset=["latitude", "longitude"])
        
        df["created_datetime"] = pd.to_datetime(df["created_datetime"], errors="coerce")
        df = df.dropna(subset=["created_datetime"])
        
        df["date"] = df["created_datetime"].dt.date
        
        print("[ForecastingPipeline] Running DBSCAN clustering...")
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

        # Identify eligible hotspots
        grouped = df.groupby(["lat_round", "lon_round"])
        eligible_keys = []
        for name, group in grouped:
            span = (group["created_datetime"].max().date() - group["created_datetime"].min().date()).days + 1
            if len(group) >= 100 and span >= 30:
                eligible_keys.append(name)
                
        print(f"[ForecastingPipeline] Eligible hotspots: {len(eligible_keys)}")
        keys_df = pd.DataFrame(eligible_keys, columns=["lat_round", "lon_round"])
        df_el = df.merge(keys_df, on=["lat_round", "lon_round"], how="inner")
        
        df_el["hour"] = df_el["created_datetime"].dt.hour
        
        def get_window_id(h):
            if 6 <= h < 11: return 0
            elif 11 <= h < 16: return 1
            elif 16 <= h < 21: return 2
            else: return 3
            
        df_el["window_id"] = df_el["hour"].apply(get_window_id)
        
        # Build chronological timeline
        min_date = df_el["date"].min()
        max_date = df_el["date"].max()
        all_dates = pd.date_range(start=min_date, end=max_date).date
        
        index_tuples = []
        for k in eligible_keys:
            for d in all_dates:
                for w in [0, 1, 2, 3]:
                    index_tuples.append((k[0], k[1], d, w))
                    
        multi_idx = pd.MultiIndex.from_tuples(index_tuples, names=["lat_round", "lon_round", "date", "window_id"])
        
        counts = df_el.groupby(["lat_round", "lon_round", "date", "window_id"]).size().reindex(multi_idx, fill_value=0).reset_index(name="violations")
        
        # Merge basic stations
        station_map = df_el.groupby(["lat_round", "lon_round"])["police_station"].first().to_dict()
        counts["police_station"] = counts.apply(lambda r: station_map.get((r["lat_round"], r["lon_round"]), "Unknown"), axis=1)
        counts["hotspot_id"] = counts.apply(lambda r: f"HS_{r['lat_round']:.4f}_{r['lon_round']:.4f}", axis=1)
        
        # Temporal features
        counts["date_parsed"] = pd.to_datetime(counts["date"])
        counts["day_of_week"] = counts["date_parsed"].dt.weekday
        counts["month"] = counts["date_parsed"].dt.month
        counts["is_weekend"] = counts["day_of_week"].apply(lambda d: 1 if d >= 5 else 0)
        
        # Sort chronologically
        counts = counts.sort_values(by=["lat_round", "lon_round", "date_parsed", "window_id"]).reset_index(drop=True)
        
        # Target
        counts["next_violations"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(-1)
        counts = counts.dropna(subset=["next_violations"])
        counts["next_violations"] = counts["next_violations"].astype(int)
        counts["target"] = (counts["next_violations"] >= self.target_threshold).astype(int)
        
        # Lag features
        counts["lag_1_window"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1)
        counts["lag_2_window"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(2)
        counts["lag_3_window"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(3)
        counts["lag_1_day"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(4)
        counts["lag_2_day"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(8)
        counts["lag_1_week"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(28)
        
        # Rolling features
        counts["rolling_avg_3_windows"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1).rolling(3).mean()
        counts["rolling_avg_1_day"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1).rolling(4).mean()
        counts["rolling_avg_1_week"] = counts.groupby(["lat_round", "lon_round"])["violations"].shift(1).rolling(28).mean()
        
        # Drop rows with NaN
        counts = counts.dropna(subset=["lag_1_week", "rolling_avg_1_week"])
        
        # Map categories
        counts["hotspot_code"] = counts["hotspot_id"].astype("category").cat.codes
        counts["station_code"] = counts["police_station"].astype("category").cat.codes
        
        return counts

if __name__ == "__main__":
    pipeline = ForecastingPipeline()
    dataset = pipeline.build_dataset()
    print("Dataset construction complete. Rows:", len(dataset))
