import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useState } from "react";

/*
 * Small reusable KPI tile used by the selected-station detail card.
 */
function MetricTile({ label, value }) {
  return (
    <div className="traffic-metric-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

/*
 * Shows metrics for the station currently selected from the map or chart. If no
 * explicit station has been clicked, TrafficHub passes the fastest station as
 * the default focus.
 */
function StationDetail({ station }) {
  if (!station) {
    return (
      <div className="traffic-card traffic-empty-state">
        <p className="traffic-eyebrow">Station focus</p>
        <h2>Select a highlighted station</h2>
        <p>Venue station metrics appear here after a venue is selected.</p>
      </div>
    );
  }

  return (
    <div className="traffic-card">
      <div className="d-flex align-items-start justify-content-between gap-3">
        <div>
          <p className="traffic-eyebrow">Selected station</p>
          <h2>{station.name}</h2>
        </div>
        <span className="traffic-status-pill">
          {station.crowdPercentage > 85
            ? "Heavy"
            : station.crowdPercentage >= 50
              ? "Moderate"
              : "Open"}
        </span>
      </div>

      <div className="traffic-metric-grid">
        <MetricTile label="Walk" value={`${station.walkTime} min`} />
        <MetricTile label="Wait" value={`${station.waitTimeMins} min`} />
        <MetricTile label="Crowd" value={`${station.crowdPercentage}%`} />
        <MetricTile label="Total" value={`${station.totalCommuteTime} min`} />
      </div>
      {station.crowdSource && (
        <p className="traffic-control-copy mb-0 mt-3">
          Crowd source: {station.crowdSource}
          {station.hourlyCrowdPercentage !== null &&
          station.hourlyCrowdPercentage !== undefined
            ? ` (${station.hourlyCrowdPercentage}% hourly baseline)`
            : ""}
        </p>
      )}
    </div>
  );
}

/*
 * Comparative stacked bar chart for nearby stations. The chart sorts by total
 * commute time and supports clicking either bar segment to sync the selected
 * station back to the side panel and map halo.
 */
function CommuteChart({ stations, timeSinceEvent, onSelectStation }) {
  const [stationLimit, setStationLimit] = useState(5);
  const chartStations = [...stations]
    .sort((a, b) => a.totalCommuteTime - b.totalCommuteTime)
    .slice(0, stationLimit)
    .map((station, index) => ({
      ...station,
      rank: index + 1,
      shortName: `#${index + 1} ${
        station.name.length > 14
          ? station.name.slice(0, 14) + "..."
          : station.name
      }`,
    }));

  /*
   * Recharts passes the clicked station datum into the bar handler, which keeps
   * the chart interaction aligned with the map click behavior.
   */
  function handleBarClick(data) {
    if (data?.stationId) {
      onSelectStation(data);
    }
  }

  return (
    <div className="traffic-card traffic-chart-card">
      <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
        <div>
          <p className="traffic-eyebrow">Comparative analysis</p>
          <h2>Fastest nearby stations</h2>
          <p className="traffic-control-copy mb-0">
            Sorted by current total time at {timeSinceEvent} min after event end.
          </p>
        </div>

        <select
          className="form-select form-select-sm traffic-venue-select"
          style={{ width: "115px", fontSize: "0.8rem" }}
          value={stationLimit}
          onChange={(e) => setStationLimit(Number(e.target.value))}
        >
          <option value={5}>Top 5</option>
          <option value={10}>Top 10</option>
        </select>
      </div>

      <div className="traffic-chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartStations} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#263244" vertical={false} />
            <XAxis
              dataKey="shortName"
              tick={{ fill: "#b7c2d4", fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: "#334155" }}
              interval={0}
              height={58}
              angle={-18}
              textAnchor="end"
            />
            <YAxis
              label={{
                value: "Minutes",
                angle: -90,
                position: "insideLeft",
                fill: "#b7c2d4",
              }}
              tick={{ fill: "#b7c2d4", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "#334155" }}
            />
            <Tooltip
              contentStyle={{
                background: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#f8fafc",
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
            />
            <Legend wrapperStyle={{ color: "#cbd5e1" }} />
            <Bar
              dataKey="walkTime"
              name="Walk time"
              stackId="commute"
              fill="#38bdf8"
              cursor="pointer"
              onClick={handleBarClick}
            />
            <Bar
              dataKey="waitTimeMins"
              name="Wait time"
              stackId="commute"
              fill="#f59e0b"
              cursor="pointer"
              onClick={handleBarClick}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function SidePanel({
  selectedVenue,
  selectedStation,
  stations,
  timeSinceEvent,
  onTimeChange,
  onSelectStation,
  onClose,
}) {
  /*
   * The side panel is hidden until a venue is selected. Once open, it owns the
   * drilldown controls and analytics while TrafficHub keeps the actual state.
   */
  return (
    <aside className={`traffic-side-panel ${selectedVenue ? "is-open" : ""}`}>
      {selectedVenue && (
        <div className="traffic-side-panel-inner">
          <div className="traffic-panel-header">
            <div>
              <p className="traffic-eyebrow">Venue drilldown</p>
              <h1>{selectedVenue.name}</h1>
              <p>{selectedVenue.context}</p>
            </div>
            <button className="traffic-close-btn" type="button" onClick={onClose}>
              Close
            </button>
          </div>

          <section className="traffic-control-panel">
            <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
              <div>
                <label htmlFor="time-since-event" className="traffic-slider-label">
                  Time Since Event Ended (Minutes)
                </label>
                <p className="traffic-control-copy mb-0">
                  Slide through the dispersal curve for this venue.
                </p>
              </div>
              <div className="traffic-time-readout">{timeSinceEvent} min</div>
            </div>

            <input
              id="time-since-event"
              className="form-range traffic-range"
              type="range"
              min="0"
              max="120"
              step="5"
              value={timeSinceEvent}
              onChange={(event) => onTimeChange(Number(event.target.value))}
            />
          </section>

          <div className="traffic-analytics-stack">
            <StationDetail station={selectedStation} />
            <CommuteChart
              stations={stations}
              timeSinceEvent={timeSinceEvent}
              onSelectStation={onSelectStation}
            />
          </div>
        </div>
      )}
    </aside>
  );
}
