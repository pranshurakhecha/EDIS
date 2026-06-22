class CongestionEngine:

    def calculate_affected_flow(
        self,
        predicted_demand,
        capacity_reduction,
    ):
        """
        Estimate how much traffic flow is affected
        by the obstruction.

        Example:

        Demand = 1800 veh/hr
        Capacity Reduction = 0.50

        Affected Flow = 900 veh/hr
        """

        affected_flow = predicted_demand * capacity_reduction

        return round(
            affected_flow,
            6,
        )

    def classify_risk(
        self,
        affected_flow,
    ):

        if affected_flow >= 0.30:
            return "CRITICAL"

        elif affected_flow >= 0.20:
            return "HIGH"

        elif affected_flow >= 0.10:
            return "MEDIUM"

        return "LOW"


if __name__ == "__main__":

    engine = CongestionEngine()

    affected_flow = engine.calculate_affected_flow(
        predicted_demand=0.404483,
        capacity_reduction=0.50,
    )

    risk = engine.classify_risk(affected_flow)

    print(
        "Affected Flow:",
        affected_flow,
    )

    print(
        "Risk Level:",
        risk,
    )
