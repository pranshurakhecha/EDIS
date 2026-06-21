import joblib

from feature_generator import FeatureGenerator


class InferenceEngine:

    def __init__(self):

        self.model = joblib.load("../models/congestion_impact_model.pkl")

        self.feature_generator = FeatureGenerator()

    def classify_severity(self, impact_score):

        if impact_score >= 75:
            return "CRITICAL"

        elif impact_score >= 50:
            return "HIGH"

        elif impact_score >= 25:
            return "MEDIUM"

        return "LOW"

    def predict(self, violation_count, vehicle_types, violation_types, current_cases):

        features = self.feature_generator.generate_features(
            violation_count, vehicle_types, violation_types, current_cases
        )

        predicted_impact = self.model.predict(features)[0]

        severity = self.classify_severity(predicted_impact)

        return {
            "predicted_impact": round(float(predicted_impact), 2),
            "severity": severity,
        }


if __name__ == "__main__":

    engine = InferenceEngine()

    result = engine.predict(
        violation_count=45,
        vehicle_types=["Car", "Truck", "Bike", "Car"],
        violation_types=["Illegal Parking", "Double Parking", "Illegal Parking"],
        current_cases=80,
    )

    print(result)
