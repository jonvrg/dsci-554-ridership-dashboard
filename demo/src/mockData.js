export const mtaLinesUrl = `${import.meta.env.BASE_URL}nyc_mta_lines.json`;
export const mtaStationsUrl = `${import.meta.env.BASE_URL}nyc_mta_stations.json`;

import { getCrowdPercent } from "./ridershipLookup";

export const emptySubwayLines = {
  type: "FeatureCollection",
  features: [],
};

export const emptySubwayStations = {
  type: "FeatureCollection",
  features: [],
};

export const venues = [
  { id: "madison-square-garden", name: "Madison Square Garden", shortName: "MSG", latitude: 40.7505, longitude: -73.9934, context: "Midtown arena and Penn Station surge scenario" },
  { id: "barclays-center", name: "Barclays Center", shortName: "Barclays", latitude: 40.6826, longitude: -73.9754, context: "Brooklyn arena dispersal scenario" },
  { id: "yankee-stadium", name: "Yankee Stadium", shortName: "Yankee Stadium", latitude: 40.8296, longitude: -73.9262, context: "Bronx stadium post-game transit pressure" },
  { id: "citi-field", name: "Citi Field", shortName: "Citi Field", latitude: 40.7571, longitude: -73.8458, context: "Queens ballpark rail dispersal scenario" },
  { id: "arthur-ashe-stadium", name: "Arthur Ashe Stadium", shortName: "Arthur Ashe", latitude: 40.7497, longitude: -73.8469, context: "Flushing Meadows tennis complex dispersal" },
  { id: "louis-armstrong-stadium", name: "Louis Armstrong Stadium", shortName: "Louis Armstrong", latitude: 40.7508, longitude: -73.8450, context: "US Open secondary stadium crowd flow" },
  { id: "forest-hills-stadium", name: "Forest Hills Stadium", shortName: "Forest Hills", latitude: 40.7196, longitude: -73.8456, context: "Historic Queens concert venue exit" },
  { id: "radio-city-music-hall", name: "Radio City Music Hall", shortName: "Radio City", latitude: 40.7599, longitude: -73.9808, context: "Rockefeller Center theater exit scenario" },
  { id: "carnegie-hall", name: "Carnegie Hall", shortName: "Carnegie Hall", latitude: 40.7649, longitude: -73.9799, context: "Midtown classical music venue dispersal" },
  { id: "david-geffen-hall", name: "David Geffen Hall", shortName: "David Geffen", latitude: 40.7725, longitude: -73.9828, context: "Lincoln Center orchestral exit scenario" },
  { id: "metropolitan-opera-house", name: "Metropolitan Opera House", shortName: "Met Opera", latitude: 40.7728, longitude: -73.9835, context: "Lincoln Center operatic crowd release" },
  { id: "david-h-koch-theater", name: "David H. Koch Theater", shortName: "Koch Theater", latitude: 40.7718, longitude: -73.9830, context: "Lincoln Center ballet exit scenario" },
  { id: "beacon-theatre", name: "Beacon Theatre", shortName: "Beacon", latitude: 40.7804, longitude: -73.9810, context: "Upper West Side historic theater exit" },
  { id: "kings-theatre", name: "Kings Theatre", shortName: "Kings", latitude: 40.6463, longitude: -73.9575, context: "Flatbush Brooklyn historic theater surge" },
  { id: "webster-hall", name: "Webster Hall", shortName: "Webster Hall", latitude: 40.7318, longitude: -73.9892, context: "East Village concert crowd dispersal" },
  { id: "terminal-5", name: "Terminal 5", shortName: "Terminal 5", latitude: 40.7697, longitude: -73.9926, context: "Hell's Kitchen multi-level concert exit" },
  { id: "hammerstein-ballroom", name: "Hammerstein Ballroom", shortName: "Hammerstein", latitude: 40.7530, longitude: -73.9944, context: "Midtown West general admission concert" },
  { id: "brooklyn-steel", name: "Brooklyn Steel", shortName: "Brooklyn Steel", latitude: 40.7190, longitude: -73.9388, context: "East Williamsburg large warehouse venue" },
  { id: "brooklyn-mirage", name: "The Brooklyn Mirage", shortName: "Mirage", latitude: 40.7143, longitude: -73.9281, context: "Bushwick massive outdoor club complex" },
  { id: "pier-17", name: "Pier 17 Rooftop", shortName: "Pier 17", latitude: 40.7062, longitude: -74.0022, context: "Seaport District waterfront concert exit" },
  { id: "sony-hall", name: "Sony Hall", shortName: "Sony Hall", latitude: 40.7599, longitude: -73.9868, context: "Times Square area underground concert" },
  { id: "irving-plaza", name: "Irving Plaza", shortName: "Irving Plaza", latitude: 40.7349, longitude: -73.9884, context: "Union Square area rock venue dispersal" },
  { id: "apollo-theater", name: "Apollo Theater", shortName: "Apollo", latitude: 40.8100, longitude: -73.9501, context: "Harlem theater district dispersal scenario" },
  { id: "javits-center", name: "Javits Center", shortName: "Javits", latitude: 40.7579, longitude: -74.0026, context: "Convention crowd release toward Hudson Yards" },
  { id: "gotham-hall", name: "Gotham Hall", shortName: "Gotham Hall", latitude: 40.7505, longitude: -73.9881, context: "Herald Square event space exit" },
  { id: "the-glasshouse", name: "The Glasshouse", shortName: "Glasshouse", latitude: 40.7629, longitude: -73.9972, context: "Hell's Kitchen premium event venue" },
  { id: "vanderbilt-hall", name: "Vanderbilt Hall", shortName: "Vanderbilt Hall", latitude: 40.7527, longitude: -73.9772, context: "Grand Central internal event space" },
  { id: "plaza-hotel-ballroom", name: "The Plaza Hotel Ballroom", shortName: "Plaza Ballroom", latitude: 40.7646, longitude: -73.9744, context: "Central Park South luxury event exit" },
  { id: "edison-ballroom", name: "The Edison Ballroom", shortName: "Edison Ballroom", latitude: 40.7588, longitude: -73.9855, context: "Times Square historic event space" },
  { id: "center415", name: "Center415", shortName: "Center415", latitude: 40.7507, longitude: -73.9829, context: "Midtown Fifth Avenue exhibition space" },
  { id: "pier-sixty", name: "Pier Sixty", shortName: "Pier Sixty", latitude: 40.7456, longitude: -74.0094, context: "Chelsea Piers waterfront event center" },
  { id: "the-mezzanine", name: "The Mezzanine", shortName: "Mezzanine", latitude: 40.7077, longitude: -74.0119, context: "Financial District corporate event exit" },
  { id: "marquee-ny", name: "Marquee New York", shortName: "Marquee", latitude: 40.7498, longitude: -74.0036, context: "Chelsea late-night club crowd dispersal" },
  { id: "lavo-nyc", name: "LAVO NYC", shortName: "LAVO", latitude: 40.7629, longitude: -73.9712, context: "Midtown East nightclub exit scenario" },
  { id: "house-of-yes", name: "House of Yes", shortName: "House of Yes", latitude: 40.7068, longitude: -73.9235, context: "Bushwick vibrant nightclub dispersal" },
  { id: "elsewhere", name: "Elsewhere", shortName: "Elsewhere", latitude: 40.7093, longitude: -73.9232, context: "Bushwick multi-room club complex" },
  { id: "schimanski", name: "Schimanski", shortName: "Schimanski", latitude: 40.7224, longitude: -73.9583, context: "Williamsburg large club exit scenario" },
  { id: "sobs", name: "SOB’s", shortName: "SOB's", latitude: 40.7282, longitude: -74.0051, context: "SoHo/Hudson Square live music exit" },
  { id: "bowery-ballroom", name: "Bowery Ballroom", shortName: "Bowery", latitude: 40.7204, longitude: -73.9933, context: "Lower East Side concert hall dispersal" },
  { id: "mercury-lounge", name: "Mercury Lounge", shortName: "Mercury Lounge", latitude: 40.7221, longitude: -73.9868, context: "Lower East Side intimate venue exit" }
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

export function socrataMtaStationsToGeoJson(rawStations, ridershipLookup = null) {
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
          displayCrowdPercentage:
            getCrowdPercent(feature.properties.name, ridershipLookup) ??
            syntheticStationMetrics(feature),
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
