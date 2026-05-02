"""
realtime.py — callable module for live MTA subway data.

Provides two functions the frontend/backend can call on a schedule:
  - fetch_trains()  → returns live train positions, call every 30s
  - fetch_alerts()  → returns service alerts, call every 60s

Both functions write their output to Data/processed/ AND return the data
so callers can use it directly without reading the file.

Usage (import):
    from scripts.realtime import fetch_trains, fetch_alerts
    trains = fetch_trains()
    alerts = fetch_alerts()

Usage (CLI, runs both and saves files):
    source .venv/bin/activate
    python3 scripts/realtime.py

Environment variables:
    MTA_API_KEY      — free key from https://api.mta.info
                       required for full service alerts (camsys endpoint)
                       without it, alerts fall back to GTFS-RT protobuf feeds (sparse)
"""

import io
import json
import os
import time
import zipfile
import csv
from datetime import datetime, timezone
from pathlib import Path

import requests
from google.transit import gtfs_realtime_pb2

# --- Paths ---
_ROOT = Path(__file__).parent.parent
_TRAINS_FILE = _ROOT / "Data" / "processed" / "realtime_trains.json"
_ALERTS_FILE = _ROOT / "Data" / "processed" / "service_alerts.json"
_DEMO_ALERTS_FILE = Path.home() / "project-team-20" / "demo" / "public" / "data" / "service_alerts.json"
_DEMO_TRAINS_FILE = Path.home() / "project-team-20" / "demo" / "public" / "data" / "realtime_trains.json"

# --- Config ---
MTA_API_KEY = os.environ.get("MTA_API_KEY", "")
GTFS_ZIP_URL = "http://web.mta.info/developers/data/nyct/subway/google_transit.zip"
CAMSYS_ALERTS_URL = "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/camsys/subway-alerts.json"

GTFS_RT_FEEDS = [
    ("1234567S", "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs"),
    ("ACE",      "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-ace"),
    ("BDFM",     "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-bdfm"),
    ("G",        "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-g"),
    ("JZ",       "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-jz"),
    ("NQRW",     "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-nqrw"),
    ("L",        "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-l"),
    ("SIR",      "https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2Fgtfs-si"),
]

# --- GTFS static stop lookup (loaded once, reused across calls) ---
_stops_cache: dict[str, dict] | None = None

def _load_stops() -> dict[str, dict]:
    global _stops_cache
    if _stops_cache is not None:
        return _stops_cache
    resp = requests.get(GTFS_ZIP_URL, timeout=60)
    resp.raise_for_status()
    stops = {}
    with zipfile.ZipFile(io.BytesIO(resp.content)) as zf:
        with zf.open("stops.txt") as f:
            for row in csv.DictReader(io.TextIOWrapper(f, encoding="utf-8")):
                stops[row["stop_id"]] = {
                    "name": row["stop_name"],
                    "lat": float(row["stop_lat"]),
                    "lon": float(row["stop_lon"]),
                }
    _stops_cache = stops
    return stops


def _infer_position(next_stops: list[dict], stops: dict) -> tuple:
    for ns in next_stops:
        sid = ns.get("stop_id", "")
        if sid in stops:
            s = stops[sid]
            return s["lat"], s["lon"], s["name"]
        parent = sid[:-1] if sid and sid[-1] in ("N", "S") else sid
        if parent in stops:
            s = stops[parent]
            return s["lat"], s["lon"], s["name"]
    return None, None, None


# ─────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────

def fetch_trains(save: bool = True) -> dict:
    """
    Fetch live train positions from all MTA GTFS-RT feeds.
    No API key required. Feeds update every ~30 seconds.

    Returns a dict with:
      fetched_at    — ISO timestamp
      vehicle_count — total trains found
      resolved_count — trains with an inferred position
      vehicles      — list of train objects:
          id, trip_id, route_id, lat, lon,
          next_stop (station name), next_stop_arrival (unix ts),
          current_status (STOPPED_AT | IN_TRANSIT_TO | INCOMING_AT),
          feed (which line group)
      errors — any feeds that failed

    Call every 30 seconds for live map updates.
    """
    stops = _load_stops()
    all_vehicles = []
    errors = []

    for label, url in GTFS_RT_FEEDS:
        try:
            resp = requests.get(url, timeout=15)
            resp.raise_for_status()
            feed = gtfs_realtime_pb2.FeedMessage()
            feed.ParseFromString(resp.content)

            trip_next_stops: dict[str, list] = {}
            for entity in feed.entity:
                if entity.HasField("trip_update"):
                    tu = entity.trip_update
                    trip_next_stops[tu.trip.trip_id] = [
                        {"stop_id": stu.stop_id,
                         "arrival": stu.arrival.time if stu.arrival.time else None}
                        for stu in tu.stop_time_update[:3]
                    ]

            for entity in feed.entity:
                if not entity.HasField("vehicle"):
                    continue
                v = entity.vehicle
                next_stops = trip_next_stops.get(v.trip.trip_id, [])
                lat, lon, next_stop_name = _infer_position(next_stops, stops)
                all_vehicles.append({
                    "id": entity.id,
                    "trip_id": v.trip.trip_id,
                    "route_id": v.trip.route_id,
                    "lat": lat,
                    "lon": lon,
                    "next_stop": next_stop_name,
                    "next_stop_arrival": next_stops[0].get("arrival") if next_stops else None,
                    "current_status": v.VehicleStopStatus.Name(v.current_status),
                    "feed": label,
                })
            time.sleep(0.5)
        except Exception as e:
            errors.append({"feed": label, "error": str(e)})

    resolved = sum(1 for v in all_vehicles if v["lat"] is not None)
    output = {
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "vehicle_count": len(all_vehicles),
        "resolved_count": resolved,
        "vehicles": all_vehicles,
        "errors": errors,
    }
    if save:
        _TRAINS_FILE.parent.mkdir(exist_ok=True)
        with open(_TRAINS_FILE, "w") as f:
            json.dump(output, f, indent=2)
        if _DEMO_TRAINS_FILE.parent.exists():
            with open(_DEMO_TRAINS_FILE, "w") as f:
                json.dump(output, f, indent=2)
    return output


def fetch_alerts(save: bool = True) -> dict:
    """
    Fetch active MTA subway service alerts.

    With MTA_API_KEY set: uses the rich camsys JSON endpoint (full alerts).
    Without key: falls back to extracting alert entities from GTFS-RT feeds (sparse).
    Get a free key at https://api.mta.info — set export MTA_API_KEY=your_key

    Returns a dict with:
      fetched_at  — ISO timestamp
      alert_count — number of active alerts
      alerts      — list of alert objects:
          id, header, description,
          affected_routes (list of route_ids e.g. ["A","C","E"]),
          active_periods ([{start, end}] — end=None means ongoing),
          effect, source (camsys | gtfs-rt)

    Call every 60 seconds.
    """
    alerts = []

    if MTA_API_KEY:
        try:
            resp = requests.get(
                CAMSYS_ALERTS_URL,
                headers={"X-Api-Key": MTA_API_KEY},
                timeout=15,
            )
            resp.raise_for_status()
            for entity in resp.json().get("entity", []):
                alert = entity.get("alert", {})
                affected_routes = list({
                    sel.get("route_id") for sel in alert.get("informed_entity", [])
                    if sel.get("route_id")
                })
                alerts.append({
                    "id": entity.get("id"),
                    "header": _get_text(alert.get("header_text", {})),
                    "description": _get_text(alert.get("description_text", {})),
                    "affected_routes": affected_routes,
                    "active_periods": [
                        {"start": p.get("start"), "end": p.get("end")}
                        for p in alert.get("active_period", [])
                    ],
                    "effect": alert.get("effect"),
                    "source": "camsys",
                })
        except Exception as e:
            print(f"camsys alerts failed ({e}), falling back to GTFS-RT")
            alerts = _alerts_from_gtfs_rt()
    else:
        alerts = _alerts_from_gtfs_rt()

    output = {
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "alert_count": len(alerts),
        "alerts": alerts,
    }
    if save:
        _ALERTS_FILE.parent.mkdir(exist_ok=True)
        with open(_ALERTS_FILE, "w") as f:
            json.dump(output, f, indent=2)
        if _DEMO_ALERTS_FILE.parent.exists():
            with open(_DEMO_ALERTS_FILE, "w") as f:
                json.dump(output, f, indent=2)
    return output


# ─────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────

def _get_text(translated: dict) -> str:
    for t in translated.get("translation", []):
        if t.get("language") in ("en", "en-html", None, ""):
            return t.get("text", "").strip()
    return ""


def _alerts_from_gtfs_rt() -> list[dict]:
    alerts = []
    for _, url in GTFS_RT_FEEDS:
        try:
            resp = requests.get(url, timeout=15)
            resp.raise_for_status()
            feed = gtfs_realtime_pb2.FeedMessage()
            feed.ParseFromString(resp.content)
            for entity in feed.entity:
                if not entity.HasField("alert"):
                    continue
                a = entity.alert
                def en(ts):
                    for t in ts.translation:
                        if t.language in ("en", ""):
                            return t.text.strip()
                    return ts.translation[0].text.strip() if ts.translation else ""
                alerts.append({
                    "id": entity.id,
                    "header": en(a.header_text),
                    "description": en(a.description_text),
                    "affected_routes": list({ie.route_id for ie in a.informed_entity if ie.route_id}),
                    "active_periods": [
                        {"start": p.start or None, "end": p.end or None}
                        for p in a.active_period
                    ],
                    "effect": a.Effect.Name(a.effect),
                    "source": "gtfs-rt",
                })
        except Exception:
            pass
    return alerts


# ─────────────────────────────────────────────
# CLI entry point
# ─────────────────────────────────────────────

if __name__ == "__main__":
    print("Fetching live trains ...")
    trains = fetch_trains()
    print(f"  {trains['vehicle_count']} trains, {trains['resolved_count']} with position → {_TRAINS_FILE}")

    print("Fetching service alerts ...")
    alerts = fetch_alerts()
    src = alerts["alerts"][0]["source"] if alerts["alerts"] else "n/a"
    print(f"  {alerts['alert_count']} alerts (source: {src}) → {_ALERTS_FILE}")
