class ImpactEngine:

    def calculate_impact(
        self,
        recoverable_flow,
        affected_flow,
    ):

        if affected_flow == 0:
            recovery_ratio = 0

        else:
            recovery_ratio = recoverable_flow / affected_flow

        impact_band = self.classify_impact(recoverable_flow)

        return {
            "recoverable_flow": round(
                recoverable_flow,
                6,
            ),
            "recovery_ratio": round(
                recovery_ratio,
                4,
            ),
            "impact_band": impact_band,
        }

    def classify_impact(
        self,
        recoverable_flow,
    ):

        if recoverable_flow >= 0.30:
            return "VERY_HIGH"

        elif recoverable_flow >= 0.20:
            return "HIGH"

        elif recoverable_flow >= 0.10:
            return "MEDIUM"

        return "LOW"


if __name__ == "__main__":

    engine = ImpactEngine()

    result = engine.calculate_impact(
        recoverable_flow=0.202242,
        affected_flow=0.202242,
    )

    print(result)
