import pandas as pd


class HotspotStoryEngine:

    def generate_situation(self, row):

        if row["priority"] == "P1":
            return (
                "A critical parking hotspot has been identified "
                "with concentrated violation activity."
            )

        elif row["priority"] == "P2":
            return "Elevated parking pressure has been observed " "within this zone."

        elif row["priority"] == "P3":
            return (
                "Moderate parking activity is contributing "
                "to localized congestion pressure."
            )

        return "Parking activity remains within routine " "monitoring thresholds."

    def generate_why_it_matters(self, row):

        reasons = []

        if row["violation_count"] >= 100:
            reasons.append("High violation concentration")

        if row["impact_score"] >= 100:
            reasons.append("Elevated congestion impact")

        if row["vehicle_diversity"] >= 0.50:
            reasons.append("Multiple vehicle categories involved")

        if row["intelligence_score"] >= 0.10:
            reasons.append("High intelligence priority zone")

        if len(reasons) == 0:
            reasons.append("Routine parking activity detected")

        return ", ".join(reasons)

    def generate_enforcement_focus(self, row):

        if row["priority"] == "P1":
            return "Immediate field verification and " "targeted parking enforcement."

        elif row["priority"] == "P2":
            return (
                "High-priority enforcement review " "during the next operational cycle."
            )

        elif row["priority"] == "P3":
            return "Scheduled monitoring and " "periodic enforcement checks."

        return "Routine observation recommended."

    def generate_operational_note(self, row):

        if row["priority"] == "P1":
            return (
                "This hotspot ranks among the highest "
                "parking-induced congestion risks "
                "identified by EDIS."
            )

        elif row["priority"] == "P2":
            return (
                "This zone requires continued observation "
                "due to elevated congestion indicators."
            )

        elif row["priority"] == "P3":
            return "Conditions should be monitored to " "prevent escalation."

        return "Current conditions do not indicate " "significant operational concern."

    def build(self, df):

        result = df.copy()

        result["situation"] = result.apply(self.generate_situation, axis=1)

        result["story_why_it_matters"] = result.apply(
            self.generate_why_it_matters, axis=1
        )

        result["enforcement_focus"] = result.apply(
            self.generate_enforcement_focus, axis=1
        )

        result["operational_note"] = result.apply(
            self.generate_operational_note, axis=1
        )

        return result


# ====================================
# EXECUTION
# ====================================

if __name__ == "__main__":

    print("\nLoading parking_intelligence.csv...\n")

    df = pd.read_csv("../data/processed/parking_intelligence.csv")

    engine = HotspotStoryEngine()

    output = engine.build(df)

    print("\n========================")
    print("STORY SAMPLE")
    print("========================\n")

    sample = output.sort_values("parking_impact_index", ascending=False).iloc[0]

    print("Situation:")
    print(sample["situation"])

    print("\nWhy It Matters:")
    print(sample["story_why_it_matters"])

    print("\nEnforcement Focus:")
    print(sample["enforcement_focus"])

    print("\nOperational Note:")
    print(sample["operational_note"])

    output.to_csv("../data/processed/hotspot_stories.csv", index=False)

    print("\nSaved -> hotspot_stories.csv")

    top_hotspots = output.sort_values("parking_impact_index", ascending=False).head(10)

    print("\nTOP HOTSPOTS\n")

    print(
        top_hotspots[
            [
                "violation_count",
                "impact_score",
                "intelligence_score",
                "parking_impact_index",
                "priority",
            ]
        ]
    )
