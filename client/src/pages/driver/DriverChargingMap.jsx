import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from 'react-leaflet';
import {
  Zap,
  Navigation,
  Search,
  RefreshCw,
  AlertTriangle,
  LocateFixed,
  Info,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useCharging } from '../../context/ChargingContext';
import { createStationIcon, createVehicleIcon, NAGPUR_CENTER } from '../../lib/mapIcons';
import {
  calculateDistance,
  calculateLiveTariff,
  getPriceComparisonSummary,
  getSessionOccupancy,
} from '../../evTariffApi';
import ChargingCostCalculator from '../../components/ChargingCostCalculator';
import ChargingStationModal from '../../components/ChargingStationModal';

function FocusStation({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.flyTo(coords, 14, { duration: 0.6 });
  }, [coords, map]);
  return null;
}

function periodBadge(period) {
  if (period === 'Off-Peak') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (period === 'Peak') return 'bg-red-50 text-red-700 border-red-200';
  return 'bg-sky-50 text-sky-700 border-sky-200';
}

export default function DriverChargingMap() {
  const [searchParams] = useSearchParams();
  const initialSort = searchParams.get('sort') === 'distance' ? 'distance' : 'price';
  const paramStationId = searchParams.get('station');
  const shouldNavigate = searchParams.get('navigate') === '1';

  const {
    stations: contextStations,
    loading,
    error,
    driverLocation,
    locationStatus,
    requestLocation,
    loadStations,
    refreshStations,
    refreshTariffs,
  } = useCharging();

  const [vehicle, setVehicle] = useState(null);
  const [demoStations, setDemoStations] = useState([]);
  const [search, setSearch] = useState('');
  const [connectorFilter, setConnectorFilter] = useState('all');
  const [sortBy, setSortBy] = useState(initialSort);
  const [selected, setSelected] = useState(null);
  const [navTarget, setNavTarget] = useState(null);
  const [modalStation, setModalStation] = useState(null);

  useEffect(() => {
    loadStations();
    requestLocation();
    apiRequest('/driver/dashboard')
      .then((res) => setVehicle(res.vehicle || null))
      .catch(() => {});
    apiRequest('/charging-stations')
      .then((res) => setDemoStations(res.stations || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const origin = useMemo(() => {
    if (driverLocation) return driverLocation;
    if (vehicle?.currentLocation) {
      return { lat: vehicle.currentLocation.lat, lng: vehicle.currentLocation.lng };
    }
    return null;
  }, [driverLocation, vehicle]);

  const enriched = useMemo(() => {
    const hour = new Date().getHours();
    const osm = contextStations.map((s) => ({
      ...s,
      distanceKm: origin
        ? calculateDistance(origin.lat, origin.lng, s.latitude, s.longitude)
        : s.distanceKm,
    }));
    const demo = demoStations.map((s) => {
      const occupancy = getSessionOccupancy(s.id);
      return {
        id: s.id,
        name: s.name,
        operator: s.location || 'Simulated Fleet Hub',
        latitude: s.lat,
        longitude: s.lng,
        connectors: s.totalPoints ?? null,
        connectorTypes: s.chargerType ? [s.chargerType] : [],
        chargingSpeed: s.chargingSpeedKw ? `${s.chargingSpeedKw} kW` : null,
        occupancy,
        occupancySource: 'Simulated occupancy',
        tariff: calculateLiveTariff(hour, occupancy, 15),
        source: 'Simulated hub',
        isFallback: true,
        availabilityStatus: 'Simulated (demo data)',
        distanceKm: origin
          ? calculateDistance(origin.lat, origin.lng, s.lat, s.lng)
          : null,
      };
    });
    return [...osm, ...demo];
  }, [contextStations, demoStations, origin]);

  const comparison = useMemo(() => getPriceComparisonSummary(enriched), [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enriched.filter((s) => {
      const okQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.operator || '').toLowerCase().includes(q);
      const okC =
        connectorFilter === 'all' ||
        (s.connectorTypes || []).some((ct) =>
          ct.toLowerCase().includes(connectorFilter.toLowerCase())
        );
      return okQ && okC;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'distance') {
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
      }
      const diff = a.tariff.energyRate - b.tariff.energyRate;
      if (Math.abs(diff) > 0.001) return diff;
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
      return 0;
    });
  }, [enriched, search, connectorFilter, sortBy]);

  useEffect(() => {
    if (paramStationId && enriched.length) {
      const found = enriched.find((s) => String(s.id) === String(paramStationId));
      if (found) {
        setSelected(found);
        if (shouldNavigate) setNavTarget(found);
      }
    }
  }, [paramStationId, shouldNavigate, enriched]);

  const handleNavigate = (station) => {
    setSelected(station);
    setNavTarget(station);
  };

  const isLowBattery = vehicle && vehicle.batteryPercent < 25;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display font-semibold text-navy-900 text-base">
            Energy &amp; Charging Stations
          </h1>
          <p className="text-[11px] text-slate-500">
            OpenStreetMap data · Estimated demo tariffs · Availability not verified live
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            refreshTariffs();
            refreshStations();
          }}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl bg-electric-500 text-white text-xs font-semibold inline-flex items-center gap-1"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Low Battery Warning (< 25%) */}
      {isLowBattery && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <p className="font-semibold">
              Low Battery ({vehicle.batteryPercent}%) — compare nearest &amp; cheapest estimated stations below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {comparison.nearest && (
              <button
                type="button"
                onClick={() => handleNavigate(comparison.nearest)}
                className="px-2.5 py-1 rounded-lg bg-white border border-red-300 font-semibold text-red-800"
              >
                Nearest: {comparison.nearest.distanceKm} km
              </button>
            )}
            {comparison.cheapest && (
              <button
                type="button"
                onClick={() => handleNavigate(comparison.cheapest)}
                className="px-2.5 py-1 rounded-lg bg-electric-500 text-white font-semibold"
              >
                Cheapest: ₹{comparison.cheapest.tariff.energyRate.toFixed(2)}/kWh
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search / Filter / Sort */}
      <div className="grid grid-cols-2 gap-2">
        <div className="relative col-span-2">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search station or operator..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          />
        </div>
        <select
          value={connectorFilter}
          onChange={(e) => setConnectorFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
        >
          <option value="all">All Connectors</option>
          <option value="type 2">Type 2</option>
          <option value="ccs">CCS</option>
          <option value="chademo">CHAdeMO</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
        >
          <option value="price">Lowest Est. Price</option>
          <option value="distance">Nearest Distance</option>
        </select>
      </div>

      {!driverLocation && locationStatus !== 'idle' && (
        <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[11px] text-sky-900 flex items-center justify-between gap-2">
          <span>Enable location for nearest-distance sorting.</span>
          <button
            type="button"
            onClick={requestLocation}
            className="inline-flex items-center gap-1 font-semibold underline shrink-0"
          >
            <LocateFixed className="h-3 w-3" /> Retry
          </button>
        </div>
      )}

      {/* Map */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm h-[260px]">
        <MapContainer center={NAGPUR_CENTER} zoom={12} className="h-full w-full">
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {selected && <FocusStation coords={[selected.latitude, selected.longitude]} />}
          {origin && (
            <Marker position={[origin.lat, origin.lng]} icon={createVehicleIcon('on_delivery', true)}>
              <Popup>Your location</Popup>
            </Marker>
          )}
          {origin && navTarget && (
            <Polyline
              positions={[
                [origin.lat, origin.lng],
                [navTarget.latitude, navTarget.longitude],
              ]}
              pathOptions={{ color: '#0F213D', weight: 4, dashArray: '6 6' }}
            />
          )}
          {filtered.map((s) => (
            <Marker
              key={s.id}
              position={[s.latitude, s.longitude]}
              icon={createStationIcon(comparison.cheapest?.id === s.id ? 'available' : 'busy')}
              eventHandlers={{ click: () => setSelected(s) }}
            >
              <Popup>
                <div className="text-xs">
                  <p className="font-semibold">{s.name}</p>
                  <p className="font-bold text-electric-500">
                    ₹{s.tariff.energyRate.toFixed(2)}/kWh ({s.tariff.period})
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Transparency note */}
      <p className="text-[10px] text-slate-500 flex items-center gap-1">
        <Info className="h-3 w-3 shrink-0" />
        Occupancy is simulated. Prices use SankalpEV demonstration model (₹15/kWh base).
      </p>

      {/* Station Cards */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
          Loading OpenStreetMap charging stations...
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-red-200 p-5 text-center space-y-2">
          <p className="text-xs font-semibold text-navy-900">
            Charging price information is currently unavailable.
          </p>
          <button
            type="button"
            onClick={refreshStations}
            className="px-3.5 py-1.5 rounded-xl bg-electric-500 text-white text-xs font-semibold"
          >
            Refresh
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className={`bg-white rounded-2xl border p-4 shadow-sm ${
                selected?.id === s.id
                  ? 'border-electric-500 ring-2 ring-electric-500/15'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    {comparison.cheapest?.id === s.id && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                        Lowest Est.
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${periodBadge(
                        s.tariff.period
                      )}`}
                    >
                      {s.tariff.period}
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-navy-900 text-sm truncate">
                    {s.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">{s.operator}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-base font-display font-bold text-electric-500 tabular-nums">
                    ₹{s.tariff.energyRate.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-slate-400">Est. / kWh</p>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px] bg-slate-50 rounded-xl p-2">
                <div>
                  <span className="text-[10px] text-slate-400 block">Distance</span>
                  <span className="font-semibold text-navy-900">
                    {s.distanceKm !== null ? `${s.distanceKm} km` : 'N/A'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Speed</span>
                  <span className="font-semibold text-navy-900">
                    {s.chargingSpeed || 'Not avail.'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Sim. Occ</span>
                  <span className="font-semibold text-navy-900">{s.occupancy}%</span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setModalStation(s)}
                  className="py-2 rounded-xl border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                >
                  View Station
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate(s)}
                  className="py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Navigate
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charging Cost Calculator */}
      <ChargingCostCalculator
        stations={filtered.length ? filtered : enriched}
        defaultStationId={selected?.id || comparison.cheapest?.id}
      />

      {/* Station Details Modal */}
      <ChargingStationModal
        station={modalStation}
        onClose={() => setModalStation(null)}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
