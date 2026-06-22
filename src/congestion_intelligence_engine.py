from traffic_demand_engine import TrafficDemandEngine
from capacity_engine import CapacityEngine
from congestion_engine import CongestionEngine


class CongestionIntelligenceEngine:

    def __init__(self):

        self.demand_engine = TrafficDemandEngine()
        self.capacity_engine = CapacityEngine()
        self.congestion_engine = CongestionEngine()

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
        obstructing_vehicle,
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

        capacity_reduction = self.capacity_engine.calculate_capacity_reduction(
            vehicle_type=obstructing_vehicle,
            total_lanes=number_of_lanes,
        )

        congestion_score = self.congestion_engine.calculate_congestion_impact(
            predicted_demand=predicted_demand,
            capacity_reduction=capacity_reduction,
            road_type=road_type,
        )

        risk_level = self.congestion_engine.classify_risk(congestion_score)

        return {
            "predicted_demand": round(predicted_demand, 6),
            "capacity_reduction": round(capacity_reduction, 4),
            "congestion_score": congestion_score,
            "risk_level": risk_level,
        }


if __name__ == "__main__":

    engine = CongestionIntelligenceEngine()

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
        obstructing_vehicle="Truck",
    )

    print("\nCONGESTION INTELLIGENCE REPORT")
    print("-" * 40)

    for key, value in result.items():
        print(f"{key}: {value}")
