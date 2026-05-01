import { getCrowdPercent } from "./ridershipLookup";
export { subwayRoutesUrl, subwayStopsUrl } from "./dataUrls";

export const emptySubwayLines = {
  type: "FeatureCollection",
  features: [],
};

export const emptySubwayStations = {
  type: "FeatureCollection",
  features: [],
};

function distanceInKm(a, b) {
  const toRadians = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLng = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

function distanceInMeters(fromCoordinate, toCoordinate) {
  const [fromLongitude, fromLatitude] = fromCoordinate;
  const [toLongitude, toLatitude] = toCoordinate;

  return (
    distanceInKm(
      { latitude: fromLatitude, longitude: fromLongitude },
      { latitude: toLatitude, longitude: toLongitude },
    ) * 1000
  );
}

function syntheticStationMetrics(feature) {
  const stationSeed = String(
    feature.properties.stationId || feature.properties.stop_id || "station",
  );

  return 35 + Math.round(seededNumber(`display-${stationSeed}`) * 18);
}

function seededNumber(seed) {
  let hash = 0;

  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 2147483647;
  }

  return hash / 2147483647;
}

function seededRange(seed, min, max) {
  return Math.round(min + seededNumber(seed) * (max - min));
}

function hexToRgb(hexColor) {
  const normalized = String(hexColor || "").replace("#", "");

  if (!/^[0-9a-f]{6}$/i.test(normalized)) {
    return [56, 189, 248];
  }

  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

function deriveRoutesFromStopId(stopId) {
  const routePrefix = String(stopId || "").match(/^[A-Z]+|\d/);

  return routePrefix?.[0] || "MTA";
}

export function normalizeSubwayRoutes(routeFeatureCollection) {
  return {
    type: "FeatureCollection",
    features: (routeFeatureCollection?.features || []).map((feature, index) => {
      const routeId = String(
        feature.properties?.route_id ||
          feature.properties?.route_short_name ||
          feature.properties?.shape_id ||
          index,
      );
      const service = String(
        feature.properties?.route_short_name ||
          feature.properties?.route_id ||
          routeId,
      );

      return {
        ...feature,
        properties: {
          ...feature.properties,
          id: String(feature.properties?.shape_id || routeId),
          name: `${service} route`,
          service,
          color: hexToRgb(feature.properties?.route_color),
        },
      };
    }),
  };
}

export function normalizeSubwayStops(
  stopFeatureCollection,
  ridershipLookup = null,
) {
  return {
    type: "FeatureCollection",
    features: (stopFeatureCollection?.features || []).map((feature, index) => {
      const stationId = String(feature.properties?.stop_id || index);
      const routes = deriveRoutesFromStopId(stationId);
      const normalizedFeature = {
        ...feature,
        properties: {
          ...feature.properties,
          id: stationId,
          stationId,
          name: String(feature.properties?.name || "Unnamed station"),
          line: routes,
          routes,
        },
      };

      return {
        ...normalizedFeature,
        properties: {
          ...normalizedFeature.properties,
          displayCrowdPercentage:
            getCrowdPercent(normalizedFeature.properties.name, ridershipLookup) ??
            syntheticStationMetrics(normalizedFeature),
        },
      };
    }),
  };
}

export function applyRidershipLookupToStations(
  stationFeatureCollection = emptySubwayStations,
  ridershipLookup = null,
) {
  return normalizeSubwayStops(stationFeatureCollection, ridershipLookup);
}

export function enrichStationData(
  stationFeatureCollection = emptySubwayStations,
  selectedVenue,
  timeSinceEvent = 0,
) {
  if (!selectedVenue) {
    return stationFeatureCollection;
  }

  const venueCoordinate = [selectedVenue.longitude, selectedVenue.latitude];
  const clampedTime = Math.min(Math.max(Number(timeSinceEvent), 0), 120);
  const decay = clampedTime / 120;

  return {
    type: "FeatureCollection",
    features: stationFeatureCollection.features.map((feature) => {
      const stationCoordinate = feature.geometry.coordinates;
      const distanceMeters = distanceInMeters(venueCoordinate, stationCoordinate);

      if (distanceMeters > 1200) {
        return {
          ...feature,
          properties: {
            ...feature.properties,
            distanceMeters,
          },
        };
      }

      const seed = `${selectedVenue.id}-${feature.properties.stationId || feature.properties.id}`;
      const walkTime = Math.max(1, Math.ceil(distanceMeters / 80));
      const baseWaitTime = seededRange(`${seed}-wait`, 5, 30);
      const ridershipCrowdPercentage = Number(
        feature.properties.displayCrowdPercentage,
      );
      const hasRidershipCrowd = Number.isFinite(ridershipCrowdPercentage);
      const eventSurgeCrowdPercentage = seededRange(`${seed}-crowd`, 55, 100);
      const baseCrowdPercentage = hasRidershipCrowd
        ? Math.min(
            100,
            Math.max(
              eventSurgeCrowdPercentage,
              Math.round(
                eventSurgeCrowdPercentage * 0.72 +
                  ridershipCrowdPercentage * 0.45,
              ),
            ),
          )
        : eventSurgeCrowdPercentage;
      const waitTimeMins = Math.max(
        2,
        Number((baseWaitTime * (1 - decay * 0.58)).toFixed(1)),
      );
      const crowdPercentage = Math.max(
        hasRidershipCrowd ? 0 : 18,
        Math.round(baseCrowdPercentage * (1 - decay * 0.72)),
      );

      return {
        ...feature,
        properties: {
          ...feature.properties,
          venueId: selectedVenue.id,
          isVenueStation: true,
          distanceMeters,
          baseWaitTime,
          baseCrowdPercentage,
          hourlyCrowdPercentage: hasRidershipCrowd
            ? ridershipCrowdPercentage
            : null,
          crowdSource: hasRidershipCrowd
            ? "hourly ridership + event surge"
            : "synthetic event surge",
          walkTime,
          crowdPercentage,
          waitTimeMins,
          totalCommuteTime: Number((walkTime + waitTimeMins).toFixed(1)),
        },
      };
    }),
  };
}
