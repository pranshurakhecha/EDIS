class CongestionEngine:

    ROAD_WEIGHTS = {
        "Residential": 1,
        "Street": 2,
        "Highway": 3,
    }

    def calculate_congestion_impact(
        self,
        predicted_demand,
        capacity_reduction,
        road_type,
    ):

        road_weight = self.ROAD_WEIGHTS.get(
            road_type,
            1,
        )

        congestion_impact_score = (
            predicted_demand * capacity_reduction * road_weight * 10000
        )

        return round(congestion_impact_score, 2)

    def classify_risk(
        self,
        congestion_impact_score,
    ):

        if congestion_impact_score >= 2000:
            return "CRITICAL"

        elif congestion_impact_score >= 1000:
            return "HIGH"

        elif congestion_impact_score >= 500:
            return "MEDIUM"

        return "LOW"


if __name__ == "__main__":

    engine = CongestionEngine()

    score = engine.calculate_congestion_impact(
        predicted_demand=0.188804,
        capacity_reduction=0.5,
        road_type="Highway",
    )

    risk = engine.classify_risk(score)

    print("Congestion Impact Score:", score)
    print("Risk Level:", risk)
