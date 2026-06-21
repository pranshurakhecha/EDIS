import pandas as pd


class IntelligenceEngine:

    def normalize(self, value, minimum, maximum):

        if maximum == minimum:
            return 0

        return (value - minimum) / (maximum - minimum)

    def calculate_intelligence_score(
        self,
        violation_count,
        impact_score,
        vehicle_diversity,
        violation_diversity,
        station_load,
    ):

        # =====================================
        # Notebook 02 Logic
        # =====================================

        freq_norm = min(violation_count / 100, 1.0)

        impact_norm = min(impact_score / 100, 1.0)

        vehicle_div_norm = min(vehicle_diversity, 1.0)

        violation_div_norm = min(violation_diversity, 1.0)

        station_load_norm = min(station_load, 1.0)

        intelligence_score = (
            0.35 * freq_norm
            + 0.25 * impact_norm
            + 0.10 * vehicle_div_norm
            + 0.15 * violation_div_norm
            + 0.15 * station_load_norm
        )

        return round(intelligence_score, 4)

    def calculate_escalation_risk(self, intelligence_score, station_load):

        # =====================================
        # Notebook 06 Inspired Logic
        # =====================================

        escalation_risk = 0.70 * intelligence_score + 0.30 * station_load

        return round(escalation_risk, 4)

    def classify_resource_pressure(self, station_load):

        # =====================================
        # Notebook 05 Logic
        # =====================================

        if station_load >= 0.80:
            return "HIGH"

        elif station_load >= 0.50:
            return "MEDIUM"

        return "LOW"

    def classify_priority(self, intelligence_score):

        if intelligence_score >= 0.75:
            return "P1"

        elif intelligence_score >= 0.50:
            return "P2"

        elif intelligence_score >= 0.25:
            return "P3"

        return "P4"

    def analyze(
        self,
        violation_count,
        impact_score,
        vehicle_diversity,
        violation_diversity,
        station_load,
    ):

        intelligence_score = self.calculate_intelligence_score(
            violation_count,
            impact_score,
            vehicle_diversity,
            violation_diversity,
            station_load,
        )

        escalation_risk = self.calculate_escalation_risk(
            intelligence_score, station_load
        )

        resource_pressure = self.classify_resource_pressure(station_load)

        priority = self.classify_priority(intelligence_score)

        return {
            "intelligence_score": intelligence_score,
            "escalation_risk": escalation_risk,
            "resource_pressure": resource_pressure,
            "priority": priority,
        }


if __name__ == "__main__":

    engine = IntelligenceEngine()

    result = engine.analyze(
        violation_count=45,
        impact_score=90.71,
        vehicle_diversity=0.75,
        violation_diversity=0.67,
        station_load=0.80,
    )

    print(result)
