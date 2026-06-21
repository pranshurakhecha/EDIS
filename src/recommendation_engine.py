class RecommendationEngine:

    def generate_recommendation(self, impact_score, severity):

        if severity == "CRITICAL":

            return {
                "priority": "P1",
                "officers": 6,
                "tow_trucks": 2,
                "action": "Immediate Enforcement Deployment",
                "review_frequency": "Every 15 Minutes",
            }

        elif severity == "HIGH":

            return {
                "priority": "P2",
                "officers": 4,
                "tow_trucks": 1,
                "action": "Deploy Enforcement Team",
                "review_frequency": "Every 30 Minutes",
            }

        elif severity == "MEDIUM":

            return {
                "priority": "P3",
                "officers": 2,
                "tow_trucks": 1,
                "action": "Monitor And Patrol",
                "review_frequency": "Hourly",
            }

        return {
            "priority": "P4",
            "officers": 0,
            "tow_trucks": 0,
            "action": "Monitor",
            "review_frequency": "Every 4 Hours",
        }


if __name__ == "__main__":

    engine = RecommendationEngine()

    result = engine.generate_recommendation(impact_score=90, severity="CRITICAL")

    print(result)
