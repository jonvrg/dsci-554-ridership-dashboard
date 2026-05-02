import { useEffect, useMemo, useRef, useState } from "react";
import {
  applyRidershipLookupToStations,
  emptySubwayLines,
  emptySubwayStations,
  enrichStationData,
  normalizeSubwayRoutes,
  normalizeSubwayStops,
  subwayRoutesUrl,
  subwayStopsUrl,
} from "../mockData";
import { dailyRidershipUrl, venuesUrl } from "../dataUrls";
import { loadRidershipLookup } from "../ridershipLookup";
import AlertsIndicator from "./AlertsIndicator";
import SidePanel from "./SidePanel";
import TrafficMap from "./TrafficMap";
import VenueSelector from "./VenueSelector";

export default function TrafficHub() {
  const mapRef = useRef(null);

  /*
   * Define top-level UI state lives here so map clicks, dropdown selection, chart
   * clicks, and the side panel all stay synchronized around one selected venue
   * and station.
   */
  const [selectedVenueId, setSelectedVenueId] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [timeSinceEvent, setTimeSinceEvent] = useState(0);
  const [stationDisplayLimit, setStationDisplayLimit] = useState("5");
  const [venues, setVenues] = useState([]);

  const [baseSubwayStops, setBaseSubwayStops] = useState(emptySubwayStations);
  const [subwayLines, setSubwayLines] = useState(emptySubwayLines);
  const [lineLoadState, setLineLoadState] = useState("loading");
  const [stationLoadState, setStationLoadState] = useState("loading");
  const [ridershipLookup, setRidershipLookup] = useState(null);
  const [ridershipLoadState, setRidershipLoadState] = useState("loading");
  const [dailyAvgRiders, setDailyAvgRiders] = useState(null);

  /*
   * Normalize raw station GeoJSON into the shared station contract used by both
   * Deck.gl and the analytics panel. Ridership lookup values become each
   * station's baseline display crowding.
   */
  const subwayStations = useMemo(
    () => applyRidershipLookupToStations(baseSubwayStops, ridershipLookup),
    [baseSubwayStops, ridershipLookup],
  );

  const selectedVenue =
    venues.find((venue) => venue.id === selectedVenueId) || null;

  /*
   * Injects venue-relative walk time, wait time, crowding,
   * and total commute values based on the selected venue and time slider.
   */
  const enrichedStationGeoJson = useMemo(
    () =>
      selectedVenue
        ? enrichStationData(subwayStations, selectedVenue, timeSinceEvent)
        : emptySubwayStations,
    [selectedVenue, subwayStations, timeSinceEvent],
  );

  /*
   * Keep a full analysis set for the side panel, then derive a display-limited
   * set for the map so the selected venue does not become visually overloaded.
   */
  const venueStationGeoJson = useMemo(
    () => ({
      type: "FeatureCollection",
      features: enrichedStationGeoJson.features.filter(
        (feature) => feature.properties.isVenueStation,
      ),
    }),
    [enrichedStationGeoJson],
  );

  const visibleVenueStationGeoJson = useMemo(() => {
    const sortedFeatures = [...venueStationGeoJson.features].sort(
      (a, b) =>
        a.properties.totalCommuteTime - b.properties.totalCommuteTime,
    );

    const limitedFeatures =
      stationDisplayLimit === "all"
        ? sortedFeatures
        : sortedFeatures.slice(0, Number(stationDisplayLimit));

    return {
      type: "FeatureCollection",
      features: limitedFeatures,
    };
  }, [venueStationGeoJson, stationDisplayLimit]);

  const stations = useMemo(() => {
    if (!venueStationGeoJson?.features) {
      return [];
    }

    return venueStationGeoJson.features.map((feature) => feature.properties);
  }, [venueStationGeoJson]);

  const fastestStation = useMemo(() => {
    if (!stations.length) {
      return null;
    }

    return [...stations].sort(
      (a, b) => a.totalCommuteTime - b.totalCommuteTime,
    )[0];
  }, [stations]);

  const selectedStation =
    stations.find((station) => station.stationId === selectedStationId) ||
    fastestStation ||
    null;

  /*
   * Load the local transit network, local venues, ridership lookup, and daily
   * ridership summary in one startup pass. Each fetch feeds a different layer of
   * the dashboard, so the load-state copy can report partial failures clearly.
   */
  useEffect(() => {
    let isMounted = true;

    async function loadTrafficHubData() {
      try {
        const now = new Date();
        const isWeekend = [0, 6].includes(now.getDay());
        const hour = now.getHours();

        const [
          routesResponse,
          stopsResponse,
          venuesResponse,
          lookup,
          dailyResp,
        ] = await Promise.all([
          fetch(subwayRoutesUrl),
          fetch(subwayStopsUrl),
          fetch(venuesUrl),
          loadRidershipLookup(hour, isWeekend).catch(() => null),
          fetch(dailyRidershipUrl).catch(() => null),
        ]);

        if (!routesResponse.ok) {
          throw new Error(
            `Subway routes failed to load (${routesResponse.status})`,
          );
        }

        if (!stopsResponse.ok) {
          throw new Error(
            `Subway stops failed to load (${stopsResponse.status})`,
          );
        }

        if (!venuesResponse.ok) {
          throw new Error(`Venues failed to load (${venuesResponse.status})`);
        }

        const [routesGeoJson, stopsGeoJson, venuesGeoJson] = await Promise.all([
          routesResponse.json(),
          stopsResponse.json(),
          venuesResponse.json(),
        ]);
        const parsedVenues = (venuesGeoJson.features || [])
          .map((feature) => ({
            id: feature.properties.id,
            name: feature.properties.name,
            shortName: feature.properties.shortName,
            context: feature.properties.context,
            longitude: feature.geometry.coordinates[0],
            latitude: feature.geometry.coordinates[1],
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        let avgRiders = null;
        if (dailyResp?.ok) {
          const dailyRecords = await dailyResp.json();
          const records2024 = dailyRecords.filter((r) => r.date?.startsWith("2024"));
          if (records2024.length > 0) {
            avgRiders = Math.round(
              records2024.reduce((sum, r) => sum + r.subway_ridership, 0) / records2024.length,
            );
          }
        }

        if (isMounted) {
          setSubwayLines(normalizeSubwayRoutes(routesGeoJson));
          setBaseSubwayStops(normalizeSubwayStops(stopsGeoJson));
          setVenues(parsedVenues);
          setLineLoadState("ready");
          setStationLoadState("ready");
          setRidershipLookup(lookup);
          setRidershipLoadState(lookup ? "ready" : "error");
          setDailyAvgRiders(avgRiders);
        }
      } catch (error) {
        console.error("Unable to load Traffic Hub data files", error);

        if (isMounted) {
          setSubwayLines(emptySubwayLines);
          setBaseSubwayStops(emptySubwayStations);
          setVenues([]);
          setLineLoadState("error");
          setStationLoadState("error");
          setRidershipLoadState("error");
        }
      }
    }

    loadTrafficHubData();

    return () => {
      isMounted = false;
    };
  }, []);

  /*
   * Venue changes reset dependent station state so dropdown selection and map
   * icon clicks behave identically.
   */
  function selectVenue(venueId) {
    setSelectedVenueId(venueId || null);
    setSelectedStationId(null);
    setStationDisplayLimit("5");
  }

  function closePanel() {
    setSelectedVenueId(null);
    setSelectedStationId(null);
  }

  /*
   * TrafficHub only orchestrates data and state. The map, controls, alerts, and
   * side panel are split into focused components below.
   */
  return (
    <main className="traffic-shell">
      <TrafficMap
        mapRef={mapRef}
        selectedVenue={selectedVenue}
        selectedStation={selectedStation}
        subwayLines={subwayLines}
        subwayStations={subwayStations}
        venueStations={visibleVenueStationGeoJson}
        venues={venues}
        onSelectVenue={(venue) => selectVenue(venue.id)}
        onSelectStation={(station) => setSelectedStationId(station.stationId)}
      />

      <AlertsIndicator />

      <div className="traffic-map-chrome">
        <h1>Traffic Hub</h1>
        <p>NYC Post-Event Transit Monitoring</p>
        {dailyAvgRiders && (
          <p className="traffic-data-status is-ready">
            {(dailyAvgRiders / 1_000_000).toFixed(2)}M avg daily subway riders (2024)
          </p>
        )}

        <p className={`traffic-data-status is-${stationLoadState}`}>
          {lineLoadState === "ready" && stationLoadState === "ready"
            ? `${subwayLines.features.length} MTA lines and ${subwayStations.features.length} stations loaded`
            : lineLoadState === "error" || stationLoadState === "error"
              ? "MTA network files failed to load"
              : "Loading MTA network..."}
        </p>

        <p className={`traffic-data-status is-${ridershipLoadState}`}>
          {ridershipLoadState === "ready"
            ? `${Object.keys(ridershipLookup || {}).length} hourly ridership station profiles loaded`
            : ridershipLoadState === "error"
              ? "Using fallback station crowding; ridership file did not load"
              : "Loading hourly ridership..."}
        </p>

        <VenueSelector
          venues={venues}
          selectedVenueId={selectedVenueId}
          onSelectVenue={selectVenue}
        />

        {selectedVenue && (
          <div className="traffic-venue-selector">
            <label
              htmlFor="station-display-limit"
              className="traffic-slider-label"
            >
              Show Stations...
            </label>
            <select
              id="station-display-limit"
              className="form-select form-select-sm traffic-venue-select"
              value={stationDisplayLimit}
              onChange={(event) => setStationDisplayLimit(event.target.value)}
            >
              <option value="5">Top 5 fastest</option>
              <option value="10">Top 10 fastest</option>
              <option value="all">Show all</option>
            </select>
          </div>
        )}
      </div>

      <div className="traffic-map-legend d-flex flex-wrap gap-3 align-items-center">
        <div className="legend-group">
          <span
            className="legend-dot"
            style={{ backgroundColor: "rgb(168, 85, 247)" }}
          />{" "}
          Venue
        </div>

        <div className="legend-group">
          <span
            className="legend-dash"
            style={{
              display: "inline-block",
              width: "16px",
              height: "4px",
              backgroundColor: "#38bdf8",
              verticalAlign: "middle",
              marginRight: "6px",
            }}
          />{" "}
          Subway Line
        </div>

        <div className="legend-group border-start border-secondary ps-3 ms-1 d-flex gap-3">
          <span
            className="small text-uppercase"
            style={{ color: "#ffffff", letterSpacing: "0.5px" }}
          >
            Walk + Wait Time:
          </span>

          <div>
            <span
              className="legend-dot"
              style={{ backgroundColor: "rgb(52, 211, 153)" }}
            />{" "}
            &lt;=15 min
          </div>

          <div>
            <span
              className="legend-dot"
              style={{ backgroundColor: "rgb(255, 193, 7)" }}
            />{" "}
            16-25 min
          </div>

          <div>
            <span
              className="legend-dot"
              style={{ backgroundColor: "rgb(255, 69, 58)" }}
            />{" "}
            25+ min
          </div>
        </div>

        <div className="legend-group border-start border-secondary ps-3 ms-1">
          <span
            className="legend-dot"
            style={{ backgroundColor: "rgb(34, 211, 238)" }}
          />{" "}
          Fastest station
        </div>

        <div className="legend-group border-start border-secondary ps-3 ms-1">
          Taller column = higher crowd density
        </div>
      </div>

      <SidePanel
        selectedVenue={selectedVenue}
        selectedStation={selectedStation}
        stations={stations}
        timeSinceEvent={timeSinceEvent}
        onTimeChange={setTimeSinceEvent}
        onSelectStation={(station) => setSelectedStationId(station.stationId)}
        onClose={closePanel}
      />
    </main>
  );
}
