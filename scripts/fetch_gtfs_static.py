"""
Downloads MTA NYC Subway GTFS static feed and extracts:
  - processed/subway_stops.geojson  — station points with name, lat, lon
  - processed/subway_routes.geojson — route line geometries with line color

Run: python3 fetch_gtfs_static.py
No API key required.
"""

import csv
import io
import json
import zipfile
from collections import defaultdict
from pathlib import Path

try:
    import requests
except ImportError:
    raise SystemExit("Install requests: pip3 install requests")

GTFS_URL = "http://web.mta.info/developers/data/nyct/subway/google_transit.zip"
OUT_DIR = Path(__file__).parent.parent / "Data" / "processed"
OUT_DIR.mkdir(exist_ok=True)


def read_csv_from_zip(zf: zipfile.ZipFile, filename: str) -> list[dict]:
    with zf.open(filename) as f:
        return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8")))


print("Downloading GTFS static zip ...")
resp = requests.get(GTFS_URL, timeout=60)
resp.raise_for_status()
print(f"Downloaded {len(resp.content) // 1024} KB")

with zipfile.ZipFile(io.BytesIO(resp.content)) as zf:
    print("Files in zip:", zf.namelist())

    stops = read_csv_from_zip(zf, "stops.txt")
    routes = read_csv_from_zip(zf, "routes.txt")
    shapes = read_csv_from_zip(zf, "shapes.txt")
    trips = read_csv_from_zip(zf, "trips.txt")

# --- subway_stops.geojson ---
# Use parent stations only (location_type == "1") to avoid duplicate entries per platform
stop_features = []
for s in stops:
    if s.get("location_type") == "1":
        stop_features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [float(s["stop_lon"]), float(s["stop_lat"])],
            },
            "properties": {
                "stop_id": s["stop_id"],
                "name": s["stop_name"],
            },
        })

stops_geojson = {"type": "FeatureCollection", "features": stop_features}
with open(OUT_DIR / "subway_stops.geojson", "w") as f:
    json.dump(stops_geojson, f)
print(f"Wrote {len(stop_features)} stops → subway_stops.geojson")

# --- subway_routes.geojson ---
# Map shape_id → ordered list of coordinates
shape_coords: dict[str, list] = defaultdict(list)
for pt in shapes:
    shape_coords[pt["shape_id"]].append((
        int(pt["shape_pt_sequence"]),
        float(pt["shape_pt_lon"]),
        float(pt["shape_pt_lat"]),
    ))
for sid in shape_coords:
    shape_coords[sid].sort(key=lambda x: x[0])

# Map route_id → color and short name
route_meta = {r["route_id"]: r for r in routes}

# Map shape_id → route_id via trips (one trip per shape is enough)
shape_to_route: dict[str, str] = {}
for t in trips:
    shape_to_route.setdefault(t["shape_id"], t["route_id"])

route_features = []
for shape_id, pts in shape_coords.items():
    route_id = shape_to_route.get(shape_id, "")
    meta = route_meta.get(route_id, {})
    color = "#" + meta.get("route_color", "888888")
    coords = [[lon, lat] for _, lon, lat in pts]
    route_features.append({
        "type": "Feature",
        "geometry": {"type": "LineString", "coordinates": coords},
        "properties": {
            "shape_id": shape_id,
            "route_id": route_id,
            "route_short_name": meta.get("route_short_name", route_id),
            "route_color": color,
        },
    })

routes_geojson = {"type": "FeatureCollection", "features": route_features}
with open(OUT_DIR / "subway_routes.geojson", "w") as f:
    json.dump(routes_geojson, f)
print(f"Wrote {len(route_features)} route shapes → subway_routes.geojson")
