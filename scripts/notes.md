# TransitVis — Data Ingestion Notes

## Project Overview
DSCI 554 (Data Visualization) final project at USC.
**Scope: NYC subway and bus only** (originally planned as multi-city; narrowed for feasibility).

Interactive dashboard showing:
- Live train positions on a Mapbox map
- Expected crowding at each station by hour (weekday vs weekend)
- Daily ridership trends and KPI cards
- Service alerts for disrupted lines

**Tech stack:** React + Bootstrap, Mapbox (react-map-gl), Deck.gl (heatmaps), D3 for charts

**Team:**
- Sam Kartiganer — Abstract, Introduction, data ingestion (this folder)
- Brandon Lequang — Data section of paper
- Jonathan Vergonio — Design/Implementation, Figma wireframe, Overleaf formatting
- Kevin Bui — Related Work, Conclusion, References

**GitHub:** https://github.com/DSCI-554/project-team-20
**Overleaf:** https://www.overleaf.com/8691982658skyvfzmgvkxj#2781a8

---

## Architecture Decision: Static vs Live Hourly Ridership

The Socrata hourly ridership dataset updates **daily with the previous day's data** —
it is NOT a live feed. Querying it every hour during a session would return the same
historical averages. Therefore:

- **Hourly crowding estimates** → pre-loaded static JSON files (weekday + weekend)
- **Live train positions** → GTFS-RT protobuf feeds polled every 30 seconds
- **Service alerts** → camsys JSON endpoint (needs API key) or GTFS-RT fallback, polled every 60s

The frontend picks the right static file based on day-of-week, filters by current hour,
and overlays live trains from the real-time feed.

---

## Data Sources

### 1. MTA Daily Ridership (CSV — manually downloaded)
- **File:** `Data/MTA_Daily_Ridership_Data__2020_-_2025_20260427.csv`
- **Coverage:** March 2020 – January 2025, one row per day
- **We use:** Date, Subway ridership, Subway % of pre-pandemic, Bus ridership, Bus % of pre-pandemic
- **Script:** `process_daily_ridership.py` → `Data/processed/daily_ridership.json`

### 2. MTA Subway Hourly Ridership (Socrata API — dataset wujg-7c2s)
- **Coverage:** 2020–2024, hourly counts per station complex
- **Key detail:** Each raw row is one fare class at one station for one hour.
  Must SUM across fare classes to get total station ridership.
- **We sample:** 5 Tuesdays + 5 Saturdays from 2024 (~72% of pre-pandemic levels)
- **Pagination:** Uses `$offset` in 1000-row increments + server-side `$group/$sum`
  (grouped result ~10k rows/day, well under 50k cap)
- **Script:** `fetch_hourly_ridership.py` → two files:
  - `Data/processed/hourly_ridership_weekday.json`
  - `Data/processed/hourly_ridership_weekend.json`

### 3. MTA GTFS Static Feed (no auth required)
- **Source:** `http://web.mta.info/developers/data/nyct/subway/google_transit.zip`
- **Script:** `fetch_gtfs_static.py` → `subway_stops.geojson`, `subway_routes.geojson`

### 4. MTA GTFS-Realtime Train Positions (no auth required)
- **8 protobuf feeds**, one per line group (1234567S, ACE, BDFM, G, JZ, NQRW, L, SIR)
- **Position inference:** MTA doesn't broadcast GPS for underground trains.
  Position is inferred from next scheduled stop in TripUpdate → looked up in stops.txt.
  ~93% of trains resolve to a position.
- **Function:** `fetch_trains()` in `realtime.py`

### 5. MTA Service Alerts
- **Best:** `https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/camsys/subway-alerts.json`
  — requires free API key from https://api.mta.info → set `export MTA_API_KEY=your_key`
- **Fallback (no key):** sparse alert entities from GTFS-RT protobuf feeds
- **Function:** `fetch_alerts()` in `realtime.py`

---

## Output Files (all in Data/processed/)

| File | Description | Rows | Refresh |
|------|-------------|------|---------|
| `daily_ridership.json` | Daily subway + bus totals 2020–2025 | 1,776 | Static |
| `hourly_ridership_weekday.json` | Avg hourly entries per station, Tuesdays 2024 | ~10,267 | Static |
| `hourly_ridership_weekend.json` | Avg hourly entries per station, Saturdays 2024 | ~10,267 | Static |
| `subway_stops.geojson` | 496 parent station points with lat/lon | 496 | Static |
| `subway_routes.geojson` | 252 route shapes with line colors | 252 | Static |
| `realtime_trains.json` | Live train positions + next stop ETAs | ~500 | Every 30s |
| `service_alerts.json` | Active service disruptions | varies | Every 60s |

---

## Scripts

| Script | Purpose | Run |
|--------|---------|-----|
| `process_daily_ridership.py` | Clean daily ridership CSV | Once |
| `fetch_gtfs_static.py` | Download route/station geometry | Once |
| `fetch_hourly_ridership.py` | Build weekday + weekend crowding profiles | Once |
| `realtime.py` | **Live trains + alerts** (importable module + CLI) | Every 30–60s |

For real-time usage, see `README.md` in this folder.

---

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install requests gtfs-realtime-bindings
```

---

## Status
- [x] Daily ridership CSV downloaded and processed (1,776 records, 2020-03-01 → 2025-01-09)
- [x] GTFS static downloaded (496 stops, 252 route shapes)
- [x] Hourly ridership fetched — weekday + weekend profiles from 2024 (~72% of pre-pandemic)
- [x] `realtime.py` — importable module with `fetch_trains()` and `fetch_alerts()`
- [ ] MTA_API_KEY — get free key at https://api.mta.info for full service alerts

## Known Issues
- Service alerts are sparse without an API key (falls back to GTFS-RT protobuf, which rarely has alerts)
- GTFS route shapes have duplicates per direction (252 shapes, not 252 unique lines)
- ~7% of trains have no resolvable position (special service / edge cases in SIR)
- Ridership data is ~72% of pre-pandemic — hybrid work has permanently shifted weekday patterns
