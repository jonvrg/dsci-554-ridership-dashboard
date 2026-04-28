"""
Fetches MTA Subway Hourly Ridership from Socrata (dataset wujg-7c2s).

Produces two static files used as pre-loaded baselines by the dashboard:
  - hourly_ridership_weekday.json  (sampled from 2024 Tuesdays)
  - hourly_ridership_weekend.json  (sampled from 2024 Saturdays)

WHY STATIC PRE-LOADED DATA?
The Socrata dataset updates daily with the PREVIOUS day's data — it is not
live. Querying it every hour during a session would return the same historical
averages anyway. The dashboard uses these files as the "expected crowding"
baseline for each station at each hour, then shows live train positions on top.

avg_ridership = total riders entering that station complex during that hour
(summed across all fare classes, averaged across sample days).

Paginates with $offset in 1000-row increments as a safety net, though the
grouped query typically returns ~10k rows (well under the 50k cap).

Run: source ../.venv/bin/activate && python3 fetch_hourly_ridership.py
Optional: set SOCRATA_APP_TOKEN env var for higher Socrata rate limits.
"""

import json
import os
import time
from collections import defaultdict
from pathlib import Path

import requests

OUT_DIR = Path(__file__).parent.parent / "Data" / "processed"
BASE_URL = "https://data.ny.gov/resource/wujg-7c2s.json"
APP_TOKEN = os.environ.get("SOCRATA_APP_TOKEN", "")
PAGE_SIZE = 1000

# 2024 samples — most recent full year (~72% of pre-pandemic levels).
# Weekday/weekend patterns differ significantly: weekdays have a sharp AM peak,
# weekends have a flatter curve peaking in the afternoon/evening.
WEEKDAY_DAYS = [
    "2024-01-09",  # Tuesday, January
    "2024-04-09",  # Tuesday, April (after spring break)
    "2024-07-09",  # Tuesday, July
    "2024-10-08",  # Tuesday, October
    "2024-11-12",  # Tuesday, November
]
WEEKEND_DAYS = [
    "2024-01-13",  # Saturday, January
    "2024-04-13",  # Saturday, April
    "2024-07-13",  # Saturday, July
    "2024-10-12",  # Saturday, October
    "2024-11-16",  # Saturday, November
]


def fetch_day_paged(date: str) -> list[dict]:
    """
    Fetches total ridership per station per hour for one day,
    summed across all fare classes server-side via SoQL $group + $sum.
    Paginates with $offset until all rows are retrieved.
    """
    headers = {"X-App-Token": APP_TOKEN} if APP_TOKEN else {}
    base_params = {
        "$select": (
            "station_complex,"
            "date_extract_hh(transit_timestamp) as hour,"
            "sum(ridership) as total_ridership"
        ),
        "$where": (
            f"transit_timestamp >= '{date}T00:00:00' "
            f"AND transit_timestamp < '{date}T23:59:59'"
        ),
        "$group": "station_complex, hour",
        "$limit": PAGE_SIZE,
    }
    all_rows = []
    offset = 0
    while True:
        params = {**base_params, "$offset": offset}
        resp = requests.get(BASE_URL, headers=headers, params=params, timeout=30)
        resp.raise_for_status()
        page = resp.json()
        all_rows.extend(page)
        if len(page) < PAGE_SIZE:
            break
        offset += PAGE_SIZE
        time.sleep(0.3)
    return all_rows


def build_hourly_profile(sample_days: list[str], label: str) -> list[dict]:
    station_hour_samples: dict[tuple, list[float]] = defaultdict(list)
    for date in sample_days:
        print(f"  Fetching {date} ...")
        rows = fetch_day_paged(date)
        print(f"    {len(rows)} station-hour records")
        for row in rows:
            station = row.get("station_complex", "Unknown")
            hour = int(row.get("hour", 0))
            ridership = float(row.get("total_ridership", 0) or 0)
            station_hour_samples[(station, hour)].append(ridership)

    aggregated = [
        {
            "station": station,
            "hour": hour,
            "avg_ridership": round(sum(samples) / len(samples)),
            "sample_days": len(samples),
        }
        for (station, hour), samples in station_hour_samples.items()
    ]
    aggregated.sort(key=lambda r: (r["station"], r["hour"]))
    print(f"  → {len(aggregated)} station-hour records for {label}")
    return aggregated


print("=== Fetching WEEKDAY profile ===")
weekday = build_hourly_profile(WEEKDAY_DAYS, "weekday")
with open(OUT_DIR / "hourly_ridership_weekday.json", "w") as f:
    json.dump(weekday, f, indent=2)

print("\n=== Fetching WEEKEND profile ===")
weekend = build_hourly_profile(WEEKEND_DAYS, "weekend")
with open(OUT_DIR / "hourly_ridership_weekend.json", "w") as f:
    json.dump(weekend, f, indent=2)

print("\nDone.")

# Sanity check: compare weekday vs weekend for Times Sq
def ts_profile(data):
    rows = sorted([r for r in data if "Times Sq" in r["station"]], key=lambda r: r["hour"])
    return rows

wd = ts_profile(weekday)
we = ts_profile(weekend)
if wd and we:
    print(f"\nTimes Sq — weekday vs weekend:")
    print(f"  {'Hour':<6} {'Weekday':>10} {'Weekend':>10}")
    for w, e in zip(wd, we):
        print(f"  {w['hour']:02d}:00  {w['avg_ridership']:>10,}  {e['avg_ridership']:>10,}")
