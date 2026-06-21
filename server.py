import os
import sys
import json
import csv
import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
import urllib.parse

# Compute base directory (workspace root) before changing cwd
BASE_DIR = os.path.abspath(os.path.dirname(__file__))

# Ensure current working directory is set to 'dashboard' so that relative paths in src/ (like ../models/ or ../data/) resolve correctly.
if os.path.exists(os.path.join(BASE_DIR, "dashboard")):
    os.chdir(os.path.join(BASE_DIR, "dashboard"))
    print(f"Working directory changed to: {os.getcwd()}")

# Add the workspace root and src directory to the Python path
sys.path.append(os.path.join(BASE_DIR, "src"))

try:
    from edis_engine import EDISEngine
    edis_engine = EDISEngine()
    print("EDIS Engine loaded successfully.")
except Exception as e:
    edis_engine = None
    import traceback
    traceback.print_exc()
    print(f"Error loading EDIS Engine: {e}", file=sys.stderr)

def read_csv_file(filename):
    filepath = os.path.join(BASE_DIR, "data", "processed", filename)
    if not os.path.exists(filepath):
        print(f"File not found: {filepath}", file=sys.stderr)
        return []
    try:
        with open(filepath, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            return list(reader)
    except Exception as e:
        print(f"Error reading {filename}: {e}", file=sys.stderr)
        return []

def calculate_parking_impact_score(violation_count, impact_score, vehicle_diversity, violation_diversity, police_station):
    try:
        count = float(violation_count or 0)
    except:
        count = 0.0
    try:
        raw_impact = float(impact_score or 0)
    except:
        raw_impact = 0.0
    try:
        veh_div = float(vehicle_diversity or 0.5)
    except:
        veh_div = 0.5
    try:
        viol_div = float(violation_diversity or 0.5)
    except:
        viol_div = 0.5

    # 1. Violation Intensity (30% weight) - scales with violation count up to 150
    violation_intensity = min(count / 150.0, 1.0) * 30.0

    # 2. Predicted Traffic Demand (30% weight) - scales with predictive model impact
    normalized_impact = raw_impact / 150.0 if raw_impact > 10.0 else raw_impact
    traffic_demand = min(normalized_impact, 1.0) * 30.0

    # 3. Road Characteristics (20% weight) - major corridors score higher
    road_characteristics = 8.0
    station_lower = (police_station or '').lower()
    if any(s in station_lower for s in ['chamarajpet', 'shivajinagar', 'city market', 'upparpet']):
        road_characteristics = 20.0
    elif any(s in station_lower for s in ['adugodi', 'ashok nagar', 'bellandur', 'hsr']):
        road_characteristics = 15.0
    elif any(s in station_lower for s in ['banaswadi', 'basavanagudi', 'jayanagara']):
        road_characteristics = 12.0

    # 4. Lane Availability (20% weight) - higher diversity of blockage reduces availability
    lane_blockage_factor = 0.3 + 0.7 * max(veh_div, viol_div)
    lane_availability = (1.0 - min(lane_blockage_factor, 1.0)) * 20.0

    total_score = violation_intensity + traffic_demand + road_characteristics + lane_availability
    return round(min(max(total_score, 0.0), 100.0), 1)

class APILinkHandler(BaseHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path

        if path == "/api/briefing":
            self.handle_briefing()
        elif path == "/api/hotspots":
            self.handle_hotspots()
        elif path == "/api/stations":
            self.handle_stations()
        elif path == "/api/allocations":
            self.handle_allocations()
        elif path == "/api/risk":
            self.handle_risk()
        else:
            self.send_error(404, "Endpoint not found")

    def do_POST(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path

        if path == "/api/analyze":
            self.handle_analyze()
        else:
            self.send_error(404, "Endpoint not found")

    def handle_briefing(self):
        hotspots = read_csv_file("intelligence_output.csv")
        stations = read_csv_file("station_inventory.csv")
        allocations = read_csv_file("allocation_plan.csv")

        # Refactor hotspots and compute scores
        for h in hotspots:
            score = calculate_parking_impact_score(
                h.get('violation_count', 0),
                h.get('impact_score', 0),
                h.get('vehicle_diversity', 0.5),
                h.get('violation_diversity', 0.5),
                h.get('police_station', '')
            )
            h['parking_impact_score'] = score
            if score >= 75:
                h['priority'] = 'P1'
                h['recommended_action'] = 'Immediate Review'
            elif score >= 45:
                h['priority'] = 'P2'
                h['recommended_action'] = 'High Priority Enforcement'
            elif score >= 25:
                h['priority'] = 'P3'
                h['recommended_action'] = 'High Priority Enforcement'
            else:
                h['priority'] = 'P4'
                h['recommended_action'] = 'Routine Monitoring'
            h['recommended_resource'] = ''

        total_hotspots_count = len(hotspots)
        active_hotspots_count = sum(1 for h in hotspots if h.get('priority') in ['P1', 'P2', 'P3'])
        critical_hotspots_count = sum(1 for h in hotspots if h.get('priority') == 'P1')

        total_stations = len(stations)
        stations_under_pressure = 0
        for s in stations:
            for k in ['officers', 'tow_trucks', 'spare_officers', 'spare_trucks', 'required_officers', 'required_trucks']:
                if k in s:
                    del s[k]
            try:
                pressure = float(s.get('demand_pressure', 0))
                if pressure > 0.75:
                    stations_under_pressure += 1
            except (ValueError, TypeError):
                pass

        avg_intel_score = 0.0
        if total_hotspots_count > 0:
            try:
                avg_intel_score = sum(float(h.get('parking_impact_score', 0)) for h in hotspots) / (total_hotspots_count * 100.0)
            except (ValueError, TypeError):
                pass

        # Sort stations by demand pressure for "Jurisdictions under pressure"
        def get_pressure(s):
            try:
                return float(s.get('demand_pressure', 0))
            except (ValueError, TypeError):
                return 0.0
        pressed_stations = sorted(stations, key=get_pressure, reverse=True)[:5]

        # Clean up allocations to remove resources
        for a in allocations:
            for k in ['required_officers', 'required_trucks']:
                if k in a:
                    del a[k]

        # First 5 allocations
        active_allocations = allocations[:5]

        # Escalations
        escalations = [a for a in allocations if a.get('status') == 'ESCALATION_REQUIRED']

        # Recent findings (top 5 by parking impact score)
        def get_parking_impact_score_key(h):
            try:
                return float(h.get('parking_impact_score', 0))
            except (ValueError, TypeError):
                return 0.0
        top_hotspots = sorted(hotspots, key=get_parking_impact_score_key, reverse=True)[:5]
        
        now = datetime.datetime.now()
        recent_findings = []
        for idx, h in enumerate(top_hotspots):
            time_offset = (idx * 15) % 60
            finding_time = (now - datetime.timedelta(minutes=time_offset)).strftime("%H:%M")
            recent_findings.append({
                "time": finding_time,
                "police_station": h.get("police_station", "No Station"),
                "violation_count": h.get("violation_count", 0),
                "intelligence_score": h.get("parking_impact_score", 0) / 100.0,
                "parking_impact_score": h.get("parking_impact_score", 0),
                "priority": h.get("priority", "P4"),
                "recommended_action": h.get("recommended_action", "Routine Monitoring")
            })

        response = {
            "total_hotspots_count": total_hotspots_count,
            "active_hotspots_count": active_hotspots_count,
            "critical_hotspots_count": critical_hotspots_count,
            "total_stations": total_stations,
            "stations_under_pressure": stations_under_pressure,
            "avg_intel_score": avg_intel_score,
            "recommended_action": "Immediate Review requested for high score zones in Chamarajpet and Yelahanka.",
            "escalations": escalations,
            "pressed_stations": pressed_stations,
            "active_allocations": active_allocations,
            "recent_findings": recent_findings
        }

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(response).encode('utf-8'))

    def handle_hotspots(self):
        hotspots = read_csv_file("intelligence_output.csv")
        for h in hotspots:
            score = calculate_parking_impact_score(
                h.get('violation_count', 0),
                h.get('impact_score', 0),
                h.get('vehicle_diversity', 0.5),
                h.get('violation_diversity', 0.5),
                h.get('police_station', '')
            )
            h['parking_impact_score'] = score
            if score >= 75:
                h['priority'] = 'P1'
                h['recommended_action'] = 'Immediate Review'
            elif score >= 45:
                h['priority'] = 'P2'
                h['recommended_action'] = 'High Priority Enforcement'
            elif score >= 25:
                h['priority'] = 'P3'
                h['recommended_action'] = 'High Priority Enforcement'
            else:
                h['priority'] = 'P4'
                h['recommended_action'] = 'Routine Monitoring'
            h['recommended_resource'] = ''
            
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(hotspots).encode('utf-8'))

    def handle_stations(self):
        stations = read_csv_file("station_inventory.csv")
        for s in stations:
            for k in ['officers', 'tow_trucks', 'spare_officers', 'spare_trucks', 'required_officers', 'required_trucks']:
                if k in s:
                    del s[k]
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(stations).encode('utf-8'))

    def handle_allocations(self):
        allocations = read_csv_file("allocation_plan.csv")
        for a in allocations:
            for k in ['required_officers', 'required_trucks']:
                if k in a:
                    del a[k]
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(allocations).encode('utf-8'))

    def handle_risk(self):
        risk = read_csv_file("risk_prediction_output.csv")
        for r in risk:
            for k in ['predicted_officers', 'predicted_tow_trucks']:
                if k in r:
                    del r[k]
            r['future_action'] = "Pre-emptive assessment of parking demand based on CatBoost supporting signal."
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(risk).encode('utf-8'))

    def handle_analyze(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        try:
            req_data = json.loads(post_data.decode('utf-8'))
        except Exception as e:
            self.send_error(400, f"Invalid JSON body: {e}")
            return

        violation_count = req_data.get("violation_count", 45)
        vehicle_types = req_data.get("vehicle_types", ["Car"])
        violation_types = req_data.get("violation_types", ["Illegal Parking"])
        current_cases = req_data.get("current_cases", 80)

        if edis_engine is None:
            self.send_error(500, "EDIS Engine backend is not loaded.")
            return

        try:
            result = edis_engine.analyze_incident(
                violation_count=int(violation_count),
                vehicle_types=vehicle_types,
                violation_types=violation_types,
                current_cases=int(current_cases)
            )
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(result).encode('utf-8'))
        except Exception as e:
            import traceback
            traceback.print_exc()
            self.send_error(500, f"Analysis failed: {e}")

def run(port=8000):
    server_address = ('', port)
    httpd = HTTPServer(server_address, APILinkHandler)
    print(f"Starting server on port {port}...")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    print("Stopping server...")

if __name__ == '__main__':
    port = 8000
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            pass
    run(port)
