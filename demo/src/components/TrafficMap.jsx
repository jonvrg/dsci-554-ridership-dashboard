import { useEffect, useMemo, useState } from "react";
import { FlyToInterpolator } from "@deck.gl/core";
import DeckGL from "@deck.gl/react";
import { GeoJsonLayer, ColumnLayer, ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import Map from "react-map-gl/mapbox";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

/*
 * Initial wide camera used before a venue is selected. TrafficMap owns view
 * state locally so pan/zoom interactions do not re-render the analytics panel.
 */
const macroViewState = {
  latitude: 40.758,
  longitude: -73.9855,
  zoom: 11,
  pitch: 45,
  bearing: 18,
};

/*
 * Shared color scales for station crowding and total commute time. These values
 * are mirrored by the map legend in TrafficHub.
 */
function getCrowdColor(crowdPercentage) {
  if (crowdPercentage > 85) {
    return [255, 69, 58, 235];
  }

  if (crowdPercentage >= 50) {
    return [255, 193, 7, 230];
  }

  return [52, 211, 153, 230];
}

function getTotalTimeColor(totalCommuteTime) {
  if (totalCommuteTime <= 15) {
    return [52, 211, 153, 235];
  }

  if (totalCommuteTime <= 25) {
    return [255, 193, 7, 230];
  }

  return [255, 69, 58, 235];
}

/*
 * Adds Mapbox's native building extrusion layer after the style loads. Deck.gl
 * renders analysis layers above this 3D city context.
 */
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
  venues,
  onSelectVenue,
  onSelectStation,
}) {
  const [viewState, setViewState] = useState(macroViewState);
  const [isochroneData, setIsochroneData] = useState(null);
  const selectedVenueId = selectedVenue?.id;
  const selectedStationId = selectedStation?.stationId || null;

  /*
   * Camera transitions are controlled through Deck.gl view state rather than
   * direct map.flyTo calls. This avoids controller conflicts and keeps venue
   * selection snappy.
   */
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

  /*
   * Real walking reachability polygons come from the Mapbox Isochrone API. When
   * no venue is active, the layer data is cleared so the macro map stays clean.
   */
  useEffect(() => {
    if (!selectedVenue || !MAPBOX_TOKEN) {
      const resetFrameId = requestAnimationFrame(() => {
        setIsochroneData(null);
      });

      return () => cancelAnimationFrame(resetFrameId);
    }

    const controller = new AbortController();
    const resetFrameId = requestAnimationFrame(() => {
      setIsochroneData(null);
    });
    const url = `https://api.mapbox.com/isochrone/v1/mapbox/walking/${selectedVenue.longitude},${selectedVenue.latitude}?contours_minutes=5,10,15&polygons=true&access_token=${MAPBOX_TOKEN}`;

    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Isochrone request failed (${response.status})`);
        }

        return response.json();
      })
      .then((data) => setIsochroneData(data))
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Isochrone fetch failed", error);
          setIsochroneData(null);
        }
      });

    return () => {
      cancelAnimationFrame(resetFrameId);
      controller.abort();
    };
  }, [selectedVenue]);

  /*
   * The fastest station is recalculated from the currently visible venue station
   * set and reused by both the 3D column color and cyan map callout.
   */
  const fastestStationFeature = useMemo(() => {
    if (!venueStations?.features?.length) {
      return null;
    }
  
    return [...venueStations.features].sort(
      (a, b) => a.properties.totalCommuteTime - b.properties.totalCommuteTime,
    )[0];
  }, [venueStations]);
  
  const fastestStationId = fastestStationFeature?.properties.stationId || null;

  /*
   * Deck.gl layer assembly. Macro layers are always present; venue-specific
   * isochrones, 3D station columns, and selection halos are added only after the
   * user drills into a venue.
   */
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
        getFillColor: [255, 255, 255, 255],
        getLineColor: (feature) => {
          const crowdPercentage = feature.properties.displayCrowdPercentage ?? 38;

          return [...getCrowdColor(crowdPercentage).slice(0, 3), 255];
        },


        lineWidthMinPixels: 2,
        stroked: true,
        filled: true,
        pickable: true,
        opacity: Math.max(0, Math.min(1, (viewState.zoom - 11.5) / 1.0)),
        updateTriggers: {
          opacity: [viewState.zoom],
          getLineColor: [subwayStations],
        },
      }),

      new ScatterplotLayer({
        id: "venue-icons",
        data: venues,
        getPosition: (d) => [d.longitude, d.latitude],
        getRadius: (d) => (selectedVenueId === d.id ? 100 : 45),
        radiusUnits: "meters",
        getFillColor: (d) =>
          selectedVenueId === d.id
            ? [14, 165, 233, 255]
            : [168, 85, 247, 235],
        getLineColor: [255, 255, 255, 255],
        lineWidthMinPixels: 3,
        stroked: true,
        filled: true,
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 80],
        updateTriggers: {
          getRadius: [selectedVenueId],
          getFillColor: [selectedVenueId],
        },
      }),

      new ScatterplotLayer({
        id: "fastest-station-highlight",
        data: fastestStationFeature ? [fastestStationFeature] : [],
        getPosition: (feature) => feature.geometry.coordinates,
        getRadius: 120,
        radiusUnits: "meters",
        getFillColor: [0, 0, 0, 0],
        getLineColor: [34, 211, 238, 255], // bright cyan
        lineWidthMinPixels: 8,
        stroked: true,
        filled: true,
        pickable: false,
      }),


      new TextLayer({
        id: "fastest-station-label",
        data: fastestStationFeature ? [fastestStationFeature] : [],
        getPosition: (feature) => feature.geometry.coordinates,
        getText: () => "Fastest Station (Walk + Wait Time)",
        getSize: 18,
        getColor: [34, 211, 238, 255],
        getTextAnchor: "middle",
        getAlignmentBaseline: "bottom",
        getPixelOffset: [0, -28],
        billboard: true,
        pickable: false,
      })
    ];

    if (!selectedVenue) {
      return macroLayers;
    }

    return [
      ...macroLayers,
      ...(isochroneData
        ? [
            new GeoJsonLayer({
              id: "venue-isochrones",
              data: isochroneData,
              stroked: true,
              filled: true,
              lineWidthMinPixels: 1,
              getLineColor: [125, 211, 252, 180],
              getFillColor: (feature) => {
                const minutes = feature.properties.contour;

                if (minutes === 15) {
                  return [255, 193, 7, 24];
                }

                if (minutes === 10) {
                  return [126, 87, 255, 35];
                }

                return [36, 195, 255, 46];
              },
              updateTriggers: {
                getFillColor: [isochroneData],
              },
            }),
          ]
        : []),
        new ColumnLayer({
          id: "venue-station-markers",
          data: venueStations.features,
        
          diskResolution: 32,
        
          radius: 45,
        
          // 3D column height = crowd density
          extruded: true,
          elevationScale: 1,
          getElevation: (feature) =>
            Math.max(40, feature.properties.crowdPercentage * 5),
        
          // Position = station coordinates
          getPosition: (feature) => feature.geometry.coordinates,
        
          // Color = total walk + wait time
          // Fastest station gets a cyan highlight
          getFillColor: (feature) =>
            feature.properties.stationId === fastestStationId
              ? [34, 211, 238, 255]
              : getTotalTimeColor(feature.properties.totalCommuteTime),
        
          // Keeps colors from getting washed out by lighting
          material: false,
        
          pickable: true,
          autoHighlight: true,
          highlightColor: [255, 255, 255, 70],
        
          updateTriggers: {
            getFillColor: [venueStations, fastestStationId],
            getElevation: [venueStations],
          },
        }),
        new ScatterplotLayer({
          id: "fastest-station-highlight",
          data: fastestStationFeature ? [fastestStationFeature] : [],
        
          getPosition: (feature) => feature.geometry.coordinates,
          getRadius: 95,
          radiusUnits: "meters",
        
          getFillColor: [255, 255, 255, 0],
          getLineColor: [255, 255, 255, 255],
        
          lineWidthMinPixels: 5,
          stroked: true,
          filled: true,
          pickable: false,
        
          updateTriggers: {
            getPosition: [fastestStationId],
          },
        }),
        new ScatterplotLayer({
          id: "selected-station-halo",
          data: selectedStationId
            ? venueStations.features.filter(
                (feature) =>
                  feature.properties.stationId === selectedStationId,
              )
            : [],
          getPosition: (feature) => feature.geometry.coordinates,
          getRadius: 125,
          radiusUnits: "meters",
          getFillColor: [125, 211, 252, 36],
          getLineColor: [255, 255, 255, 255],
          lineWidthMinPixels: 6,
          stroked: true,
          filled: true,
          pickable: false,
          updateTriggers: {
            getPosition: [selectedStationId],
          },
        }),
    ];
  }, [
    selectedStationId,
    selectedVenue,
    selectedVenueId,
    fastestStationFeature,
    fastestStationId,
    isochroneData,
    subwayLines,
    subwayStations,
    venueStations,
    venues,
    viewState.zoom,
  ]);

  /*
   * The fallback keeps the route useful during setup and makes the missing
   * Mapbox token obvious instead of showing a blank canvas.
   */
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

  /*
   * DeckGL wraps the Mapbox map. Click handlers convert Deck.gl picked objects
   * back into the flat station/venue objects expected by TrafficHub state.
   */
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
                ${
                  properties.hourlyCrowdPercentage !== null &&
                  properties.hourlyCrowdPercentage !== undefined
                    ? `<div>${properties.hourlyCrowdPercentage}% hourly baseline</div>`
                    : ""
                }
                ${
                  properties.crowdSource
                    ? `<div>Source: ${properties.crowdSource}</div>`
                    : ""
                }
              </div>
            `,
          };
        }

        if (properties?.name) {
          const ridershipCrowd = properties.displayCrowdPercentage;

          return {
            html: `
              <div>
                <strong>${properties.name}</strong>
                <div>Line(s): ${stationLines}</div>
                ${
                  ridershipCrowd !== undefined
                    ? `<div>${ridershipCrowd}% hourly ridership load</div>`
                    : ""
                }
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
