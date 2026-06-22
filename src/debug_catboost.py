import joblib
import pandas as pd

model = joblib.load("../models/traffic_demand_model.pkl")

sample = pd.DataFrame(
    [
        {
            "geohash": "qp02zt",
            "day": 48,
            "RoadType": "Residential",
            "NumberofLanes": 3,
            "LargeVehicles": "Allowed",
            "Landmarks": "Yes",
            "Temperature": 31.1,
            "Weather": "Sunny",
            "hour": 8,
            "minute": 0,
            "geohash_3": "qp0",
            "geohash_4": "qp02",
            "geohash_5": "qp02z",
            "geohash_6": "qp02zt",
            "geo_road": "qp02z_Residential",
        }
    ]
)

print(sample.dtypes)

print(model.predict(sample))
