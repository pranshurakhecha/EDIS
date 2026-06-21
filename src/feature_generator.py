import pandas as pd
import numpy as np


class FeatureGenerator:

    def __init__(self):

        self.station_load_lookup = {"HIGH": 0.80, "MEDIUM": 0.50, "LOW": 0.20}

    def calculate_vehicle_diversity(self, vehicle_types):

        if len(vehicle_types) == 0:
            return 0

        return len(set(vehicle_types)) / len(vehicle_types)

    def calculate_violation_diversity(self, violation_types):

        if len(violation_types) == 0:
            return 0

        return len(set(violation_types)) / len(violation_types)

    def estimate_station_load(self, current_cases):

        if current_cases >= 100:
            return 0.80

        elif current_cases >= 50:
            return 0.50

        return 0.20

    def generate_features(
        self, violation_count, vehicle_types, violation_types, current_cases
    ):

        vehicle_diversity = self.calculate_vehicle_diversity(vehicle_types)

        violation_diversity = self.calculate_violation_diversity(violation_types)

        station_load = self.estimate_station_load(current_cases)

        features = {
            "violation_count": violation_count,
            "vehicle_diversity": vehicle_diversity,
            "violation_diversity": violation_diversity,
            "station_load": station_load,
        }

        return pd.DataFrame([features])
