class ReliefEngine:

    def calculate_relief(
        self,
        predicted_demand,
        capacity_reduction,
    ):
        """
        Estimate recoverable traffic flow.

        Assumption:

        If the obstruction is cleared,
        blocked capacity becomes available again.

        recoverable_flow =
            predicted_demand
            * capacity_reduction
        """

        recoverable_flow = predicted_demand * capacity_reduction

        remaining_flow_loss = 0

        return {
            "recoverable_flow": round(
                recoverable_flow,
                6,
            ),
            "remaining_flow_loss": round(
                remaining_flow_loss,
                6,
            ),
        }


if __name__ == "__main__":

    engine = ReliefEngine()

    result = engine.calculate_relief(
        predicted_demand=0.404483,
        capacity_reduction=0.50,
    )

    print(result)
