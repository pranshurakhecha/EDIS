from pulp import (
    LpProblem,
    LpVariable,
    LpMaximize,
    lpSum,
    LpBinary,
    value,
)


class OptimizationEngine:

    def optimize_tow_truck_deployment(
        self,
        hotspots,
        available_tow_trucks,
    ):

        problem = LpProblem(
            "Flow_Recovery_Optimization",
            LpMaximize,
        )

        deployment_vars = {}

        for hotspot in hotspots:

            location = hotspot["location"]

            deployment_vars[location] = LpVariable(
                f"deploy_{location}",
                cat=LpBinary,
            )

        problem += lpSum(
            hotspot["recoverable_flow"] * deployment_vars[hotspot["location"]]
            for hotspot in hotspots
        )

        problem += lpSum(deployment_vars.values()) <= available_tow_trucks

        problem.solve()

        results = []

        total_recovered_flow = 0

        for hotspot in hotspots:

            location = hotspot["location"]

            assigned = int(value(deployment_vars[location]))

            recovered_flow = hotspot["recoverable_flow"] * assigned

            total_recovered_flow += recovered_flow

            results.append(
                {
                    "location": location,
                    "recoverable_flow": hotspot["recoverable_flow"],
                    "deploy": assigned,
                    "expected_recovered_flow": round(
                        recovered_flow,
                        6,
                    ),
                }
            )

        return {
            "assignments": results,
            "total_recovered_flow": round(
                total_recovered_flow,
                6,
            ),
        }


if __name__ == "__main__":

    hotspots = [
        {
            "location": "Sector_A",
            "recoverable_flow": 0.40,
        },
        {
            "location": "Sector_B",
            "recoverable_flow": 0.30,
        },
        {
            "location": "Sector_C",
            "recoverable_flow": 0.10,
        },
    ]

    engine = OptimizationEngine()

    result = engine.optimize_tow_truck_deployment(
        hotspots,
        available_tow_trucks=2,
    )

    print(result)
