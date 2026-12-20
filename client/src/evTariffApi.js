const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const SESSION_OCCUPANCY_KEY = 'sankalpev_session_occupancy_v1';

export async function fetchEVStations({
  south = 21.05,
  west = 78.95,
  north = 21.25,
  east = 79.2,
  signal,
  timeoutMs = 7000,
} = {}) {
  const query = `
    [out:json][timeout:10];
    (
      node["amenity"="charging_station"]
      (${south},${west},${north},${east});
    );
    out body;
  `;

  const url = `${OVERPASS_URL}?data=${encodeURIComponent(query)}`;

  // Combine caller AbortSignal with a 7-second timeout so the UI never buffers indefinitely
  const timeoutController = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, timeoutMs);

  const onParentAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      const abortErr = new Error('Request aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    signal.addEventListener('abort', onParentAbort, { once: true });
  }

  let response;
  try {
    response = await fetch(url, { signal: timeoutController.signal });
  } catch (err) {
    if (timedOut) {
      throw new Error('Charging station service timed out. Showing fallback data.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }

  if (!response.ok) {
    throw new Error('Unable to fetch charging stations.');
  }

  const data = await response.json();
  const elements = Array.isArray(data?.elements) ? data.elements : [];

  return elements.map((station) => ({
    id: station.id,
    name: station.tags?.name || 'Unnamed Charging Station',
    operator: station.tags?.operator || 'Operator unavailable',
    latitude: station.lat,
    longitude: station.lon,
    connectors:
      station.tags?.capacity !== undefined &&
      station.tags?.capacity !== '' &&
      Number.isFinite(Number(station.tags.capacity))
        ? Number(station.tags.capacity)
        : null,
    connectorTypes: [
      station.tags?.socket_type,
      station.tags?.['socket:type2'] && station.tags?.['socket:type2'] !== 'no'
        ? 'Type 2'
        : null,
      station.tags?.['socket:chademo'] && station.tags?.['socket:chademo'] !== 'no'
        ? 'CHAdeMO'
        : null,
      station.tags?.['socket:ccs'] && station.tags?.['socket:ccs'] !== 'no'
        ? 'CCS'
        : null,
    ].filter(Boolean),
    chargingSpeed: station.tags?.['charging_station:output'] || null,
    baseRate: null,
    occupancy: null,
    source: 'OpenStreetMap',
    isFallback: false,
  }));
}

export function calculateLiveTariff(hour, occupancyPercent, baseRate = 15) {
  let multiplier = 1;
  let period = 'Normal';

  if (hour >= 0 && hour < 6) {
    multiplier = 0.8;
    period = 'Off-Peak';
  } else if ((hour >= 9 && hour < 12) || (hour >= 18 && hour < 22)) {
    multiplier = 1.25;
    period = 'Peak';
  }

  const demandMultiplier = occupancyPercent > 70 ? 1.15 : 1;

  const energyRate = Number(
    (baseRate * multiplier * demandMultiplier).toFixed(2)
  );

  const idleFee = occupancyPercent > 80 ? 3 : 1.5;

  return {
    currency: 'INR',
    period,
    energyRate,
    idleFee,
    isEstimated: true,
    pricingSource: 'SankalpEV demonstration pricing model',
  };
}

export function calculateDistance(lat1, lon1, lat2, lon2) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return Number(
    (2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2)
  );
}

/**
 * Generates a session-stable simulated occupancy percentage (20–92%) per station ID.
 * Stored in sessionStorage so values stay consistent across renders and page switches
 * during the current browser session.
 */
function readOccupancyCache() {
  try {
    const raw = sessionStorage.getItem(SESSION_OCCUPANCY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeOccupancyCache(cache) {
  try {
    sessionStorage.setItem(SESSION_OCCUPANCY_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage quota errors
  }
}

export function getSessionOccupancy(stationId) {
  const key = String(stationId);
  const cache = readOccupancyCache();
  if (typeof cache[key] === 'number') {
    return cache[key];
  }
  // Deterministic seed hash blended with one-time session pick so values stay realistic & stable
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const value = 20 + (hash % 73); // 20%..92%
  cache[key] = value;
  writeOccupancyCache(cache);
  return value;
}

export function isValidCoordinate(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon)
  );
}

/**
 * Enriches raw OpenStreetMap stations with session-stable simulated occupancy,
 * estimated demonstration tariff, and coordinate-based distance when origin is known.
 */
export function enrichStationsWithTariffs(
  rawStations,
  { origin = null, baseRate = 15, hour = new Date().getHours() } = {}
) {
  const safeBaseRate = Number(baseRate) > 0 ? Number(baseRate) : 15;
  const hasOrigin =
    origin && isValidCoordinate(origin.lat, origin.lng);

  return rawStations
    .filter((s) => isValidCoordinate(s.latitude, s.longitude))
    .map((station) => {
      const occupancy = getSessionOccupancy(station.id);
      const effectiveBaseRate =
        typeof station.baseRate === 'number' && station.baseRate > 0
          ? station.baseRate
          : safeBaseRate;
      const tariff = calculateLiveTariff(hour, occupancy, effectiveBaseRate);
      const distanceKm = hasOrigin
        ? calculateDistance(
            origin.lat,
            origin.lng,
            station.latitude,
            station.longitude
          )
        : null;

      return {
        ...station,
        occupancy,
        occupancySource: 'Simulated occupancy',
        tariff,
        distanceKm,
        availabilityStatus: 'Not verified live',
      };
    });
}

/**
 * Returns lowest-price comparison stats from strictly valid enriched stations.
 * Equal estimated prices tie-break by nearest distance when distances are known.
 */
export function getPriceComparisonSummary(stations) {
  const eligible = (stations || []).filter(
    (s) =>
      isValidCoordinate(s.latitude, s.longitude) &&
      typeof s.tariff?.energyRate === 'number' &&
      Number.isFinite(s.tariff.energyRate) &&
      s.tariff.energyRate > 0
  );

  if (eligible.length === 0) {
    return { cheapest: null, nearest: null, averagePrice: null, count: 0 };
  }

  const byPrice = [...eligible].sort((a, b) => {
    const diff = a.tariff.energyRate - b.tariff.energyRate;
    if (Math.abs(diff) > 0.001) return diff;
    if (a.distanceKm !== null && b.distanceKm !== null) {
      return a.distanceKm - b.distanceKm;
    }
    return 0;
  });

  const withDistance = eligible.filter((s) => s.distanceKm !== null);
  const nearest =
    withDistance.length > 0
      ? [...withDistance].sort((a, b) => a.distanceKm - b.distanceKm)[0]
      : null;

  const avg =
    eligible.reduce((sum, s) => sum + s.tariff.energyRate, 0) / eligible.length;

  return {
    cheapest: byPrice[0],
    nearest,
    averagePrice: Number(avg.toFixed(2)),
    count: eligible.length,
  };
}
