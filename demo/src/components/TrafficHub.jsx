import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  emptySubwayLines,
  emptySubwayStations,
  enrichStationData,
  mtaLinesUrl,
  mtaStationsUrl,
  socrataMtaLinesToGeoJson,
  socrataMtaStationsToGeoJson,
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
  const [subwayLines, setSubwayLines] = useState(emptySubwayLines);
  const [subwayStations, setSubwayStations] = useState(emptySubwayStations);
  const [lineLoadState, setLineLoadState] = useState("loading");
  const [stationLoadState, setStationLoadState] = useState("loading");
  const [ridershipLookup, setRidershipLookup] = useState(null);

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

    async function loadNetworkData() {
      try {
        const now = new Date();
        const isWeekend = [0, 6].includes(now.getDay());
        const hour = now.getHours();

        const [linesResponse, stationsResponse, lookup] = await Promise.all([
          fetch(mtaLinesUrl),
          fetch(mtaStationsUrl),
          loadRidershipLookup(hour, isWeekend).catch(() => null),
        ]);

        if (!linesResponse.ok) {
          throw new Error(`Line file returned ${linesResponse.status}`);
        }

        if (!stationsResponse.ok) {
          throw new Error(`Station file returned ${stationsResponse.status}`);
        }

        const [lineJson, stationJson] = await Promise.all([
          linesResponse.json(),
          stationsResponse.json(),
        ]);
        const lineGeoJson = socrataMtaLinesToGeoJson(lineJson);
        const stationGeoJson = socrataMtaStationsToGeoJson(stationJson, lookup);

        if (isMounted) {
          setSubwayLines(lineGeoJson);
          setSubwayStations(stationGeoJson);
          setRidershipLookup(lookup);
          setLineLoadState("ready");
          setStationLoadState("ready");
        }
      } catch (error) {
        console.error("Unable to load NYC MTA network files", error);

        if (isMounted) {
          setSubwayLines(emptySubwayLines);
          setSubwayStations(emptySubwayStations);
          setLineLoadState("error");
          setStationLoadState("error");
        }
      }
    }

    loadNetworkData();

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
