class ContextEngine:

    def generate_context(
        self, violation_count, vehicle_types, violation_types, current_cases
    ):

        context = []

        # =====================================
        # VIOLATION ANALYSIS
        # =====================================

        if violation_count >= 50:
            context.append("High parking violation density detected")

        elif violation_count >= 20:
            context.append("Moderate parking violation activity detected")

        else:
            context.append("Low parking violation activity detected")

        # =====================================
        # VEHICLE MIX
        # =====================================

        unique_vehicles = len(set(vehicle_types))

        if unique_vehicles >= 3:

            context.append("Multiple vehicle categories involved")

        # =====================================
        # VIOLATION DIVERSITY
        # =====================================

        unique_violations = len(set(violation_types))

        if unique_violations >= 2:

            context.append("Multiple parking violation patterns observed")

        # =====================================
        # STATION LOAD
        # =====================================

        if current_cases >= 100:

            context.append("Nearby enforcement resources are heavily loaded")

        elif current_cases >= 50:

            context.append("Nearby enforcement resources under moderate pressure")

        else:

            context.append("Nearby enforcement resources available")

        return context


if __name__ == "__main__":

    engine = ContextEngine()

    result = engine.generate_context(
        violation_count=45,
        vehicle_types=["Car", "Truck", "Bike"],
        violation_types=["Illegal Parking", "Double Parking"],
        current_cases=80,
    )

    print("\nCONTEXT\n")

    for item in result:
        print("-", item)
