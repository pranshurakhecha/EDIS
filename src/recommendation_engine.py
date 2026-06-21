class RecommendationEngine:

    def generate_recommendation(self, impact_score, severity):

        if severity == "CRITICAL":

            return {
                "priority": "P1",
                "action": "Immediate Review",
                "review_frequency": "Every 15 Minutes",
            }

        elif severity == "HIGH":

            return {
                "priority": "P2",
                "action": "High Priority Enforcement",
                "review_frequency": "Every 30 Minutes",
            }

        elif severity == "MEDIUM":

            return {
                "priority": "P3",
                "action": "High Priority Enforcement",
                "review_frequency": "Hourly",
            }

        return {
            "priority": "P4",
            "action": "Routine Monitoring",
            "review_frequency": "Every 4 Hours",
        }


if __name__ == "__main__":

    engine = RecommendationEngine()

    result = engine.generate_recommendation(impact_score=90, severity="CRITICAL")

    print(result)
