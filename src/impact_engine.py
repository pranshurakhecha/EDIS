import pandas as pd
import numpy as np


class ImpactEngine:
    """
    Parking Congestion Intelligence Engine

    Converts traffic demand and road characteristics
    into an explainable Parking Impact Score.
    """

    def __init__(self):

        self.road_sensitivity = {
            "Commercial": 1.0,
            "Market": 0.95,
            "Mixed": 0.80,
            "Residential": 0.50,
        }

    def get_road_sensitivity(self, road_type):

        return self.road_sensitivity.get(str(road_type), 0.70)

    def get_lane_penalty(self, lanes):

        try:
            lanes = int(lanes)
        except:
            return 0.70

        if lanes <= 2:
            return 1.00

        elif lanes <= 4:
            return 0.70

        return 0.40

    def normalize_series(self, series):

        min_val = series.min()
        max_val = series.max()

        if max_val == min_val:
            return pd.Series([0.5] * len(series))

        return (series - min_val) / (max_val - min_val)

    def calculate_impact_scores(self, df):

        result = df.copy()

        # -------------------------
        # Demand Normalization
        # -------------------------

        result["normalized_demand"] = self.normalize_series(result["predicted_demand"])

        # -------------------------
        # Road Sensitivity
        # -------------------------

        result["road_sensitivity"] = result["RoadType"].apply(self.get_road_sensitivity)

        # -------------------------
        # Lane Penalty
        # -------------------------

        result["lane_penalty"] = result["NumberofLanes"].apply(self.get_lane_penalty)

        # -------------------------
        # Parking Impact Score
        # -------------------------

        result["impact_score"] = (
            (
                result["normalized_demand"] * 0.50
                + result["road_sensitivity"] * 0.30
                + result["lane_penalty"] * 0.20
            )
            * 100
        ).round(2)

        # -------------------------
        # Priority Bands
        # -------------------------

        result["priority"] = result["impact_score"].apply(self.assign_priority)

        # -------------------------
        # Explanation Layer
        # -------------------------

        result["reasons"] = result.apply(self.generate_reasons, axis=1)

        return result

    def assign_priority(self, score):

        if score >= 80:
            return "P1"

        elif score >= 60:
            return "P2"

        elif score >= 40:
            return "P3"

        return "P4"

    def generate_reasons(self, row):

        reasons = []

        if row["normalized_demand"] >= 0.80:
            reasons.append("High traffic demand observed")

        if row["lane_penalty"] >= 1.00:
            reasons.append("Limited lane availability")

        if row["road_sensitivity"] >= 0.90:
            reasons.append("Commercial corridor sensitivity")

        if len(reasons) == 0:
            reasons.append("Routine traffic monitoring zone")

        return reasons
