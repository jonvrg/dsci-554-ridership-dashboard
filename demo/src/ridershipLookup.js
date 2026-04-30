/**
 * Loads real MTA hourly ridership data and provides crowd % lookups per station.
 *
 * avg_ridership = people who swiped/tapped into a station complex during that hour.
 * Normalized to 0-100 against SCALE_MAX so the map colors reflect real crowding:
 *   Heavy (red)    → >85% → needs 4,250+ riders/hr (Times Sq, Grand Central at peak)
 *   Moderate (yellow) → 50-85% → 2,500-4,250 riders/hr (large Manhattan stations)
 *   Light (green)  → <50% → quieter stations and all stations at off-peak hours
 */

const BASE_URL = import.meta.env.BASE_URL;

// Riders/hour that maps to 100% — anything above is capped.
// Chosen so peak hubs show red, mid-tier yellow, quiet stations green.
const SCALE_MAX = 5000;

/**
 * Strip route suffixes and split multi-station complex names into base names.
 * "Times Sq-42 St (N,Q,R,W,S,1,2,3,7)/42 St (A,C,E)"
 *   → ["times sq-42 st", "42 st"]
 */
function extractBaseNames(complexName) {
  return complexName
    .split("/")
    .map((part) => part.replace(/\s*\(.*$/, "").trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Fetch weekday or weekend ridership file, filter to the given hour,
 * and return a lookup map: lowercase_station_base_name → crowd_percent (0-100).
 */
export async function loadRidershipLookup(hour, isWeekend) {
  const filename = isWeekend
    ? "data/hourly_ridership_weekend.json"
    : "data/hourly_ridership_weekday.json";

  const resp = await fetch(`${BASE_URL}${filename}`);
  if (!resp.ok) {
    throw new Error(`Ridership file failed to load (${resp.status})`);
  }

  const records = await resp.json();
  const lookup = {};

  for (const record of records) {
    if (record.hour !== hour) continue;
    const pct = Math.min(100, Math.round((record.avg_ridership / SCALE_MAX) * 100));
    for (const name of extractBaseNames(record.station)) {
      lookup[name] = pct;
    }
  }

  return lookup;
}

/**
 * Look up the crowd percentage for an MTA station name.
 * Returns null if no match found (caller should fall back to synthetic value).
 */
export function getCrowdPercent(mtaStationName, lookup) {
  if (!lookup || !mtaStationName) return null;

  const key = mtaStationName.toLowerCase().trim();

  // Exact match
  if (lookup[key] !== undefined) return lookup[key];

  // Partial match — check if the lookup key is contained in the station name or vice versa
  for (const [lookupKey, value] of Object.entries(lookup)) {
    if (key.includes(lookupKey) || lookupKey.includes(key)) return value;
  }

  return null;
}
