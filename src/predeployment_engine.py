from traffic_demand_engine import TrafficDemandEngine


class PreDeploymentEngine:

    def __init__(self):

        self.demand_engine = TrafficDemandEngine()

    def classify_future_risk(
        self,
        predicted_demand,
    ):
        """
        Demand values in the training set
        roughly ranged between:

        0.00 → 0.96

        These thresholds are based on
        relative demand intensity.
        """

        if predicted_demand >= 0.60:
            return "CRITICAL"

        elif predicted_demand >= 0.40:
            return "HIGH"

        elif predicted_demand >= 0.20:
            return "MEDIUM"

        return "LOW"

    def recommend_predeployment(
        self,
        predicted_demand,
    ):

        risk = self.classify_future_risk(predicted_demand)

        if risk == "CRITICAL":
            return "PRE_DEPLOY_OFFICER_AND_TOW_TRUCK"

        elif risk == "HIGH":
            return "PRE_DEPLOY_OFFICER"

        elif risk == "MEDIUM":
            return "INCREASE_MONITORING"

        return "NO_ACTION"

    def analyze(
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

        predicted_demand = self.demand_engine.predict_demand(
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

        risk_level = self.classify_future_risk(predicted_demand)

        recommendation = self.recommend_predeployment(predicted_demand)

        return {
            "predicted_demand": round(
                predicted_demand,
                6,
            ),
            "future_risk": risk_level,
            "recommended_action": recommendation,
        }


if __name__ == "__main__":

    engine = PreDeploymentEngine()

    result = engine.analyze(
        geohash="qp02zt",
        day=48,
        road_type="Highway",
        number_of_lanes=3,
        large_vehicles="Allowed",
        landmarks="Yes",
        temperature=31.1,
        weather="Sunny",
        hour=18,
        minute=0,
    )

    print("\nPRE-DEPLOYMENT INTELLIGENCE REPORT")

    print("-" * 50)

    for key, value in result.items():

        print(f"{key}: {value}")
