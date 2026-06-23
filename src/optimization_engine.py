import os
import math
import pandas as pd
from pulp import (
    LpProblem,
    LpVariable,
    LpMaximize,
    lpSum,
    LpBinary,
    value,
)

class OptimizationEngine:
    def __init__(self):
        # Resolve data path relative to this script
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.inventory_path = os.path.join(base_dir, "data", "processed", "station_inventory.csv")
        
        if os.path.exists(self.inventory_path):
            self.stations_df = pd.read_csv(self.inventory_path)
        else:
            self.stations_df = None
            print(f"Warning: {self.inventory_path} not found.")

    def get_haversine_distance(self, lat1, lon1, lat2, lon2):
        # Calculate distance in km between two coordinates
        R = 6371.0 # Earth's radius in km
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = (math.sin(dlat / 2) ** 2 + 
             math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2)
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return R * c

    def get_truck_compatibility(self, vehicle_type):
        # Map obstructing vehicle to required tow truck category
        heavy_types = ["truck", "bus", "commercial vehicle", "container"]
        v_type_lower = str(vehicle_type).lower()
        if any(h in v_type_lower for h in heavy_types):
            return "HEAVY"
        return "LIGHT"

    def optimize_tow_truck_deployment(
        self,
        hotspots,
        available_tow_trucks=None, # kept for backward compatibility
    ):
        """
        Harden resource allocation using compatible tow truck classes,
        travel times, and yard capacity constraints.
        """
        if self.stations_df is None or len(self.stations_df) == 0:
            # Fallback mock stations if CSV not loaded
            self.stations_df = pd.DataFrame([
                {
                    "police_station": "Cubbon Park", "centroid_lat": 12.972, "centroid_lon": 77.595,
                    "tow_trucks": 5, "capacity_score": 40.0
                },
                {
                    "police_station": "Ashok Nagar", "centroid_lat": 12.961, "centroid_lon": 77.610,
                    "tow_trucks": 3, "capacity_score": 80.0
                }
            ])

        # Prepare stations data structure
        stations = []
        for _, row in self.stations_df.iterrows():
            total_trucks = int(row.get("tow_trucks", 3))
            # Partition trucks: 70% light, 30% heavy
            light_avail = max(1, int(total_trucks * 0.7))
            heavy_avail = max(0, total_trucks - light_avail)
            
            # Yard Capacity: assume max 30 towed vehicles per yard
            max_capacity = 30
            capacity_score = float(row.get("capacity_score", 50.0))
            current_occupancy = int(max_capacity * (capacity_score / 100.0))
            spare_capacity = max(0, max_capacity - current_occupancy)

            stations.append({
                "name": row["police_station"],
                "lat": float(row.get("centroid_lat", 12.9716)),
                "lon": float(row.get("centroid_lon", 77.5946)),
                "light_avail": light_avail,
                "heavy_avail": heavy_avail,
                "spare_capacity": spare_capacity
            })

        # Formulate LP Problem using PuLP
        problem = LpProblem("Constrained_Tow_Truck_Allocation", LpMaximize)
        
        # Decision Variables: deploy_s_h indicating if station s dispatches a compatible truck to hotspot h
        deploy_vars = {}
        cost_matrix = {} # distance-based travel penalty to encourage localized dispatch
        
        for s_idx, station in enumerate(stations):
            for h_idx, hotspot in enumerate(hotspots):
                h_name = hotspot.get("location", f"Hotspot_{h_idx}")
                h_lat = float(hotspot.get("latitude", hotspot.get("lat_round", 12.9716)))
                h_lon = float(hotspot.get("longitude", hotspot.get("lon_round", 77.5946)))
                
                # Calculate travel distance & time
                dist = self.get_haversine_distance(station["lat"], station["lon"], h_lat, h_lon)
                # Traffic-influenced speed (slowed near hotspots)
                speed_kph = 20.0 
                travel_time_mins = (dist / speed_kph) * 60.0
                
                cost_matrix[(station["name"], h_name)] = {
                    "distance_km": round(dist, 2),
                    "travel_time_mins": round(travel_time_mins, 1)
                }

                # Compat constraint: check what type of truck the hotspot requires
                req_type = self.get_truck_compatibility(hotspot.get("obstructing_vehicle", hotspot.get("vehicle_type", "Car")))
                
                deploy_vars[(station["name"], h_name)] = LpVariable(
                    f"deploy_{s_idx}_{h_idx}",
                    cat=LpBinary
                )

        # Objective Function: Maximize (recoverable_flow * deployment) minus travel distance penalty
        # Travel penalty is scaled down to act as a tie-breaker so we favor nearest depots
        problem += lpSum(
            hotspots[h_idx]["recoverable_flow"] * deploy_vars[(station["name"], hotspot.get("location", f"Hotspot_{h_idx}"))] -
            0.001 * cost_matrix[(station["name"], hotspot.get("location", f"Hotspot_{h_idx}"))]["distance_km"] * deploy_vars[(station["name"], hotspot.get("location", f"Hotspot_{h_idx}"))]
            for s_idx, station in enumerate(stations)
            for h_idx, hotspot in enumerate(hotspots)
        )

        # Constraints
        # 1. Available Light Tow Trucks
        for station in stations:
            problem += lpSum(
                deploy_vars[(station["name"], hotspot.get("location", f"Hotspot_{h_idx}"))]
                for h_idx, hotspot in enumerate(hotspots)
                if self.get_truck_compatibility(hotspot.get("obstructing_vehicle", hotspot.get("vehicle_type", "Car"))) == "LIGHT"
            ) <= station["light_avail"]

        # 2. Available Heavy Tow Trucks
        for station in stations:
            problem += lpSum(
                deploy_vars[(station["name"], hotspot.get("location", f"Hotspot_{h_idx}"))]
                for h_idx, hotspot in enumerate(hotspots)
                if self.get_truck_compatibility(hotspot.get("obstructing_vehicle", hotspot.get("vehicle_type", "Car"))) == "HEAVY"
            ) <= station["heavy_avail"]

        # 3. Maximum 1 truck assigned per hotspot
        for h_idx, hotspot in enumerate(hotspots):
            h_name = hotspot.get("location", f"Hotspot_{h_idx}")
            problem += lpSum(
                deploy_vars[(station["name"], h_name)]
                for station in stations
            ) <= 1

        # 4. Station Yard Capacity Limits
        for station in stations:
            problem += lpSum(
                deploy_vars[(station["name"], hotspot.get("location", f"Hotspot_{h_idx}"))]
                for h_idx, hotspot in enumerate(hotspots)
            ) <= station["spare_capacity"]

        problem.solve()

        # Compile Results
        assignments = []
        total_recovered = 0.0
        
        for h_idx, hotspot in enumerate(hotspots):
            h_name = hotspot.get("location", f"Hotspot_{h_idx}")
            assigned_station = "NONE"
            dist_val = 0.0
            time_val = 0.0
            deploy_status = 0
            
            for station in stations:
                if value(deploy_vars[(station["name"], h_name)]) == 1:
                    assigned_station = station["name"]
                    dist_val = cost_matrix[(station["name"], h_name)]["distance_km"]
                    time_val = cost_matrix[(station["name"], h_name)]["travel_time_mins"]
                    deploy_status = 1
                    total_recovered += hotspot["recoverable_flow"]
                    break
            
            req_type = self.get_truck_compatibility(hotspot.get("obstructing_vehicle", hotspot.get("vehicle_type", "Car")))
            
            assignments.append({
                "location": h_name,
                "recoverable_flow": hotspot["recoverable_flow"],
                "deploy": deploy_status,
                "assigned_station": assigned_station,
                "required_truck_class": req_type,
                "distance_km": dist_val,
                "travel_time_mins": time_val,
                "expected_recovered_flow": round(hotspot["recoverable_flow"] * deploy_status, 4)
            })

        return {
            "assignments": assignments,
            "total_recovered_flow": round(total_recovered, 4)
        }

if __name__ == "__main__":
    hotspots = [
        {
            "location": "Sector_A",
            "recoverable_flow": 0.40,
            "obstructing_vehicle": "Bus",
            "latitude": 12.972,
            "longitude": 77.595
        },
        {
            "location": "Sector_B",
            "recoverable_flow": 0.30,
            "obstructing_vehicle": "Car",
            "latitude": 12.961,
            "longitude": 77.610
        },
        {
            "location": "Sector_C",
            "recoverable_flow": 0.10,
            "obstructing_vehicle": "Two Wheeler",
            "latitude": 12.990,
            "longitude": 77.580
        }
    ]

    engine = OptimizationEngine()
    result = engine.optimize_tow_truck_deployment(hotspots)
    print("Optimization results:")
    for assignment in result["assignments"]:
        print(f"  {assignment['location']}: assigned={assignment['deploy']}, station={assignment['assigned_station']}, class={assignment['required_truck_class']}, time={assignment['travel_time_mins']} mins")
