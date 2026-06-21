import pandas as pd
import numpy as np


class ParkingIntelligenceEngine:

    def normalize(self, series):

        minimum = series.min()
        maximum = series.max()

        if minimum == maximum:
            return pd.Series([0.5] * len(series), index=series.index)

        return (series - minimum) / (maximum - minimum)

    def assign_priority(self, score, p90, p75, p50):

        if score >= p90:
            return "P1"

        elif score >= p75:
            return "P2"

        elif score >= p50:
            return "P3"

        return "P4"

    def generate_reason(self, row):

        reasons = []

        if row["violation_count"] >= 100:
            reasons.append("High concentration of parking violations")

        if row["impact_score"] >= 100:
            reasons.append("Elevated congestion impact detected")

        if row["intelligence_score"] >= 0.10:
            reasons.append("High-priority enforcement zone")

        if row["vehicle_diversity"] >= 0.50:
            reasons.append("Multiple vehicle categories involved")

        if len(reasons) == 0:
            reasons.append("Routine monitoring recommended")

        return " | ".join(reasons)

    def generate_attention_level(self, priority):

        mapping = {
            "P1": "Immediate Review",
            "P2": "High Priority Enforcement",
            "P3": "Scheduled Monitoring",
            "P4": "Routine Monitoring",
        }

        return mapping[priority]

    def build(self, df):

        result = df.copy()

        # =========================
        # LOG TRANSFORM
        # =========================

        result["violation_log"] = np.log1p(result["violation_count"])

        result["impact_log"] = np.log1p(result["impact_score"])

        # =========================
        # NORMALIZATION
        # =========================

        result["violation_norm"] = self.normalize(result["violation_log"])

        result["impact_norm"] = self.normalize(result["impact_log"])

        result["intel_norm"] = self.normalize(result["intelligence_score"])

        # =========================
        # PARKING IMPACT INDEX
        # =========================

        result["parking_impact_index"] = (
            (
                result["violation_norm"] * 0.35
                + result["impact_norm"] * 0.40
                + result["intel_norm"] * 0.25
            )
            * 100
        ).round(2)

        # =========================
        # QUANTILE THRESHOLDS
        # =========================

        p90 = result["parking_impact_index"].quantile(0.90)

        p75 = result["parking_impact_index"].quantile(0.75)

        p50 = result["parking_impact_index"].quantile(0.50)

        result["priority"] = result["parking_impact_index"].apply(
            lambda x: self.assign_priority(x, p90, p75, p50)
        )

        # =========================
        # EXPLAINABILITY
        # =========================

        result["why_it_matters"] = result.apply(self.generate_reason, axis=1)

        result["recommended_attention"] = result["priority"].apply(
            self.generate_attention_level
        )

        return result


# ===================================
# EXECUTION
# ===================================

if __name__ == "__main__":

    print("\nLoading impact_zones.csv...\n")

    df = pd.read_csv("../data/processed/impact_zones.csv")

    print("Rows:", len(df))

    engine = ParkingIntelligenceEngine()

    output = engine.build(df)

    print("\n========================")
    print("SAMPLE OUTPUT")
    print("========================\n")

    print(
        output[
            [
                "violation_count",
                "impact_score",
                "intelligence_score",
                "parking_impact_index",
                "priority",
            ]
        ].head()
    )

    print("\n========================")
    print("PRIORITY DISTRIBUTION")
    print("========================\n")

    print(output["priority"].value_counts())

    output.to_csv("../data/processed/parking_intelligence.csv", index=False)

    print("\nSaved -> parking_intelligence.csv")
