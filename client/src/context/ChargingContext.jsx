import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  fetchEVStations,
  enrichStationsWithTariffs,
  getPriceComparisonSummary,
  calculateDistance,
} from '../evTariffApi';

const ChargingContext = createContext(null);

function bboxFromCoords(coords, delta = 0.14) {
  if (!coords) return undefined;
  return {
    south: Number((coords.lat - delta).toFixed(4)),
    west: Number((coords.lng - delta).toFixed(4)),
    north: Number((coords.lat + delta).toFixed(4)),
    east: Number((coords.lng + delta).toFixed(4)),
  };
}

export function ChargingProvider({ children }) {
  const [rawStations, setRawStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [error, setError] = useState('');
  const [lastFetchedAt, setLastFetchedAt] = useState(null);
  const [baseRate, setBaseRate] = useState(15);
  const [tariffHour, setTariffHour] = useState(() => new Date().getHours());
  const [driverLocation, setDriverLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState('idle'); // idle | granted | denied | unavailable

  // Refs keep callbacks permanently stable so consumer useEffects never loop
  const abortRef = useRef(null);
  const hasFetchedRef = useRef(false);
  const loadingRef = useRef(false);
  const errorRef = useRef('');
  const driverLocationRef = useRef(null);
  const lastBboxCenterRef = useRef(null);
  const locationRequestedRef = useRef(false);

  const requestLocation = useCallback(({ force = false } = {}) => {
    if (locationRequestedRef.current && !force) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationStatus('unavailable');
      return;
    }
    locationRequestedRef.current = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        driverLocationRef.current = next;
        setDriverLocation(next);
        setLocationStatus('granted');
      },
      () => {
        setLocationStatus('denied');
      },
      { timeout: 6000, maximumAge: 120000, enableHighAccuracy: false }
    );
  }, []);

  const loadStations = useCallback(async ({ force = false, bbox, originOverride } = {}) => {
    // Prevent duplicate concurrent calls or infinite retries after failure
    if (!force && (hasFetchedRef.current || loadingRef.current)) return;

    const activeOrigin = originOverride || driverLocationRef.current;
    const effectiveBbox = bbox || bboxFromCoords(activeOrigin);

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    // Record bbox center BEFORE fetching so a failed/rate-limited call never loops
    if (activeOrigin) {
      lastBboxCenterRef.current = activeOrigin;
    }
    loadingRef.current = true;
    setLoading(true);
    setError('');
    errorRef.current = '';

    try {
      const elements = await fetchEVStations({
        ...(effectiveBbox || {}),
        signal: controller.signal,
      });
      setRawStations(elements);
      hasFetchedRef.current = true;
      setHasFetched(true);
      setLastFetchedAt(new Date());
      setTariffHour(new Date().getHours());
    } catch (err) {
      if (err.name === 'AbortError') return;
      const msg = err.message || 'Unable to fetch charging stations.';
      errorRef.current = msg;
      setError(msg);
      hasFetchedRef.current = true;
      setHasFetched(true);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  // Re-fetch ONCE when user's live GPS location arrives and is > 5 km from last queried area
  useEffect(() => {
    if (!driverLocation) return;
    const prev = lastBboxCenterRef.current;
    const movedFar =
      !prev ||
      calculateDistance(prev.lat, prev.lng, driverLocation.lat, driverLocation.lng) > 5;
    if (movedFar) {
      loadStations({ force: true, originOverride: driverLocation });
    }
  }, [driverLocation, loadStations]);

  // Refresh local tariff hour automatically every minute so Peak/Normal/Off-Peak flips cleanly
  useEffect(() => {
    const id = setInterval(() => {
      const currentHour = new Date().getHours();
      setTariffHour((prev) => (prev === currentHour ? prev : currentHour));
    }, 60 * 1000);
    return () => {
      clearInterval(id);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const refreshStations = useCallback(() => {
    return loadStations({ force: true });
  }, [loadStations]);

  const refreshTariffs = useCallback(() => {
    setTariffHour(new Date().getHours());
  }, []);

  const stations = useMemo(
    () =>
      enrichStationsWithTariffs(rawStations, {
        origin: driverLocation,
        baseRate,
        hour: tariffHour,
      }),
    [rawStations, driverLocation, baseRate, tariffHour]
  );

  const summary = useMemo(() => getPriceComparisonSummary(stations), [stations]);

  const value = useMemo(
    () => ({
      rawStations,
      stations,
      summary,
      loading,
      hasFetched,
      error,
      lastFetchedAt,
      baseRate,
      setBaseRate,
      tariffHour,
      driverLocation,
      locationStatus,
      requestLocation,
      loadStations,
      refreshStations,
      refreshTariffs,
    }),
    [
      rawStations,
      stations,
      summary,
      loading,
      hasFetched,
      error,
      lastFetchedAt,
      baseRate,
      tariffHour,
      driverLocation,
      locationStatus,
      requestLocation,
      loadStations,
      refreshStations,
      refreshTariffs,
    ]
  );

  return (
    <ChargingContext.Provider value={value}>
      {children}
    </ChargingContext.Provider>
  );
}

export function useCharging() {
  const ctx = useContext(ChargingContext);
  if (!ctx) throw new Error('useCharging must be used inside ChargingProvider');
  return ctx;
}
