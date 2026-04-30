import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  applyRidershipLookupToStations,
  emptySubwayLines,
  emptySubwayStations,
  enrichStationData,
  normalizeSubwayRoutes,
  normalizeSubwayStops,
  subwayRoutesUrl,
  subwayStopsUrl,
  venues,
} from "../mockData";
import { loadRidershipLookup } from "../ridershipLookup";
import SidePanel from "./SidePanel";
import TrafficMap from "./TrafficMap";
import VenueSelector from "./VenueSelector";

export default function TrafficHub() {
  const mapRef = useRef(null);
  const [selectedVenueId, setSelectedVenueId] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [timeSinceEvent, setTimeSinceEvent] = useState(0);
  const [baseSubwayStops, setBaseSubwayStops] = useState(emptySubwayStations);
  const [subwayLines, setSubwayLines] = useState(emptySubwayLines);
  const [lineLoadState, setLineLoadState] = useState("loading");
  const [stationLoadState, setStationLoadState] = useState("loading");
  const [ridershipLookup, setRidershipLookup] = useState(null);
  const [ridershipLoadState, setRidershipLoadState] = useState("loading");
  const subwayStations = useMemo(
    () => applyRidershipLookupToStations(baseSubwayStops, ridershipLookup),
    [baseSubwayStops, ridershipLookup],
  );

  const selectedVenue =
    venues.find((venue) => venue.id === selectedVenueId) || null;
  const enrichedStationGeoJson = useMemo(
    () =>
      selectedVenue
        ? enrichStationData(subwayStations, selectedVenue.id, timeSinceEvent)
        : emptySubwayStations,
    [selectedVenue, subwayStations, timeSinceEvent],
  );
  const venueStationGeoJson = useMemo(
    () => ({
      type: "FeatureCollection",
      features: enrichedStationGeoJson.features.filter(
        (feature) => feature.properties.isVenueStation,
      ),
    }),
    [enrichedStationGeoJson],
  );
  const stations = useMemo(() => {
    if (!venueStationGeoJson?.features) {
      return [];
    }

    return venueStationGeoJson.features.map((feature) => feature.properties);
  }, [venueStationGeoJson]);
  const selectedStation =
    stations.find((station) => station.stationId === selectedStationId) ||
    stations[0] ||
    null;

  useEffect(() => {
    let isMounted = true;

    async function loadTrafficHubData() {
      try {
        const now = new Date();
        const isWeekend = [0, 6].includes(now.getDay());
        const hour = now.getHours();
        const [routesResponse, stopsResponse, lookup] = await Promise.all([
          fetch(subwayRoutesUrl),
          fetch(subwayStopsUrl),
          loadRidershipLookup(hour, isWeekend).catch(() => null),
        ]);

        if (!routesResponse.ok) {
          throw new Error(`Subway routes failed to load (${routesResponse.status})`);
        }

        if (!stopsResponse.ok) {
          throw new Error(`Subway stops failed to load (${stopsResponse.status})`);
        }

        const [routesGeoJson, stopsGeoJson] = await Promise.all([
          routesResponse.json(),
          stopsResponse.json(),
        ]);

        if (isMounted) {
          setSubwayLines(normalizeSubwayRoutes(routesGeoJson));
          setBaseSubwayStops(normalizeSubwayStops(stopsGeoJson));
          setLineLoadState("ready");
          setStationLoadState("ready");
          setRidershipLookup(lookup);
          setRidershipLoadState(lookup ? "ready" : "error");
        }
      } catch (error) {
        console.error("Unable to load Traffic Hub data files", error);

        if (isMounted) {
          setSubwayLines(emptySubwayLines);
          setBaseSubwayStops(emptySubwayStations);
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

  function selectVenue(venueId) {
    setSelectedVenueId(venueId || null);
    setSelectedStationId(null);
  }

  function closePanel() {
    setSelectedVenueId(null);
    setSelectedStationId(null);
  }

  return (
    <main className="traffic-shell">
      <TrafficMap
        mapRef={mapRef}
        selectedVenue={selectedVenue}
        selectedStation={selectedStation}
        subwayLines={subwayLines}
        subwayStations={subwayStations}
        venueStations={venueStationGeoJson}
        onSelectVenue={(venue) => selectVenue(venue.id)}
        onSelectStation={(station) => setSelectedStationId(station.stationId)}
      />

      <div className="traffic-map-chrome">
        <Link to="/" className="traffic-back-link">
          Back to TransitVis
        </Link>
        <h1>Traffic Hub</h1>
        <p>City-wide venue monitoring with post-event transit drilldowns.</p>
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
          selectedVenueId={selectedVenueId}
          onSelectVenue={selectVenue}
        />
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
            Station Crowding:
          </span>
          <div>
            <span
              className="legend-dot"
              style={{ backgroundColor: "rgb(255, 69, 58)" }}
            />{" "}
            Heavy
          </div>
          <div>
            <span
              className="legend-dot"
              style={{ backgroundColor: "rgb(255, 193, 7)" }}
            />{" "}
            Moderate
          </div>
          <div>
            <span
              className="legend-dot"
              style={{ backgroundColor: "rgb(52, 211, 153)" }}
            />{" "}
            Light
          </div>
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
