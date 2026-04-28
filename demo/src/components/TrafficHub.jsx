import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import DeckGL from "@deck.gl/react";
import { GeoJsonLayer, ScatterplotLayer } from "@deck.gl/layers";
import Map from "react-map-gl/mapbox";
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

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

const macroViewState = {
  latitude: 40.758,
  longitude: -73.9855,
  zoom: 11,
  pitch: 45,
  bearing: 18,
};

const walkingRadii = [
  { id: "walk-5", minutes: 5, radiusMeters: 400, color: [36, 195, 255, 46] },
  { id: "walk-10", minutes: 10, radiusMeters: 800, color: [126, 87, 255, 35] },
  { id: "walk-15", minutes: 15, radiusMeters: 1200, color: [255, 193, 7, 24] },
];

function getCrowdColor(crowdPercentage) {
  if (crowdPercentage > 85) {
    return [255, 69, 58, 235];
  }

  if (crowdPercentage >= 50) {
    return [255, 193, 7, 230];
  }

  return [52, 211, 153, 230];
}

function add3dBuildings(map) {
  const layers = map.getStyle()?.layers || [];
  const labelLayer = layers.find(
    (layer) => layer.type === "symbol" && layer.layout?.["text-field"],
  );

  if (map.getLayer("traffic-hub-3d-buildings")) {
    return;
  }

  map.addLayer(
    {
      id: "traffic-hub-3d-buildings",
      source: "composite",
      "source-layer": "building",
      filter: ["==", "extrude", "true"],
      type: "fill-extrusion",
      minzoom: 14,
      paint: {
        "fill-extrusion-color": "#1f2937",
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14,
          0,
          15.05,
          ["get", "height"],
        ],
        "fill-extrusion-base": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14,
          0,
          15.05,
          ["get", "min_height"],
        ],
        "fill-extrusion-opacity": 0.58,
      },
    },
    labelLayer?.id,
  );
}

function getMapboxMap(mapRef) {
  const map = mapRef.current?.getMap?.() || mapRef.current;

  return map?.flyTo ? map : null;
}

function flyMapboxCamera(map, targetVenue) {
  if (!map?.flyTo) {
    return;
  }

  if (targetVenue) {
    const panelOffset =
      typeof window === "undefined" ? -260 : Math.round(window.innerWidth * -0.2);

    map.flyTo({
      center: [targetVenue.longitude, targetVenue.latitude],
      zoom: 15.5,
      pitch: 60,
      bearing: 20,
      offset: [panelOffset, 0],
      duration: 2000,
      essential: true,
    });
    return;
  }

  map.flyTo({
    center: [macroViewState.longitude, macroViewState.latitude],
    zoom: macroViewState.zoom,
    pitch: macroViewState.pitch,
    bearing: macroViewState.bearing,
    offset: [0, 0],
    duration: 2000,
    essential: true,
  });
}

function MetricTile({ label, value }) {
  return (
    <div className="traffic-metric-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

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
    </div>
  );
}

function TrafficMap({
  mapRef,
  selectedVenue,
  selectedStation,
  subwayLines,
  subwayStations,
  venueStations,
  onMapReady,
  onSelectVenue,
  onSelectStation,
}) {
  const layers = useMemo(() => {
    const macroLayers = [
      new GeoJsonLayer({
        id: "macro-subway-lines",
        data: subwayLines,
        getLineColor: (feature) => [...feature.properties.color, 210],
        getLineWidth: 7,
        lineWidthMinPixels: 3,
        lineWidthMaxPixels: 9,
        pickable: false,
      }),
      new GeoJsonLayer({
        id: "macro-stations",
        data: subwayStations,
        pointRadiusUnits: "meters",
        getPointRadius: 60,
        getFillColor: (feature) => {
          const crowdPercentage = feature.properties.displayCrowdPercentage || 38;

          return getCrowdColor(crowdPercentage).map((value, index) =>
            index === 3 ? 150 : value,
          );
        },
        getLineColor: [15, 23, 42, 220],
        lineWidthMinPixels: 1,
        stroked: true,
        filled: true,
        pickable: false,
      }),
      new ScatterplotLayer({
        id: "venue-icons",
        data: venues,
        getPosition: (d) => [d.longitude, d.latitude],
        getRadius: (d) => (selectedVenue?.id === d.id ? 155 : 115),
        radiusUnits: "meters",
        getFillColor: (d) =>
          selectedVenue?.id === d.id
            ? [14, 165, 233, 255]
            : [168, 85, 247, 235],
        getLineColor: [255, 255, 255, 255],
        lineWidthMinPixels: 3,
        stroked: true,
        filled: true,
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 80],
      }),
    ];

    if (!selectedVenue) {
      return macroLayers;
    }

    return [
      ...macroLayers,
      new ScatterplotLayer({
        id: "walking-radii",
        data: walkingRadii,
        getPosition: () => [selectedVenue.longitude, selectedVenue.latitude],
        getRadius: (d) => d.radiusMeters,
        radiusUnits: "meters",
        stroked: true,
        filled: true,
        getFillColor: (d) => d.color,
        getLineColor: [125, 211, 252, 130],
        lineWidthMinPixels: 1,
        pickable: false,
        updateTriggers: {
          getPosition: [selectedVenue?.id],
        },
      }),
      new GeoJsonLayer({
        id: "venue-station-markers",
        data: venueStations,
        pointRadiusUnits: "meters",
        getPointRadius: (feature) => 58 + feature.properties.crowdPercentage * 0.55,
        getFillColor: (feature) => getCrowdColor(feature.properties.crowdPercentage),
        getLineColor: (feature) =>
          selectedStation?.stationId === feature.properties.stationId
            ? [255, 255, 255, 255]
            : [15, 23, 42, 210],
        lineWidthMinPixels: (feature) =>
          selectedStation?.stationId === feature.properties.stationId ? 4 : 2,
        stroked: true,
        filled: true,
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 70],
      }),
    ];
  }, [
    selectedStation?.stationId,
    selectedVenue,
    subwayLines,
    subwayStations,
    venueStations,
  ]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="traffic-map-fallback">
        <div>
          <p className="traffic-eyebrow">Mapbox token required</p>
          <h2>Set VITE_MAPBOX_TOKEN to render the master map</h2>
          <p>
            The side-panel demo logic is ready, but the Mapbox/deck.gl scene
            needs a token in your local environment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <DeckGL
      controller
      initialViewState={macroViewState}
      layers={layers}
      onClick={(info) => {
        if (info.layer?.id === "venue-icons" && info.object) {
          onSelectVenue(info.object);
        }

        if (info.layer?.id === "venue-station-markers" && info.object) {
          onSelectStation(info.object.properties);
        }
      }}
      getTooltip={(info) => {
        if (!info.object) {
          return null;
        }

        if (info.layer?.id === "venue-icons") {
          return info.object.name;
        }

        const properties = info.object.properties;
        const stationLines = properties?.line || properties?.routes || "MTA";

        if (properties?.isVenueStation) {
          return {
            html: `
              <div>
                <strong>${properties.name}</strong>
                <div>Line(s): ${stationLines}</div>
                <div>${properties.totalCommuteTime} min total</div>
                <div>${properties.walkTime} min walk + ${properties.waitTimeMins} min wait</div>
                <div>${properties.crowdPercentage}% crowd load</div>
              </div>
            `,
          };
        }

        if (properties?.name) {
          return {
            html: `
              <div>
                <strong>${properties.name}</strong>
                <div>Line(s): ${stationLines}</div>
              </div>
            `,
          };
        }

        return null;
      }}
    >
      <Map
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        mapStyle="mapbox://styles/mapbox/dark-v11"
        onLoad={(event) => {
          add3dBuildings(event.target);
          onMapReady();
        }}
        reuseMaps
      />
    </DeckGL>
  );
}

function CommuteChart({ stations, onSelectStation }) {
  function handleBarClick(data) {
    if (data?.stationId) {
      onSelectStation(data);
    }
  }

  return (
    <div className="traffic-card traffic-chart-card">
      <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
        <div>
          <p className="traffic-eyebrow">Comparative analysis</p>
          <h2>Total commute time</h2>
        </div>
      </div>

      <div className="traffic-chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stations} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#263244" vertical={false} />
            <XAxis
              dataKey="name"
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

function SidePanel({
  selectedVenue,
  selectedStation,
  stations,
  timeSinceEvent,
  onTimeChange,
  onSelectStation,
  onClose,
}) {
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
              onSelectStation={onSelectStation}
            />
          </div>
        </div>
      )}
    </aside>
  );
}

function VenueSelector({ selectedVenueId, onSelectVenue }) {
  return (
    <div className="traffic-venue-selector">
      <label htmlFor="venue-selector" className="traffic-slider-label">
        Select Event Venue...
      </label>
      <select
        id="venue-selector"
        className="form-select form-select-sm traffic-venue-select"
        value={selectedVenueId || ""}
        onChange={(event) => onSelectVenue(event.target.value)}
      >
        <option value="">Choose a venue</option>
        {venues.map((venue) => (
          <option key={venue.id} value={venue.id}>
            {venue.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function TrafficHub() {
  const mapRef = useRef(null);
  const [selectedVenueId, setSelectedVenueId] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [timeSinceEvent, setTimeSinceEvent] = useState(0);
  const [subwayLines, setSubwayLines] = useState(emptySubwayLines);
  const [subwayStations, setSubwayStations] = useState(emptySubwayStations);
  const [lineLoadState, setLineLoadState] = useState("loading");
  const [isMapReady, setIsMapReady] = useState(false);
  const [stationLoadState, setStationLoadState] = useState("loading");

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
    if (!isMapReady) {
      return;
    }

    const map = getMapboxMap(mapRef);

    if (!map) {
      return;
    }

    const flyToSelectedVenue = () => flyMapboxCamera(map, selectedVenue);

    if (map.loaded?.() || map.isStyleLoaded?.()) {
      flyToSelectedVenue();
      return;
    }

    map.once("idle", flyToSelectedVenue);

    return () => {
      map.off("idle", flyToSelectedVenue);
    };
  }, [isMapReady, selectedVenue]);

  useEffect(() => {
    let isMounted = true;

    async function loadNetworkData() {
      try {
        const [linesResponse, stationsResponse] = await Promise.all([
          fetch(mtaLinesUrl),
          fetch(mtaStationsUrl),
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
        const stationGeoJson = socrataMtaStationsToGeoJson(stationJson);

        if (isMounted) {
          setSubwayLines(lineGeoJson);
          setSubwayStations(stationGeoJson);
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
        onMapReady={() => setIsMapReady(true)}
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
