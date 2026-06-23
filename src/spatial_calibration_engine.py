import os
import math
import pandas as pd

class SpatialCalibrationEngine:
    def __init__(self):
        # Resolve data path relative to this script
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.stories_path = os.path.join(base_dir, "data", "processed", "hotspot_stories.csv")
        
        if os.path.exists(self.stories_path):
            self.hotspots_df = pd.read_csv(self.stories_path)
        else:
            self.hotspots_df = None
            print(f"Warning: {self.stories_path} not found.")

    def encode_geohash(self, latitude, longitude, precision=6):
        lat_interval = (-90.0, 90.0)
        lon_interval = (-180.0, 180.0)
        base32 = "0123456789bcdefghjkmnpqrstuvwxyz"
        geohash = []
        bits = [16, 8, 4, 2, 1]
        bit = 0
        ch = 0
        while len(geohash) < precision:
            if bit % 2 == 0:
                mid = (lon_interval[0] + lon_interval[1]) / 2
                if longitude > mid:
                    ch |= bits[bit % 5]
                    lon_interval = (mid, lon_interval[1])
                else:
                    lon_interval = (lon_interval[0], mid)
            else:
                mid = (lat_interval[0] + lat_interval[1]) / 2
                if latitude > mid:
                    ch |= bits[bit % 5]
                    lat_interval = (mid, lat_interval[1])
                else:
                    lat_interval = (lat_interval[0], mid)
            bit += 1
            if bit % 5 == 0:
                geohash.append(base32[ch])
                ch = 0
        return "".join(geohash)

    def find_nearest_hotspot(self, lat, lon):
        if self.hotspots_df is None or len(self.hotspots_df) == 0:
            return {
                "police_station": "Ashok Nagar",
                "lat_round": lat,
                "lon_round": lon,
                "violation_count": 25,
                "impact_score": 30.0,
                "vehicle_diversity": 0.5,
                "violation_diversity": 0.5,
                "station_load": 0.5,
                "why_it_matters": "Default calibration node",
                "situation": "Normal conditions",
                "distance_km": 0.0
            }

        # Calculate Euclidean distance (sufficient for local scale search)
        distances = []
        for _, row in self.hotspots_df.iterrows():
            dist = math.sqrt((row["lat_round"] - lat) ** 2 + (row["lon_round"] - lon) ** 2)
            distances.append((dist, row))

        # Sort by distance
        distances.sort(key=lambda x: x[0])
        best_dist, best_row = distances[0]
        
        # Convert degrees to km approximately (1 degree ~ 111 km)
        distance_km = round(best_dist * 111.0, 2)

        return {
            "police_station": best_row.get("police_station", "Ashok Nagar"),
            "lat_round": float(best_row.get("lat_round", lat)),
            "lon_round": float(best_row.get("lon_round", lon)),
            "violation_count": int(best_row.get("violation_count", 25)),
            "impact_score": float(best_row.get("impact_score", 30.0)),
            "vehicle_diversity": float(best_row.get("vehicle_diversity", 0.5)),
            "violation_diversity": float(best_row.get("violation_diversity", 0.5)),
            "station_load": float(best_row.get("station_load", 0.5)),
            "why_it_matters": best_row.get("why_it_matters", ""),
            "situation": best_row.get("situation", ""),
            "distance_km": distance_km
        }

    def calibrate_inputs(self, lat, lon):
        # 1. Standard Geohash representation for model feature alignment
        geohash_6 = self.encode_geohash(lat, lon, precision=6)
        geohash_5 = geohash_6[:5]
        geohash_4 = geohash_6[:4]
        geohash_3 = geohash_6[:3]

        # 2. Nearest historical node information
        nearest = self.find_nearest_hotspot(lat, lon)

        return {
            "geohash": geohash_6,
            "geohash_6": geohash_6,
            "geohash_5": geohash_5,
            "geohash_4": geohash_4,
            "geohash_3": geohash_3,
            **nearest
        }

if __name__ == "__main__":
    engine = SpatialCalibrationEngine()
    # Test coordinates near Ashok Nagar, Bangalore
    result = engine.calibrate_inputs(12.9716, 77.5946)
    print("Calibration test result:")
    for k, v in result.items():
        print(f"  {k}: {v}")
