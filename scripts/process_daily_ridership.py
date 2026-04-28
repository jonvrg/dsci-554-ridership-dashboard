"""
Cleans MTA Daily Ridership CSV → outputs processed/daily_ridership.json
Only keeps Subway and Bus columns relevant to the TransitVis dashboard.
"""

import csv
import json
from pathlib import Path

RAW_FILE = Path(__file__).parent.parent / "Data" / "MTA_Daily_Ridership_Data__2020_-_2025_20260427.csv"
OUT_FILE = Path(__file__).parent.parent / "Data" / "processed" / "daily_ridership.json"


def clean_int(val: str) -> int | None:
    cleaned = val.replace(",", "").replace('"', "").strip()
    return int(cleaned) if cleaned else None


def clean_pct(val: str) -> float | None:
    cleaned = val.replace("%", "").replace('"', "").strip()
    return float(cleaned) / 100 if cleaned else None


def parse_date(val: str) -> str:
    # Input: MM/DD/YYYY → output: YYYY-MM-DD
    parts = val.strip().strip('"').split("/")
    return f"{parts[2]}-{parts[0].zfill(2)}-{parts[1].zfill(2)}"


records = []
with open(RAW_FILE, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        records.append({
            "date": parse_date(row["Date"]),
            "subway_ridership": clean_int(row["Subways: Total Estimated Ridership"]),
            "subway_pct_prepandemic": clean_pct(row["Subways: % of Comparable Pre-Pandemic Day"]),
            "bus_ridership": clean_int(row["Buses: Total Estimated Ridership"]),
            "bus_pct_prepandemic": clean_pct(row["Buses: % of Comparable Pre-Pandemic Day"]),
        })

OUT_FILE.parent.mkdir(exist_ok=True)
with open(OUT_FILE, "w") as f:
    json.dump(records, f, indent=2)

print(f"Wrote {len(records)} records to {OUT_FILE}")
print(f"Date range: {records[0]['date']} → {records[-1]['date']}")
print(f"Sample: {records[100]}")
