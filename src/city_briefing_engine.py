import pandas as pd
import json


class CityBriefingEngine:

    def build(self, df):

        total_hotspots = len(df)

        p1_count = len(df[df["priority"] == "P1"])

        p2_count = len(df[df["priority"] == "P2"])

        top_hotspots = df.sort_values("parking_impact_index", ascending=False).head(10)

        highest = top_hotspots.iloc[0]

        avg_impact = round(df["parking_impact_index"].mean(), 2)

        current_situation = (
            f"EDIS analyzed {total_hotspots:,} parking hotspots across the city. "
            f"{p1_count:,} locations were classified as Priority 1 hotspots "
            f"requiring immediate attention. "
            f"The highest-impact hotspot recorded "
            f"{int(highest['violation_count']):,} parking violations and achieved "
            f"a Parking Impact Index of "
            f"{highest['parking_impact_index']:.2f}."
        )

        why_edis_is_concerned = (
            "Parking violations are concentrated within a relatively small set "
            "of high-impact locations. These hotspots exhibit elevated violation "
            "density, congestion impact, and intelligence scores, indicating "
            "a greater likelihood of parking-induced traffic disruption."
        )

        operational_insight = (
            f"While most hotspots fall within routine monitoring thresholds, "
            f"{p1_count:,} Priority 1 locations and "
            f"{p2_count:,} Priority 2 locations account for a significant share "
            f"of observed parking pressure. Targeted enforcement at these "
            f"locations is likely to produce the greatest operational benefit."
        )

        attention_areas = []

        for _, row in top_hotspots.iterrows():

            attention_areas.append(
                {
                    "impact_index": round(row["parking_impact_index"], 2),
                    "priority": row["priority"],
                    "violations": int(row["violation_count"]),
                    "impact_score": round(row["impact_score"], 2),
                }
            )

        briefing = {
            "city_summary": {
                "total_hotspots": total_hotspots,
                "priority_1_hotspots": p1_count,
                "average_impact_index": avg_impact,
            },
            "current_situation": current_situation,
            "why_edis_is_concerned": why_edis_is_concerned,
            "operational_insight": operational_insight,
            "top_attention_areas": attention_areas,
        }

        return briefing


# ==================================
# EXECUTION
# ==================================

if __name__ == "__main__":

    print("\nLoading parking_intelligence.csv...\n")

    df = pd.read_csv("../data/processed/parking_intelligence.csv")

    engine = CityBriefingEngine()

    briefing = engine.build(df)

    print("\n========================")
    print("CITY BRIEFING")
    print("========================\n")

    print("CURRENT SITUATION\n")

    print(briefing["current_situation"])

    print("\nWHY EDIS IS CONCERNED\n")

    print(briefing["why_edis_is_concerned"])

    print("\nOPERATIONAL INSIGHT\n")

    print(briefing["operational_insight"])

    with open("../data/processed/city_briefing.json", "w") as f:

        json.dump(briefing, f, indent=4)

    print("\nSaved -> city_briefing.json")
