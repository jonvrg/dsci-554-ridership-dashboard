export const mtaLinesUrl = `${import.meta.env.BASE_URL}nyc_mta_lines.json`;
export const mtaStationsUrl = `${import.meta.env.BASE_URL}nyc_mta_stations.json`;

export const emptySubwayLines = {
  type: "FeatureCollection",
  features: [],
};

export const emptySubwayStations = {
  type: "FeatureCollection",
  features: [],
};

export const venues = [
  {
    id: "madison-square-garden",
    name: "Madison Square Garden",
    shortName: "MSG",
    latitude: 40.7505,
    longitude: -73.9934,
    context: "Midtown arena and Penn Station surge scenario",
  },
  {
    id: "barclays-center",
    name: "Barclays Center",
    shortName: "Barclays",
    latitude: 40.6826,
    longitude: -73.9754,
    context: "Brooklyn arena dispersal scenario",
  },
  {
    id: "yankee-stadium",
    name: "Yankee Stadium",
    shortName: "Yankee Stadium",
    latitude: 40.8296,
    longitude: -73.9262,
    context: "Bronx stadium post-game transit pressure",
  },
  {
    id: "citi-field",
    name: "Citi Field",
    shortName: "Citi Field",
    latitude: 40.7571,
    longitude: -73.8458,
    context: "Queens ballpark rail dispersal scenario",
  },
  {
    id: "radio-city-music-hall",
    name: "Radio City Music Hall",
    shortName: "Radio City",
    latitude: 40.7599,
    longitude: -73.9808,
    context: "Rockefeller Center theater exit scenario",
  },
  {
    id: "apollo-theater",
    name: "Apollo Theater",
    shortName: "Apollo",
    latitude: 40.8100,
    longitude: -73.9501,
    context: "Harlem theater district dispersal scenario",
  },
  {
    id: "javits-center",
    name: "Javits Center",
    shortName: "Javits",
    latitude: 40.7579,
    longitude: -74.0026,
    context: "Convention crowd release toward Hudson Yards",
  },
];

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

function getColumnIndex(columns, fieldName) {
  return columns.findIndex((column) => column.fieldName === fieldName);
}

function getServiceColor(service) {
  const serviceKey = String(service || "").split(/\s+/)[0];
  const colors = {
    1: [238, 53, 46],
    2: [238, 53, 46],
    3: [238, 53, 46],
    4: [0, 147, 60],
    5: [0, 147, 60],
    6: [0, 147, 60],
    7: [185, 51, 173],
    A: [0, 57, 166],
    C: [0, 57, 166],
    E: [0, 57, 166],
    B: [255, 99, 25],
    D: [255, 99, 25],
    F: [255, 99, 25],
    M: [255, 99, 25],
    G: [108, 190, 69],
    J: [153, 102, 51],
    Z: [153, 102, 51],
    L: [167, 169, 172],
    N: [252, 204, 10],
    Q: [252, 204, 10],
    R: [252, 204, 10],
    W: [252, 204, 10],
    S: [128, 129, 131],
  };

  return colors[serviceKey] || [56, 189, 248];
}

function parseCoordinatePair(pair) {
  const [longitude, latitude] = pair.trim().split(/\s+/).map(Number);

  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return null;
  }

  return [longitude, latitude];
}

function parseLineStringCoordinates(value) {
  return value
    .split(",")
    .map(parseCoordinatePair)
    .filter(Boolean);
}

function parseWktLineGeometry(wkt) {
  if (typeof wkt !== "string") {
    return null;
  }

  const trimmed = wkt.trim();

  if (trimmed.startsWith("MULTILINESTRING")) {
    const body = trimmed
      .replace(/^MULTILINESTRING\s*\(\(/i, "")
      .replace(/\)\)\s*$/i, "");
    const coordinates = body
      .split(/\)\s*,\s*\(/)
      .map(parseLineStringCoordinates)
      .filter((line) => line.length > 1);

    return coordinates.length
      ? { type: "MultiLineString", coordinates }
      : null;
  }

  if (trimmed.startsWith("LINESTRING")) {
    const body = trimmed
      .replace(/^LINESTRING\s*\(/i, "")
      .replace(/\)\s*$/i, "");
    const coordinates = parseLineStringCoordinates(body);

    return coordinates.length > 1
      ? { type: "LineString", coordinates }
      : null;
  }

  return null;
}

function syntheticStationMetrics(feature) {
  const complexSeed = Number(feature.properties.complexId || 1);

  return 35 + (complexSeed % 18);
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

export function socrataMtaStationsToGeoJson(rawStations) {
  const columns = rawStations?.meta?.view?.columns || [];
  const rows = rawStations?.data || [];
  const indexes = {
    gtfsStopId: getColumnIndex(columns, "gtfs_stop_id"),
    stationId: getColumnIndex(columns, "station_id"),
    complexId: getColumnIndex(columns, "complex_id"),
    stopName: getColumnIndex(columns, "stop_name"),
    line: getColumnIndex(columns, "line"),
    borough: getColumnIndex(columns, "borough"),
    cbd: getColumnIndex(columns, "cbd"),
    routes: getColumnIndex(columns, "daytime_routes"),
    structure: getColumnIndex(columns, "structure"),
    latitude: getColumnIndex(columns, "gtfs_latitude"),
    longitude: getColumnIndex(columns, "gtfs_longitude"),
    ada: getColumnIndex(columns, "ada"),
  };

  const features = rows
    .map((row) => {
      const latitude = Number(row[indexes.latitude]);
      const longitude = Number(row[indexes.longitude]);

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return null;
      }

      const feature = {
        type: "Feature",
        properties: {
          id: String(row[indexes.gtfsStopId] || row[indexes.stationId]),
          stationId: String(row[indexes.stationId] || ""),
          complexId: String(row[indexes.complexId] || ""),
          name: String(row[indexes.stopName] || "Unnamed station"),
          line: String(row[indexes.line] || ""),
          borough: String(row[indexes.borough] || ""),
          routes: String(row[indexes.routes] || ""),
          structure: String(row[indexes.structure] || ""),
          isCbd: String(row[indexes.cbd]).toLowerCase() === "true",
          ada: String(row[indexes.ada] || ""),
          displayCrowdPercentage: null,
        },
        geometry: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
      };

      return {
        ...feature,
        properties: {
          ...feature.properties,
          displayCrowdPercentage: syntheticStationMetrics(feature),
        },
      };
    })
    .filter(Boolean);

  return {
    type: "FeatureCollection",
    features,
  };
}

export function socrataMtaLinesToGeoJson(rawLines) {
  const columns = rawLines?.meta?.view?.columns || [];
  const rows = rawLines?.data || [];
  const indexes = {
    objectId: getColumnIndex(columns, "objectid"),
    serviceName: getColumnIndex(columns, "service_name"),
    service: getColumnIndex(columns, "service"),
    shapeLength: getColumnIndex(columns, "shape_stlength"),
    geometry: getColumnIndex(columns, "geometry"),
  };

  const features = rows
    .map((row) => {
      const geometry = parseWktLineGeometry(row[indexes.geometry]);

      if (!geometry) {
        return null;
      }

      const service = String(row[indexes.service] || "");

      return {
        type: "Feature",
        properties: {
          id: String(row[indexes.objectId] || service),
          name: String(row[indexes.serviceName] || service || "MTA service"),
          service,
          shapeLength: Number(row[indexes.shapeLength] || 0),
          color: getServiceColor(service),
        },
        geometry,
      };
    })
    .filter(Boolean);

  return {
    type: "FeatureCollection",
    features,
  };
}

export function getVenueById(venueId) {
  return venues.find((venue) => venue.id === venueId) || null;
}

export function enrichStationData(
  stationFeatureCollection = emptySubwayStations,
  venueId,
  timeSinceEvent = 0,
) {
  const venue = getVenueById(venueId);

  if (!venue) {
    return stationFeatureCollection;
  }

  const venueCoordinate = [venue.longitude, venue.latitude];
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

      const seed = `${venueId}-${feature.properties.stationId || feature.properties.id}`;
      const walkTime = Math.max(1, Math.ceil(distanceMeters / 80));
      const baseWaitTime = seededRange(`${seed}-wait`, 5, 30);
      const baseCrowdPercentage = seededRange(`${seed}-crowd`, 40, 100);
      const waitTimeMins = Math.max(
        2,
        Number((baseWaitTime * (1 - decay * 0.58)).toFixed(1)),
      );
      const crowdPercentage = Math.max(
        18,
        Math.round(baseCrowdPercentage * (1 - decay * 0.72)),
      );

      return {
        ...feature,
        properties: {
          ...feature.properties,
          venueId,
          isVenueStation: true,
          distanceMeters,
          baseWaitTime,
          walkTime,
          crowdPercentage,
          waitTimeMins,
          totalCommuteTime: Number((walkTime + waitTimeMins).toFixed(1)),
        },
      };
    }),
  };
}

export function getStationsForTime(
  venueId,
  timeSinceEvent,
  stationFeatureCollection = emptySubwayStations,
) {
  const venue = getVenueById(venueId);

  if (!venue) {
    return [];
  }

  return enrichStationData(
    stationFeatureCollection,
    venueId,
    timeSinceEvent,
  ).features
    .filter((feature) => feature.properties.isVenueStation)
    .map((feature) => {
      const [longitude, latitude] = feature.geometry.coordinates;
      const distanceKm = distanceInKm(venue, { latitude, longitude });

      return {
        id: feature.properties.id,
        stationId: feature.properties.stationId,
        name: feature.properties.name,
        latitude,
        longitude,
        walkTime: feature.properties.walkTime,
        baseWaitTime: feature.properties.baseWaitTime,
        waitTimeMins: feature.properties.waitTimeMins,
        crowdPercentage: feature.properties.crowdPercentage,
        totalCommuteTime: feature.properties.totalCommuteTime,
        distanceKm,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 8);
}

export function stationsToFeatureCollection(stations) {
  return {
    type: "FeatureCollection",
    features: stations.map((station) => ({
      type: "Feature",
      properties: station,
      geometry: {
        type: "Point",
        coordinates: [station.longitude, station.latitude],
      },
    })),
  };
}
