from pathlib import Path

import joblib
import pandas as pd
from catboost import CatBoostRegressor


class TrafficDemandEngine:

    FEATURE_ORDER = [
        "geohash",
        "day",
        "RoadType",
        "NumberofLanes",
        "LargeVehicles",
        "Landmarks",
        "Temperature",
        "Weather",
        "hour",
        "minute",
        "geohash_3",
        "geohash_4",
        "geohash_5",
        "geohash_6",
        "geo_road",
    ]

    def __init__(self):

        model_path = (
            Path(__file__).resolve().parent.parent
            / "models"
            / "traffic_demand_model.pkl"
        )

        self.model = joblib.load(model_path)

    def build_features(
        self,
        geohash,
        day,
        road_type,
        number_of_lanes,
        large_vehicles,
        landmarks,
        temperature,
        weather,
        hour,
        minute,
    ):

        features = pd.DataFrame(
            [
                {
                    "geohash": geohash,
                    "day": day,
                    "RoadType": road_type,
                    "NumberofLanes": number_of_lanes,
                    "LargeVehicles": large_vehicles,
                    "Landmarks": landmarks,
                    "Temperature": temperature,
                    "Weather": weather,
                    "hour": hour,
                    "minute": minute,
                }
            ]
        )

        features["geohash_3"] = features["geohash"].str[:3]
        features["geohash_4"] = features["geohash"].str[:4]
        features["geohash_5"] = features["geohash"].str[:5]
        features["geohash_6"] = features["geohash"].str[:6]

        features["geo_road"] = features["geohash_5"] + "_" + features["RoadType"]

        features = features[self.FEATURE_ORDER]

        return features

    def predict_demand(
        self,
        geohash,
        day,
        road_type,
        number_of_lanes,
        large_vehicles,
        landmarks,
        temperature,
        weather,
        hour,
        minute,
    ):

        features = self.build_features(
            geohash=geohash,
            day=day,
            road_type=road_type,
            number_of_lanes=number_of_lanes,
            large_vehicles=large_vehicles,
            landmarks=landmarks,
            temperature=temperature,
            weather=weather,
            hour=hour,
            minute=minute,
        )

        prediction = self.model.predict(features)[0]

        return float(prediction)


if __name__ == "__main__":

    engine = TrafficDemandEngine()

    demand = engine.predict_demand(
        geohash="qp02zt",
        day=48,
        road_type="Residential",
        number_of_lanes=3,
        large_vehicles="Allowed",
        landmarks="Yes",
        temperature=31.1,
        weather="Sunny",
        hour=8,
        minute=0,
    )

    print("\nTraffic Demand Engine Test")
    print("-" * 40)
    print(f"Predicted Demand: {demand:.6f}")
