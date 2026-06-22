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

_city_briefing = {}
_hotspot_stories = []
_parking_intelligence = []

def load_data_cache():
    global _city_briefing, _hotspot_stories, _parking_intelligence
    # Read city_briefing.json
    briefing_path = os.path.join(BASE_DIR, "data", "processed", "city_briefing.json")
    if os.path.exists(briefing_path):
        try:
            with open(briefing_path, 'r', encoding='utf-8') as f:
                _city_briefing = json.load(f)
        except Exception as e:
            print(f"Error reading city_briefing.json: {e}", file=sys.stderr)
            _city_briefing = {}
    else:
        _city_briefing = {}

    # Read hotspot_stories.csv
    stories_path = os.path.join(BASE_DIR, "data", "processed", "hotspot_stories.csv")
    if os.path.exists(stories_path):
        try:
            with open(stories_path, mode='r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                _hotspot_stories = list(reader)
                for hs in _hotspot_stories:
                    try:
                        hs['parking_impact_score'] = float(hs.get('parking_impact_index', 0))
                    except:
                        hs['parking_impact_score'] = 0.0
        except Exception as e:
            print(f"Error reading hotspot_stories.csv: {e}", file=sys.stderr)

    # Read parking_intelligence.csv
    intel_path = os.path.join(BASE_DIR, "data", "processed", "parking_intelligence.csv")
    if os.path.exists(intel_path):
        try:
            with open(intel_path, mode='r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                _parking_intelligence = list(reader)
        except Exception as e:
            print(f"Error reading parking_intelligence.csv: {e}", file=sys.stderr)

    # Enrich top_attention_areas in _city_briefing with hotspot details
    if _city_briefing and "top_attention_areas" in _city_briefing and _hotspot_stories:
        for area in _city_briefing["top_attention_areas"]:
            impact_index = area.get("impact_index")
            violations = area.get("violations")
            if impact_index is not None and violations is not None:
                # Find matching story
                for hs in _hotspot_stories:
                    try:
                        hs_violations = int(hs.get("violation_count", 0))
                        hs_impact_index = float(hs.get("parking_impact_index", 0))
                        if hs_violations == int(violations) and abs(hs_impact_index - float(impact_index)) < 0.05:
                            # Match found! Copy metadata
                            area["police_station"] = hs.get("police_station", "No Station")
                            area["lat_round"] = float(hs.get("lat_round", 0.0))
                            area["lon_round"] = float(hs.get("lon_round", 0.0))
                            area["why_it_matters"] = hs.get("why_it_matters", "")
                            area["situation"] = hs.get("situation", "")
                            area["story_why_it_matters"] = hs.get("story_why_it_matters", "")
                            area["enforcement_focus"] = hs.get("enforcement_focus", "")
                            area["operational_note"] = hs.get("operational_note", "")
                            break
                    except (ValueError, TypeError):
                        continue

# Load cache immediately on startup
load_data_cache()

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

        if path == "/api/briefing" or path == "/api/city-briefing":
            self.handle_briefing()
        elif path == "/api/hotspot-stories":
            self.handle_hotspot_stories()
        elif path == "/api/parking-intelligence":
            self.handle_parking_intelligence()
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
        # Build enriched briefing response
        response = {
            **_city_briefing,
            "total_hotspots_count": len(_hotspot_stories),
            "active_hotspots_count": sum(1 for h in _hotspot_stories if h.get('priority') in ['P1', 'P2', 'P3']),
            "critical_hotspots_count": sum(1 for h in _hotspot_stories if h.get('priority') == 'P1'),
            "total_stations": 24,
            "stations_under_pressure": 8,
            "avg_intel_score": 0.745,
            "recommended_action": "Immediate Review requested for high score zones in Chamarajpet and Yelahanka.",
            "recent_findings": [
                {
                    "time": "18:30",
                    "police_station": hs.get("police_station", "No Station"),
                    "violation_count": hs.get("violation_count", 0),
                    "intelligence_score": float(hs.get("intelligence_score", 0)),
                    "parking_impact_score": float(hs.get("parking_impact_index", 0)),
                    "priority": hs.get("priority", "P4"),
                    "recommended_action": hs.get("recommended_attention", "Routine Monitoring")
                }
                for hs in [h for h in _hotspot_stories if h.get('priority') == 'P1'][:5]
            ]
        }
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(response).encode('utf-8'))

    def handle_hotspots(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(_hotspot_stories).encode('utf-8'))

    def handle_hotspot_stories(self):
        parsed_url = urllib.parse.urlparse(self.path)
        query_params = urllib.parse.parse_qs(parsed_url.query)

        try:
            page = int(query_params.get('page', [1])[0])
        except ValueError:
            page = 1
        try:
            per_page = int(query_params.get('per_page', [20])[0])
        except ValueError:
            per_page = 20

        priority_filter = query_params.get('priority', [None])[0]
        station_filter = query_params.get('station', [None])[0]
        search_filter = query_params.get('search', [None])[0]

        filtered_stories = _hotspot_stories

        if priority_filter and priority_filter != 'All':
            filtered_stories = [s for s in filtered_stories if s.get('priority') == priority_filter]

        if station_filter and station_filter != 'All':
            station_filter_lower = station_filter.lower()
            filtered_stories = [s for s in filtered_stories if station_filter_lower in s.get('police_station', '').lower()]

        if search_filter:
            search_filter_lower = search_filter.lower()
            filtered_stories = [s for s in filtered_stories if (
                search_filter_lower in s.get('police_station', '').lower() or
                search_filter_lower in s.get('why_it_matters', '').lower() or
                search_filter_lower in s.get('situation', '').lower() or
                search_filter_lower in s.get('story_why_it_matters', '').lower()
            )]

        total_count = len(filtered_stories)
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        paginated_stories = filtered_stories[start_idx:end_idx]

        response = {
            "total_count": total_count,
            "page": page,
            "per_page": per_page,
            "total_pages": (total_count + per_page - 1) // per_page,
            "results": paginated_stories
        }

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(response).encode('utf-8'))

    def handle_parking_intelligence(self):
        parsed_url = urllib.parse.urlparse(self.path)
        query_params = urllib.parse.parse_qs(parsed_url.query)
        priority_filter = query_params.get('priority', [None])[0]
        station_filter = query_params.get('station', [None])[0]

        filtered = _parking_intelligence
        if priority_filter and priority_filter != 'All':
            filtered = [s for s in filtered if s.get('priority') == priority_filter]
        if station_filter and station_filter != 'All':
            station_filter_lower = station_filter.lower()
            filtered = [s for s in filtered if station_filter_lower in s.get('police_station', '').lower()]

        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(filtered).encode('utf-8'))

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
            r['future_action'] = "Pre-emptive assessment of parking demand based on predictive analysis."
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
