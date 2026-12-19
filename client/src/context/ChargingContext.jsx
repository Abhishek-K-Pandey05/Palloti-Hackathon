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
} from '../evTariffApi';

const ChargingContext = createContext(null);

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

  const abortRef = useRef(null);

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationStatus('unavailable');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDriverLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocationStatus('granted');
      },
      () => {
        setLocationStatus('denied');
      },
      { timeout: 6000, maximumAge: 120000 }
    );
  }, []);

  const loadStations = useCallback(async ({ force = false, bbox } = {}) => {
    if (hasFetched && !force && !error) return;
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const elements = await fetchEVStations({
        ...(bbox || {}),
        signal: controller.signal,
      });
      setRawStations(elements);
      setHasFetched(true);
      setLastFetchedAt(new Date());
      setTariffHour(new Date().getHours());
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Unable to fetch charging stations.');
      setHasFetched(true);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
    }
  }, [hasFetched, error]);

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
      refreshStations: () => loadStations({ force: true }),
      refreshTariffs: () => setTariffHour(new Date().getHours()),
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
