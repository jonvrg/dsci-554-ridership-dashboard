import { useEffect, useMemo, useState } from "react";
import { FlyToInterpolator } from "@deck.gl/core";
import DeckGL from "@deck.gl/react";
import { GeoJsonLayer, ScatterplotLayer } from "@deck.gl/layers";
import Map from "react-map-gl/mapbox";
import { venues } from "../mockData";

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

export default function TrafficMap({
  mapRef,
  selectedVenue,
  selectedStation,
  subwayLines,
  subwayStations,
  venueStations,
  onSelectVenue,
  onSelectStation,
}) {
  const [viewState, setViewState] = useState(macroViewState);

  useEffect(() => {
    let animationFrameId;

    if (selectedVenue) {
      // Positive offset moves camera East, visually shifting the venue to the Left.
      const longitudeOffset = 0.005;

      animationFrameId = requestAnimationFrame(() => {
        setViewState((currentViewState) => ({
          ...currentViewState,
          longitude: selectedVenue.longitude + longitudeOffset,
          latitude: selectedVenue.latitude,
          zoom: 15.2,
          pitch: 60,
          bearing: 20,
          transitionDuration: 850,
          transitionInterpolator: new FlyToInterpolator({ speed: 3.5 }),
        }));
      });

      return () => cancelAnimationFrame(animationFrameId);
    }

    animationFrameId = requestAnimationFrame(() => {
      setViewState({
        ...macroViewState,
        transitionDuration: 850,
        transitionInterpolator: new FlyToInterpolator({ speed: 3.5 }),
      });
    });

    return () => cancelAnimationFrame(animationFrameId);
  }, [selectedVenue]);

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
            ? [125, 211, 252, 255]
            : [15, 23, 42, 190],
        lineWidthMinPixels: (feature) =>
          selectedStation?.stationId === feature.properties.stationId ? 8 : 1.5,
        stroked: true,
        filled: true,
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 70],
        updateTriggers: {
          getLineColor: [selectedStation?.stationId],
          lineWidthMinPixels: [selectedStation?.stationId],
        },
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
      viewState={viewState}
      layers={layers}
      onViewStateChange={({ viewState: nextViewState }) =>
        setViewState(nextViewState)
      }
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
        }}
        reuseMaps
      />
    </DeckGL>
  );
}
