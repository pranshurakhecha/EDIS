from context_engine import ContextEngine
from inference_engine import InferenceEngine
from intelligence_engine import IntelligenceEngine
from recommendation_engine import RecommendationEngine


class EDISEngine:

    def __init__(self):

        self.context_engine = ContextEngine()

        self.inference_engine = InferenceEngine()

        self.intelligence_engine = IntelligenceEngine()

        self.recommendation_engine = RecommendationEngine()

    def analyze_incident(
        self, violation_count, vehicle_types, violation_types, current_cases
    ):

        # =====================================
        # CONTEXT LAYER
        # =====================================

        context = self.context_engine.generate_context(
            violation_count, vehicle_types, violation_types, current_cases
        )

        # =====================================
        # ML PREDICTION LAYER
        # =====================================

        prediction = self.inference_engine.predict(
            violation_count, vehicle_types, violation_types, current_cases
        )

        # =====================================
        # FEATURE RECONSTRUCTION
        # =====================================

        vehicle_diversity = len(set(vehicle_types)) / len(vehicle_types)

        violation_diversity = len(set(violation_types)) / len(violation_types)

        if current_cases >= 100:
            station_load = 0.80

        elif current_cases >= 50:
            station_load = 0.50

        else:
            station_load = 0.20

        # =====================================
        # INTELLIGENCE LAYER
        # =====================================

        intelligence = self.intelligence_engine.analyze(
            violation_count=violation_count,
            impact_score=prediction["predicted_impact"],
            vehicle_diversity=vehicle_diversity,
            violation_diversity=violation_diversity,
            station_load=station_load,
        )

        # =====================================
        # RECOMMENDATION LAYER
        # =====================================

        recommendation = self.recommendation_engine.generate_recommendation(
            impact_score=prediction["predicted_impact"], severity=prediction["severity"]
        )

        # =====================================
        # FINAL RESPONSE
        # =====================================

        return {
            "predicted_impact": prediction["predicted_impact"],
            "severity": prediction["severity"],
            "intelligence_score": intelligence["intelligence_score"],
            "escalation_risk": intelligence["escalation_risk"],
            "resource_pressure": intelligence["resource_pressure"],
            "priority": intelligence["priority"],
            "recommended_action": recommendation["action"],
            "recommended_officers": recommendation["officers"],
            "recommended_tow_trucks": recommendation["tow_trucks"],
            "review_frequency": recommendation["review_frequency"],
            "context": context,
        }


if __name__ == "__main__":

    edis = EDISEngine()

    result = edis.analyze_incident(
        violation_count=45,
        vehicle_types=["Car", "Truck", "Bike", "Car"],
        violation_types=["Illegal Parking", "Double Parking", "Illegal Parking"],
        current_cases=80,
    )

    print("\n========== EDIS ==========\n")

    for key, value in result.items():

        print(f"{key}: {value}")
