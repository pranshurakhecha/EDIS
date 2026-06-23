import os
import sys
import json
import time
import threading
from http.server import HTTPServer, BaseHTTPRequestHandler
import urllib.parse

# Compute base directory (workspace root) before changing cwd
BASE_DIR = os.path.abspath(os.path.dirname(__file__))

# Ensure current working directory is set to 'src' so that relative paths resolve correctly.
if os.path.exists(os.path.join(BASE_DIR, "src")):
    os.chdir(os.path.join(BASE_DIR, "src"))
    print(f"Working directory changed to: {os.getcwd()}")

# Add the workspace root and src directory to the Python path
sys.path.append(os.path.join(BASE_DIR, "src"))

_emerging_hotspots = []
ste_engine = None
forecast_engine = None

EMERGING_HOTSPOTS_CACHE = os.path.join(
    BASE_DIR, "data", "processed", "emerging_hotspots_cache.json"
)


def check_emerging_hotspots_cache_valid():
    if not os.path.exists(EMERGING_HOTSPOTS_CACHE):
        return False

    mtime_cache = os.path.getmtime(EMERGING_HOTSPOTS_CACHE)

    # Check violations.csv
    violations_csv = os.path.join(BASE_DIR, "data", "raw", "violations.csv")
    if (
        os.path.exists(violations_csv)
        and os.path.getmtime(violations_csv) > mtime_cache
    ):
        return False

    # Check forecast model
    model_path = os.path.join(BASE_DIR, "models", "high_activity_forecast.pkl")
    if os.path.exists(model_path) and os.path.getmtime(model_path) > mtime_cache:
        return False

    return True


def precompute_hotspots_thread():
    global _emerging_hotspots
    try:
        t_start = time.time()
        print("[Startup] Precomputing emerging hotspots ranking...")

        eligible_hotspots = []
        for key, h in ste_engine.hotspots.items():
            el, _, _, _, _ = ste_engine.evaluate_forecast_eligibility(
                h["violation_count"], h["observation_span_days"]
            )
            if el:
                eligible_hotspots.append(h)

        total_eligible = len(eligible_hotspots)
        print(f"[Startup] Found {total_eligible} eligible hotspots to process.")

        temp_hotspots = []
        for idx, h in enumerate(eligible_hotspots):
            inf = forecast_engine.run_inference(h["latitude"], h["longitude"])
            if inf.get("eligible"):
                temp_hotspots.append(
                    {
                        "hotspot_id": h["hotspot_id"],
                        "police_station": h["police_station"],
                        "lat_round": h["latitude"],
                        "lon_round": h["longitude"],
                        "historical_activity": h["violation_count"],
                        "probability": inf.get("probability", 0.0),
                        "prediction": inf.get("prediction", ""),
                        "target_window": inf.get("target_window", ""),
                        "confidence": inf.get("confidence", "LOW"),
                    }
                )
            if (idx + 1) % 100 == 0 or (idx + 1) == total_eligible:
                print(f"[Startup] Processing hotspot {idx + 1} / {total_eligible}")

        # Sort descending by forecast probability
        temp_hotspots.sort(key=lambda x: x["probability"], reverse=True)
        _emerging_hotspots = temp_hotspots

        # Save cache
        try:
            print("[Startup] Saving emerging hotspots ranking to cache...")
            os.makedirs(os.path.dirname(EMERGING_HOTSPOTS_CACHE), exist_ok=True)
            with open(EMERGING_HOTSPOTS_CACHE, "w", encoding="utf-8") as f:
                json.dump(_emerging_hotspots, f, indent=2)
            print("[Startup] Emerging hotspots ranking cache saved successfully.")
        except Exception as cache_err:
            print(f"Error saving emerging hotspots cache: {cache_err}", file=sys.stderr)

        print(f"[Startup] Completed in {time.time() - t_start:.2f} sec")
        print(f"Configured {len(_emerging_hotspots)} emerging hotspots in cache.")
    except Exception as e:
        print(f"Error computing emerging hotspots: {e}", file=sys.stderr)


try:
    from spatial_temporal_engine import SpatialTemporalEngine
    from forecast_engine import ForecastEngine

    t_dataset = time.time()
    print("[Startup] Loading dataset...")
    ste_engine = SpatialTemporalEngine()
    print(f"[Startup] Completed in {time.time() - t_dataset:.2f} sec")

    t_model = time.time()
    print("[Startup] Loading forecast model...")
    forecast_engine = ForecastEngine(spatial_temporal_engine=ste_engine)
    print(f"[Startup] Completed in {time.time() - t_model:.2f} sec")

    print("EDIS Engines loaded successfully.")

    # Check if cache is valid
    if check_emerging_hotspots_cache_valid():
        t_cache = time.time()
        print("[Startup] Loading emerging hotspots ranking from cache...")
        try:
            with open(EMERGING_HOTSPOTS_CACHE, "r", encoding="utf-8") as f:
                _emerging_hotspots = json.load(f)
            print(f"[Startup] Completed in {time.time() - t_cache:.4f} sec")
            print(f"Configured {len(_emerging_hotspots)} emerging hotspots in cache.")
        except Exception as e:
            print(f"Error loading cache, recalculating: {e}", file=sys.stderr)
            threading.Thread(target=precompute_hotspots_thread, daemon=True).start()
    else:
        # Recompute in background thread
        threading.Thread(target=precompute_hotspots_thread, daemon=True).start()

except Exception as e:
    ste_engine = None
    forecast_engine = None
    _emerging_hotspots = []
    import traceback

    traceback.print_exc()
    print(f"Error loading EDIS Engines: {e}", file=sys.stderr)


def get_time_window_name(h):
    if 6 <= h < 11:
        return "Morning Peak"
    elif 11 <= h < 16:
        return "Midday"
    elif 16 <= h < 21:
        return "Evening Peak"
    else:
        return "Night Shift"


def aggregate_sectors(hotspots, proximity_km=0.5):
    import math

    by_station = {}
    for h in hotspots:
        ps = h["police_station"]
        if ps not in by_station:
            by_station[ps] = []
        by_station[ps].append(h)

    sectors = []
    for ps, hs_list in by_station.items():
        clusters = []
        for h in hs_list:
            lat = h["lat_round"]
            lon = h["lon_round"]
            found = False
            for c in clusters:
                dist_km = (
                    math.sqrt(
                        (c["center_lat"] - lat) ** 2 + (c["center_lon"] - lon) ** 2
                    )
                    * 111.0
                )
                if dist_km <= proximity_km:
                    c["hotspots"].append(h)
                    c["center_lat"] = sum(x["lat_round"] for x in c["hotspots"]) / len(
                        c["hotspots"]
                    )
                    c["center_lon"] = sum(x["lon_round"] for x in c["hotspots"]) / len(
                        c["hotspots"]
                    )
                    found = True
                    break
            if not found:
                clusters.append({"center_lat": lat, "center_lon": lon, "hotspots": [h]})

        for idx, c in enumerate(clusters):
            # Name: if only one cluster for this station, "{police_station} Sector".
            # If multiple, "{police_station} Sector {A, B, C...}"
            sector_name = f"{ps} Sector"
            if len(clusters) > 1:
                sector_name = f"{ps} Sector {chr(65 + idx)}"

            total_violations = sum(h["violation_count"] for h in c["hotspots"])
            total_active_days = max(h["active_days"] for h in c["hotspots"])
            total_span_days = max(h["observation_span_days"] for h in c["hotspots"])
            avg_veh_div = sum(h["vehicle_diversity"] for h in c["hotspots"]) / len(
                c["hotspots"]
            )
            avg_viol_div = sum(h["violation_diversity"] for h in c["hotspots"]) / len(
                c["hotspots"]
            )
            any_eligible = any(h["eligible"] for h in c["hotspots"])

            # Determine sector-level eligibility details based on its constituent hotspots
            if any(h.get("tier") == 1 for h in c["hotspots"]):
                sector_tier = 1
                sector_label = "ML Forecast"
            elif any(h.get("tier") == 2 for h in c["hotspots"]):
                sector_tier = 2
                sector_label = "Statistical Projection"
            else:
                sector_tier = 3
                sector_label = "Evidence Only"

            if any(h.get("evidence_quality") == "HIGH" for h in c["hotspots"]):
                sector_quality = "HIGH"
            elif any(h.get("evidence_quality") == "MEDIUM" for h in c["hotspots"]):
                sector_quality = "MEDIUM"
            else:
                sector_quality = "LOW"

            constituent_locations = []
            for h in c["hotspots"]:
                if "constituent_locations" in h and h["constituent_locations"]:
                    constituent_locations.extend(h["constituent_locations"])
                else:
                    constituent_locations.append(
                        {
                            "lat": h["lat_round"],
                            "lon": h["lon_round"],
                            "violation_count": h["violation_count"],
                        }
                    )

            sectors.append(
                {
                    "police_station": sector_name,
                    "lat_round": round(c["center_lat"], 4),
                    "lon_round": round(c["center_lon"], 4),
                    "violation_count": total_violations,
                    "active_days": total_active_days,
                    "observation_span_days": total_span_days,
                    "vehicle_diversity": round(avg_veh_div, 3),
                    "violation_diversity": round(avg_viol_div, 3),
                    "eligible": any_eligible,
                    "tier": sector_tier,
                    "label": sector_label,
                    "evidence_quality": sector_quality,
                    "reason": f"Sector forecast capability: {sector_label}.",
                    "constituent_locations": constituent_locations,
                    "is_sector": True,
                }
            )
    return sectors


class APILinkHandler(BaseHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path
        query = urllib.parse.parse_qs(parsed_path.query)

        if path == "/api/briefing" or path == "/api/city-briefing":
            self.handle_briefing(query)
        elif path == "/api/hotspots":
            self.handle_hotspots(query)
        elif path == "/api/forecast-eligibility":
            self.handle_forecast_eligibility()
        else:
            self.send_error(404, "Endpoint not found")

    def do_POST(self):
        parsed_path = urllib.parse.urlparse(self.path)
        path = parsed_path.path

        if path == "/api/location-analysis":
            self.handle_location_analysis()
        elif path == "/api/forecast":
            self.handle_forecast()
        else:
            self.send_error(404, "Endpoint not found")

    def handle_briefing(self, query):
        if not ste_engine:
            self.send_error(500, "Engine not loaded")
            return

        hour_str = query.get("hour", [None])[0]
        # Default to hour 12 (Midday) to ensure consistent temporal filtering when parameters are missing
        hour = (
            int(hour_str) if (hour_str is not None and hour_str != "undefined") else 12
        )

        active_hs = []
        for h in ste_engine.hotspots.values():
            el, el_reason, tier, label, quality = (
                ste_engine.evaluate_forecast_eligibility(
                    h["violation_count"], h["observation_span_days"], h["active_days"]
                )
            )
            h_copy = dict(h)
            h_copy["eligible"] = el
            h_copy["reason"] = el_reason
            h_copy["tier"] = tier
            h_copy["label"] = label
            h_copy["evidence_quality"] = quality

            if hour is not None:
                win = get_time_window_name(hour)
                h_copy["violation_count"] = h["operational_windows"].get(win, 0)
                if h_copy["violation_count"] > 0:
                    active_hs.append(h_copy)
            else:
                active_hs.append(h_copy)

        total_hotspots = len(active_hs)
        counts = [h["violation_count"] for h in active_hs]
        avg_count = round(sum(counts) / total_hotspots, 2) if total_hotspots > 0 else 0

        eligible_count = 0
        blocked_count = 0
        blocked_reasons = {"Insufficient observations (<50)": 0}
        for h in active_hs:
            if h["eligible"]:
                eligible_count += 1
            else:
                blocked_count += 1
                blocked_reasons["Insufficient observations (<50)"] += 1

        # Recalculate top emerging hotspots for the selected time window (limit to top 30 active for speed)
        eligible_hs = [h for h in active_hs if h["eligible"]]
        eligible_hs.sort(key=lambda x: x["violation_count"], reverse=True)
        top_eligible = eligible_hs[:30]
        temp_emerging = []
        for h in top_eligible:
            inf = forecast_engine.run_inference(
                h["latitude"], h["longitude"], current_hour=hour
            )
            if inf.get("eligible"):
                if inf.get("forecast_type") == "ML Forecast":
                    prob_val = inf.get("probability", 0.0)
                    score = prob_val * h["violation_count"]
                    reason_desc = f"ML Forecast outranks other sectors with {prob_val * 100:.1f}% probability of high activity, historical volume of {h['violation_count']} violations, and span of {h['observation_span_days']} days."
                else:
                    window_avg = inf.get("historical_average", 0.0)
                    score = (window_avg / 10.0) * h["violation_count"]
                    reason_desc = f"Statistical Projection predicts {inf.get('expected_volume')} violations based on target window historical average of {window_avg} cases, outranking smaller sectors."

                temp_emerging.append(
                    {
                        "hotspot_id": h["hotspot_id"],
                        "police_station": h["police_station"],
                        "lat_round": h["latitude"],
                        "lon_round": h["longitude"],
                        "historical_activity": h["violation_count"],
                        "probability": (
                            inf.get("probability", 0.0)
                            if inf.get("forecast_type") == "ML Forecast"
                            else 0.0
                        ),
                        "prediction": inf["prediction"],
                        "target_window": inf["target_window"],
                        "confidence": inf["confidence"],
                        "forecast_type": inf.get("forecast_type"),
                        "priority_score": round(score, 2),
                        "operational_reason": reason_desc,
                    }
                )
        temp_emerging.sort(key=lambda x: x["priority_score"], reverse=True)
        top_emerging = temp_emerging[:10]

        response = {
            "city_summary": {
                "total_hotspots": total_hotspots,
                "forecast_eligible_count": eligible_count,
                "forecast_blocked_count": blocked_count,
                "blocked_reason_counts": blocked_reasons,
                "average_violations": avg_count,
            },
            "current_situation": f"EDIS spatial analysis index contains {total_hotspots} active recorded parking hotspots. Out of these, {eligible_count} hotspots are forecast ready (Tiers 1 & 2), and {blocked_count} are blocked due to data limits.",
            "top_emerging_hotspots": top_emerging,
        }

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(response).encode("utf-8"))

    def handle_hotspots(self, query):
        if not ste_engine:
            self.send_error(500, "Engine not loaded")
            return

        hour_str = query.get("hour", [None])[0]
        # Default to hour 12 (Midday) to ensure consistent temporal filtering when parameters are missing
        hour = (
            int(hour_str) if (hour_str is not None and hour_str != "undefined") else 12
        )

        results = []
        for h in ste_engine.hotspots.values():
            el, el_reason, tier, label, quality = (
                ste_engine.evaluate_forecast_eligibility(
                    h["violation_count"], h["observation_span_days"], h["active_days"]
                )
            )

            v_count = h["violation_count"]
            if hour is not None:
                win = get_time_window_name(hour)
                v_count = h["operational_windows"].get(win, 0)
                if v_count == 0:
                    continue  # Skip hotspots with 0 violations in this window

            results.append(
                {
                    "police_station": h["police_station"],
                    "lat_round": h["latitude"],
                    "lon_round": h["longitude"],
                    "violation_count": v_count,
                    "active_days": h["active_days"],
                    "observation_span_days": h["observation_span_days"],
                    "vehicle_diversity": h["vehicle_diversity"],
                    "violation_diversity": h["violation_diversity"],
                    "eligible": el,
                    "tier": tier,
                    "label": label,
                    "evidence_quality": quality,
                    "reason": el_reason,
                    "constituent_locations": h.get("constituent_locations", []),
                }
            )

        aggregated_results = aggregate_sectors(results)

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(aggregated_results).encode("utf-8"))

    def handle_forecast_eligibility(self):
        filepath = os.path.join(
            BASE_DIR, "data", "processed", "forecast_eligibility_report.json"
        )
        if not os.path.exists(filepath):
            self.send_error(404, "Forecast eligibility report not found.")
            return

        try:
            with open(filepath, "r", encoding="utf-8") as f:
                report = json.load(f)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(report).encode("utf-8"))
        except Exception as e:
            self.send_error(500, f"Error reading report: {e}")

    def handle_location_analysis(self):
        if not ste_engine:
            self.send_error(500, "Engine not loaded")
            return

        content_length = int(self.headers["Content-Length"])
        post_data = self.rfile.read(content_length)
        try:
            req_data = json.loads(post_data.decode("utf-8")) if post_data else {}
        except Exception as e:
            self.send_error(400, f"Invalid JSON: {e}")
            return

        lat = float(req_data.get("latitude", 12.9716))
        lon = float(req_data.get("longitude", 77.5946))
        hour_str = req_data.get("hour")
        hour = int(hour_str) if hour_str is not None else None

        result = ste_engine.get_hotspot_intelligence(lat, lon, hour=hour)
        if not result:
            self.send_error(404, "Hotspot calibration failed")
            return

        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode("utf-8"))

    def handle_forecast(self):
        if not forecast_engine:
            self.send_error(500, "Forecast engine not loaded")
            return

        content_length = int(self.headers["Content-Length"])
        post_data = self.rfile.read(content_length)
        try:
            req_data = json.loads(post_data.decode("utf-8")) if post_data else {}
        except Exception as e:
            self.send_error(400, f"Invalid JSON: {e}")
            return

        lat = float(req_data.get("latitude", 12.9716))
        lon = float(req_data.get("longitude", 77.5946))
        hour_str = req_data.get("hour")
        hour = int(hour_str) if hour_str is not None else None

        result = forecast_engine.run_inference(lat, lon, current_hour=hour)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode("utf-8"))


def run(port=8000):
    server_address = ("", port)
    httpd = HTTPServer(server_address, APILinkHandler)
    print("[Startup] Starting HTTP server...")
    print(f"[Startup] Ready (listening on port {port})")
    print("[Startup] READY")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    print("Stopping server...")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    run(port)
