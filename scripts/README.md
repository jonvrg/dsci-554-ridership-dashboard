# TransitVis — Data Scripts

Scripts for ingesting and refreshing all data used by the TransitVis NYC subway dashboard.

## Setup

```bash
# From the project root (ProgectStuff/)
python3 -m venv .venv
source .venv/bin/activate
pip install requests gtfs-realtime-bindings
```

---

## Static Data (run once, commit the output)

These scripts produce pre-loaded files used as baselines in the dashboard.
Re-run them if you want to refresh with more recent data.

### `process_daily_ridership.py`
Cleans the downloaded MTA Daily Ridership CSV → `Data/processed/daily_ridership.json`
```bash
python3 scripts/process_daily_ridership.py
```
**Input:** `Data/MTA_Daily_Ridership_Data__2020_-_2025_20260427.csv` (manually downloaded)
**Output fields:** `date`, `subway_ridership`, `subway_pct_prepandemic`, `bus_ridership`, `bus_pct_prepandemic`
**Used for:** trend line charts, KPI cards

---

### `fetch_gtfs_static.py`
Downloads MTA GTFS static feed → station points + route geometries for Mapbox
```bash
python3 scripts/fetch_gtfs_static.py
```
**Output:**
- `Data/processed/subway_stops.geojson` — 496 parent stations with lat/lon
- `Data/processed/subway_routes.geojson` — 252 route shapes with line colors
**Used for:** drawing subway lines and station dots on the Mapbox map

---

### `fetch_hourly_ridership.py`
Queries Socrata API for hourly ridership per station, averaged across 2024 sample days.
Produces **two files** — weekday and weekend patterns differ significantly.
```bash
python3 scripts/fetch_hourly_ridership.py
```
**Output:**
- `Data/processed/hourly_ridership_weekday.json` — typical Tuesday profile
- `Data/processed/hourly_ridership_weekend.json` — typical Saturday profile

**Output fields per record:** `station`, `hour` (0–23), `avg_ridership`, `sample_days`

**What `avg_ridership` means:** the number of people who swiped/tapped into that
station during that hour on a typical day. Use this to show crowding estimates.

**Why pre-loaded, not live?** The Socrata dataset updates daily with *yesterday's*
data — it is not a live feed. Querying it every hour during a session would return
the same historical averages. Use the static files as the expected-crowding baseline,
and show live train positions (from `realtime.py`) on top.

**Dashboard logic:**
```js
const isWeekend = [0, 6].includes(new Date().getDay());
const file = isWeekend ? 'hourly_ridership_weekend.json' : 'hourly_ridership_weekday.json';
const currentHour = new Date().getHours();
// filter records where record.hour === currentHour
```

---

## Live Data (call on a schedule)

### `realtime.py`
Module with two callable functions for live MTA data. No API key needed for trains.

#### Run from CLI (updates both output files):
```bash
python3 scripts/realtime.py
```

#### Import and call from your app:
```python
from scripts.realtime import fetch_trains, fetch_alerts

trains = fetch_trains()   # call every 30 seconds
alerts = fetch_alerts()   # call every 60 seconds
```

---

#### `fetch_trains(save=True) → dict`
Fetches live train positions from all 8 MTA GTFS-RT protobuf feeds.
**No API key required.** Feeds update every ~30 seconds.

```python
result = fetch_trains()
# result = {
#   "fetched_at": "2024-10-08T14:32:00Z",
#   "vehicle_count": 509,
#   "resolved_count": 472,
#   "vehicles": [
#     {
#       "id": "000002",
#       "route_id": "1",
#       "lat": 40.707513,
#       "lon": -74.013783,
#       "next_stop": "Rector St",
#       "next_stop_arrival": 1728397920,   # unix timestamp
#       "current_status": "STOPPED_AT",    # STOPPED_AT | IN_TRANSIT_TO | INCOMING_AT
#       "feed": "1234567S"
#     }, ...
#   ],
#   "errors": []   # any feeds that failed to fetch
# }
```

**How position works:** MTA subway trains don't broadcast GPS (underground).
Position is inferred from the train's next scheduled stop in the TripUpdate,
looked up against GTFS static stops. ~93% of trains resolve to a position.

**Output file:** `Data/processed/realtime_trains.json`

---

#### `fetch_alerts(save=True) → dict`
Fetches active service alerts. Two modes depending on whether `MTA_API_KEY` is set.

```python
result = fetch_alerts()
# result = {
#   "fetched_at": "2024-10-08T14:32:00Z",
#   "alert_count": 5,
#   "alerts": [
#     {
#       "id": "lmm:planned_work:...",
#       "header": "No A trains between Howard Beach and Far Rockaway",
#       "description": "Due to track maintenance...",
#       "affected_routes": ["A"],
#       "active_periods": [{"start": 1728360000, "end": 1728406800}],
#       "effect": "NO_SERVICE",
#       "source": "camsys"   # or "gtfs-rt" if no API key
#     }, ...
#   ]
# }
```

**Getting full alerts (recommended):**
1. Register free at https://api.mta.info (click Sign Up)
2. `export MTA_API_KEY=your_key_here`
3. Re-run — alerts now come from the full camsys endpoint

**Without API key:** falls back to extracting whatever alert entities exist in
the GTFS-RT protobuf feeds. These are sparse (may miss many active alerts).

**Output file:** `Data/processed/service_alerts.json`

---

## Output Files Summary

| File | Description | Refresh |
|------|-------------|---------|
| `daily_ridership.json` | Daily subway + bus totals 2020–2025 | Static |
| `hourly_ridership_weekday.json` | Avg hourly entries per station, weekdays | Static |
| `hourly_ridership_weekend.json` | Avg hourly entries per station, weekends | Static |
| `subway_stops.geojson` | 496 station points with lat/lon | Static |
| `subway_routes.geojson` | 252 route shapes with line colors | Static |
| `realtime_trains.json` | Live train positions + next stop ETAs | Every 30s |
| `service_alerts.json` | Active service disruptions | Every 60s |
