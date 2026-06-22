class CapacityEngine:

    BLOCKAGE_FACTORS = {
        "Two Wheeler": 0.25,
        "Bike": 0.25,
        "Scooter": 0.25,
        "Auto": 0.75,
        "Car": 1.0,
        "SUV": 1.0,
        "Van": 1.25,
        "Truck": 1.5,
        "Bus": 2.0,
    }

    def calculate_capacity_reduction(
        self,
        vehicle_type,
        total_lanes,
    ):

        blocked_lanes = self.BLOCKAGE_FACTORS.get(vehicle_type, 1.0)

        reduction = blocked_lanes / max(total_lanes, 1)

        return min(reduction, 1.0)

    def estimate_remaining_capacity(
        self,
        vehicle_type,
        total_lanes,
    ):

        reduction = self.calculate_capacity_reduction(
            vehicle_type,
            total_lanes,
        )

        return round(1 - reduction, 4)


if __name__ == "__main__":

    engine = CapacityEngine()

    reduction = engine.calculate_capacity_reduction(
        vehicle_type="Truck",
        total_lanes=3,
    )

    remaining = engine.estimate_remaining_capacity(
        vehicle_type="Truck",
        total_lanes=3,
    )

    print("Capacity Reduction:", reduction)
    print("Remaining Capacity:", remaining)
