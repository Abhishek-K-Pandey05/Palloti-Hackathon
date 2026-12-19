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
  MapPin,
  Navigation,
  Search,
  RefreshCw,
  AlertTriangle,
  Info,
  TrendingDown,
  LocateFixed,
  Truck,
  Battery,
  Clock,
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
import { BatteryBar, StatusBadge } from '../../components/UI';

function MapFocus({ coords, zoom = 13 }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.flyTo(coords, zoom, { duration: 0.6 });
  }, [coords, zoom, map]);
  return null;
}

function periodBadge(period) {
  if (period === 'Off-Peak') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (period === 'Peak') return 'bg-red-50 text-red-700 border-red-200';
  return 'bg-sky-50 text-sky-700 border-sky-200';
}

export default function ChargingStationsPage() {
  const [searchParams] = useSearchParams();
  const initialSort = searchParams.get('sort') === 'distance' ? 'distance' : 'price';

  const {
    stations: osmStations,
    loading: osmLoading,
    error: osmError,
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
  } = useCharging();

  const [vehicles, setVehicles] = useState([]);
  const [demoStations, setDemoStations] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [showVehicles, setShowVehicles] = useState(true);
  const [trackedVehicleId, setTrackedVehicleId] = useState('');
  const [focusTarget, setFocusTarget] = useState(null);

  const [search, setSearch] = useState('');
  const [connectorFilter, setConnectorFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all'); // all | osm | demo
  const [sortBy, setSortBy] = useState(initialSort);
  const [selectedStation, setSelectedStation] = useState(null);
  const [modalStation, setModalStation] = useState(null);
  const [navTarget, setNavTarget] = useState(null);

  const loadFleetAndDemoStations = () => {
    setLoadingVehicles(true);
    Promise.all([
      apiRequest('/tracking').catch(() => ({ vehicles: [] })),
      apiRequest('/charging-stations').catch(() => ({ stations: [] })),
    ])
      .then(([trkRes, chgRes]) => {
        setVehicles(trkRes.vehicles || []);
        setDemoStations(chgRes.stations || []);
      })
      .finally(() => setLoadingVehicles(false));
  };

  useEffect(() => {
    loadStations();
    loadFleetAndDemoStations();
  }, [loadStations]);

  const trackedVehicle = useMemo(
    () => vehicles.find((v) => v.id === trackedVehicleId) || null,
    [vehicles, trackedVehicleId]
  );

  // Origin for distance: tracked vehicle location -> browser GPS -> null
  const origin = useMemo(() => {
    if (trackedVehicle?.currentLocation) {
      return {
        lat: trackedVehicle.currentLocation.lat,
        lng: trackedVehicle.currentLocation.lng,
        label: `${trackedVehicle.plateNumber} (${trackedVehicle.driverName})`,
      };
    }
    if (driverLocation) {
      return {
        lat: driverLocation.lat,
        lng: driverLocation.lng,
        label: 'Your current location',
      };
    }
    return null;
  }, [trackedVehicle, driverLocation]);

  // Combine strictly-labeled OpenStreetMap Overpass stations + expanded Simulated demo hubs
  const allStations = useMemo(() => {
    const normalizedDemo = demoStations.map((s) => {
      const occupancy = getSessionOccupancy(s.id);
      const effectiveBase = Number(baseRate) > 0 ? Number(baseRate) : s.pricePerKwh || 15;
      const tariff = calculateLiveTariff(tariffHour, occupancy, effectiveBase);
      return {
        id: s.id,
        name: s.name,
        operator: s.location || 'Simulated Fleet Hub',
        latitude: s.lat,
        longitude: s.lng,
        connectors: s.totalPoints ?? null,
        connectorTypes: s.chargerType ? [s.chargerType] : [],
        chargingSpeed: s.chargingSpeedKw ? `${s.chargingSpeedKw} kW` : null,
        availablePoints: s.availablePoints,
        status: s.status,
        occupancy,
        occupancySource: 'Simulated occupancy',
        tariff,
        source: 'Simulated hub',
        isFallback: true,
        availabilityStatus: 'Simulated (demo data)',
        distanceKm: origin
          ? calculateDistance(origin.lat, origin.lng, s.lat, s.lng)
          : null,
      };
    });

    const normalizedOsm = osmStations.map((s) => ({
      ...s,
      distanceKm: origin
        ? calculateDistance(origin.lat, origin.lng, s.latitude, s.longitude)
        : s.distanceKm,
    }));

    return [...normalizedOsm, ...normalizedDemo];
  }, [osmStations, demoStations, origin, baseRate, tariffHour]);

  const comparison = useMemo(
    () => getPriceComparisonSummary(allStations),
    [allStations]
  );

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allStations.filter((s) => {
      const matchesSource =
        sourceFilter === 'all' ||
        (sourceFilter === 'osm' && s.source === 'OpenStreetMap') ||
        (sourceFilter === 'demo' && s.source === 'Simulated hub');
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.operator || '').toLowerCase().includes(q);
      const matchesConnector =
        connectorFilter === 'all' ||
        (s.connectorTypes || []).some((ct) =>
          ct.toLowerCase().includes(connectorFilter.toLowerCase())
        );
      return matchesSource && matchesSearch && matchesConnector;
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
  }, [allStations, search, connectorFilter, sourceFilter, sortBy]);

  const handleTrackVehicle = (v) => {
    setTrackedVehicleId(v.id);
    setSelectedStation(null);
    setNavTarget(null);
    setShowVehicles(true);
    if (v.currentLocation) {
      setFocusTarget({ coords: [v.currentLocation.lat, v.currentLocation.lng], zoom: 13 });
    }
  };

  const handleSelectStation = (s) => {
    setSelectedStation(s);
    setFocusTarget({ coords: [s.latitude, s.longitude], zoom: 13 });
  };

  const handleNavigate = (station) => {
    setSelectedStation(station);
    setNavTarget(station);
    setFocusTarget({ coords: [station.latitude, station.longitude], zoom: 13 });
  };

  const isLowBattery = trackedVehicle && trackedVehicle.batteryPercent < 25;

  return (
    <div className="space-y-5">
      {/* Data Transparency & Quick Actions Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-electric-500" />
            <strong>OSM:</strong> OpenStreetMap ({osmStations.length})
          </span>
          <span>
            <strong>Simulated hubs:</strong> {demoStations.length}
          </span>
          <span>
            <strong>Tariff:</strong> Estimated demo model
          </span>
          <span>
            <strong>Vehicles:</strong> Simulated GPS ({vehicles.length})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowVehicles((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
              showVehicles
                ? 'bg-electric-50 border-electric-100 text-electric-500'
                : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            {showVehicles ? `Tracking Vehicles (${vehicles.length})` : 'Show Vehicles'}
          </button>
          <button
            type="button"
            onClick={requestLocation}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-navy-900"
          >
            <LocateFixed className="h-3 w-3" />
            {locationStatus === 'granted' ? 'Location Active' : 'Use My Location'}
          </button>
          <button
            type="button"
            onClick={() => {
              refreshTariffs();
              refreshStations();
              loadFleetAndDemoStations();
            }}
            disabled={osmLoading || loadingVehicles}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white font-semibold"
          >
            <RefreshCw className={`h-3 w-3 ${osmLoading || loadingVehicles ? 'animate-spin' : ''}`} />
            Refresh All
          </button>
        </div>
      </div>

      {/* Price Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Lowest Estimated Price
            </p>
            <p className="text-2xl font-display font-bold text-electric-500 mt-1 tabular-nums">
              {comparison.cheapest ? `₹${comparison.cheapest.tariff.energyRate.toFixed(2)}` : '—'}
              {comparison.cheapest && (
                <span className="text-xs font-medium text-slate-500 ml-1">/ kWh</span>
              )}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[210px]">
              {comparison.cheapest ? comparison.cheapest.name : 'No station data loaded'}
            </p>
          </div>
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingDown className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Average Estimated Price
          </p>
          <p className="text-2xl font-display font-bold text-navy-900 mt-1 tabular-nums">
            {comparison.averagePrice !== null ? `₹${comparison.averagePrice.toFixed(2)}` : '—'}
            {comparison.averagePrice !== null && (
              <span className="text-xs font-medium text-slate-500 ml-1">/ kWh</span>
            )}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Demo base rate: ₹{Number(baseRate).toFixed(2)}/kWh
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Stations Available on Map
          </p>
          <p className="text-2xl font-display font-bold text-navy-900 mt-1 tabular-nums">
            {allStations.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {osmStations.length} OpenStreetMap · {demoStations.length} simulated
            {lastFetchedAt
              ? ` · ${lastFetchedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : ''}
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Track Vehicle
          </label>
          <select
            value={trackedVehicleId}
            onChange={(e) => {
              const id = e.target.value;
              setTrackedVehicleId(id);
              const v = vehicles.find((item) => item.id === id);
              if (v) handleTrackVehicle(v);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900"
          >
            <option value="">All Vehicles (No focus)</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.plateNumber} ({v.batteryPercent}% SoC)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Demo Base Rate (₹/kWh)
          </label>
          <input
            type="number"
            min="1"
            step="0.5"
            value={baseRate}
            onChange={(e) => setBaseRate(Math.max(1, Number(e.target.value) || 15))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-navy-900"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Search Station
          </label>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or area..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Source Filter
          </label>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900"
          >
            <option value="all">All Sources ({allStations.length})</option>
            <option value="osm">OpenStreetMap ({osmStations.length})</option>
            <option value="demo">Simulated Hubs ({demoStations.length})</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Connector
          </label>
          <select
            value={connectorFilter}
            onChange={(e) => setConnectorFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900"
          >
            <option value="all">All Connectors</option>
            <option value="ccs">CCS / DC Fast</option>
            <option value="type 2">Type 2</option>
            <option value="chademo">CHAdeMO</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Sort By
          </label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900"
          >
            <option value="price">Lowest Estimated Price</option>
            <option value="distance">Nearest Distance</option>
          </select>
        </div>
      </div>

      {/* Low Battery Warning (< 25%) */}
      {isLowBattery && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs text-red-900">
              <p className="font-semibold">
                Low Battery Warning — {trackedVehicle.plateNumber} at {trackedVehicle.batteryPercent}% SoC
              </p>
              <p className="mt-0.5">
                Compare nearest and cheapest estimated charging options below:
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs shrink-0">
            {comparison.nearest && (
              <button
                type="button"
                onClick={() => handleNavigate(comparison.nearest)}
                className="px-3 py-1.5 rounded-xl bg-white border border-red-300 text-red-800 font-semibold hover:bg-red-100"
              >
                Nearest: {comparison.nearest.distanceKm} km
              </button>
            )}
            {comparison.cheapest && (
              <button
                type="button"
                onClick={() => handleNavigate(comparison.cheapest)}
                className="px-3 py-1.5 rounded-xl bg-electric-500 text-white font-semibold hover:bg-electric-600"
              >
                Cheapest: ₹{comparison.cheapest.tariff.energyRate.toFixed(2)}/kWh
              </button>
            )}
          </div>
        </div>
      )}

      {osmError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            OpenStreetMap Overpass API could not be reached ({osmError}). Showing {demoStations.length} simulated fleet hubs instead.
          </span>
          <button
            type="button"
            onClick={refreshStations}
            className="underline font-semibold shrink-0"
          >
            Retry OSM
          </button>
        </div>
      )}

      {/* Map + Station List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Map (Charging Stations + Trackable Fleet Vehicles) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-[540px] relative">
          <MapContainer center={NAGPUR_CENTER} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {focusTarget && <MapFocus coords={focusTarget.coords} zoom={focusTarget.zoom} />}

            {/* Route Polyline from tracked vehicle / origin to navigated station */}
            {origin && navTarget && (
              <Polyline
                positions={[
                  [origin.lat, origin.lng],
                  [navTarget.latitude, navTarget.longitude],
                ]}
                pathOptions={{ color: '#0F213D', weight: 4, dashArray: '6 6' }}
              />
            )}

            {/* Charging Station Markers */}
            {filteredStations.map((s) => (
              <Marker
                key={s.id}
                position={[s.latitude, s.longitude]}
                icon={createStationIcon(
                  comparison.cheapest?.id === s.id
                    ? 'available'
                    : s.status === 'full'
                      ? 'full'
                      : 'busy'
                )}
                eventHandlers={{ click: () => handleSelectStation(s) }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[175px]">
                    <p className="font-semibold text-navy-900">{s.name}</p>
                    <p className="text-[10px] text-slate-500">{s.source}</p>
                    <p className="font-bold text-electric-500">
                      ₹{s.tariff.energyRate.toFixed(2)}/kWh ({s.tariff.period})
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {s.chargingSpeed || 'Speed N/A'} · Sim. occ: {s.occupancy}%
                    </p>
                    <button
                      type="button"
                      onClick={() => setModalStation(s)}
                      className="mt-1 px-2.5 py-1 rounded-lg bg-electric-500 text-white text-[10px] font-semibold"
                    >
                      View Details
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Trackable Fleet Vehicle Markers */}
            {showVehicles &&
              vehicles.map((v) => (
                <Marker
                  key={v.id}
                  position={[v.currentLocation.lat, v.currentLocation.lng]}
                  icon={createVehicleIcon(v.status, trackedVehicleId === v.id)}
                  eventHandlers={{ click: () => handleTrackVehicle(v) }}
                >
                  <Popup>
                    <div className="text-xs space-y-1 min-w-[175px]">
                      <p className="font-bold text-navy-900">{v.plateNumber}</p>
                      <p className="text-slate-600">{v.driverName} ({v.driverId})</p>
                      <p className="text-slate-600">
                        Battery: <strong>{v.batteryPercent}%</strong> · Speed: <strong>{v.speedKmh} km/h</strong>
                      </p>
                      <p className="text-[10px] text-slate-500">{v.currentLocation.name}</p>
                      {v.destination && (
                        <p className="text-[10px] text-skyaccent-700 font-medium">
                          → {v.destination} {v.etaMinutes ? `(${v.etaMinutes} min)` : ''}
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
          </MapContainer>
        </div>

        {/* Right Column: Tracked Vehicle Card (when selected) + Charging Stations List */}
        <div className="lg:col-span-5 space-y-3 max-h-[540px] overflow-y-auto pr-1">
          {trackedVehicle && (
            <div className="bg-electric-50/70 rounded-2xl border border-electric-100 p-4 shadow-sm space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-electric-500">
                    Tracking Vehicle (Simulated GPS)
                  </p>
                  <h3 className="text-base font-display font-semibold text-navy-900">
                    {trackedVehicle.plateNumber}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {trackedVehicle.driverName} · {trackedVehicle.model}
                  </p>
                </div>
                <StatusBadge status={trackedVehicle.status} />
              </div>

              <div className="bg-white rounded-xl p-2.5 border border-slate-200/80 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Battery className="h-3.5 w-3.5" /> Charge
                  </span>
                  <span className="font-semibold text-navy-900">{trackedVehicle.estimatedRangeKm} km range</span>
                </div>
                <BatteryBar percent={trackedVehicle.batteryPercent} size="sm" />
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Navigation className="h-3 w-3" /> {trackedVehicle.speedKmh} km/h
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {trackedVehicle.etaMinutes ? `ETA ${trackedVehicle.etaMinutes} min` : 'Stationary'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  {trackedVehicle.currentLocation?.name}
                  {trackedVehicle.destination ? ` → ${trackedVehicle.destination}` : ''}
                </p>
              </div>
            </div>
          )}

          {filteredStations.map((s) => {
            const isCheapest = comparison.cheapest?.id === s.id;
            return (
              <div
                key={s.id}
                onClick={() => handleSelectStation(s)}
                className={`bg-white rounded-2xl border p-4 shadow-sm transition-all cursor-pointer ${
                  selectedStation?.id === s.id
                    ? 'border-electric-500 ring-2 ring-electric-500/15'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      {isCheapest && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                          Lowest Est. Price
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${periodBadge(
                          s.tariff.period
                        )}`}
                      >
                        {s.tariff.period}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-medium">
                        {s.source}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-navy-900 text-sm truncate">
                      {s.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{s.operator}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-display font-bold text-electric-500 tabular-nums">
                      ₹{s.tariff.energyRate.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-slate-400">Est. / kWh</p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] bg-slate-50 rounded-xl p-2.5">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Distance</span>
                    <span className="font-semibold text-navy-900">
                      {s.distanceKm !== null ? `${s.distanceKm} km` : 'Not avail.'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Points</span>
                    <span className="font-semibold text-navy-900">
                      {s.availablePoints !== undefined
                        ? `${s.availablePoints}/${s.connectors}`
                        : s.connectors !== null
                          ? s.connectors
                          : 'Not avail.'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Speed</span>
                    <span className="font-semibold text-navy-900">
                      {s.chargingSpeed || 'Not avail.'}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Sim. occ: {s.occupancy}%
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setModalStation(s);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 text-navy-900 font-semibold hover:bg-slate-50"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNavigate(s);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-electric-500 text-white font-semibold hover:bg-electric-600 inline-flex items-center gap-1"
                    >
                      <Navigation className="h-3 w-3" /> Navigate
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Fleet Vehicle Tracker Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display font-semibold text-navy-900 text-sm inline-flex items-center gap-2">
            <Truck className="h-4 w-4 text-electric-500" />
            Track Fleet Vehicles ({vehicles.length})
          </h3>
          <div className="hidden sm:flex items-center gap-3 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-sky-500" /> On Delivery
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Charging
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" /> Maintenance
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {vehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => handleTrackVehicle(v)}
              className={`text-left rounded-xl border p-3 transition-all text-xs ${
                trackedVehicleId === v.id
                  ? 'border-electric-500 bg-electric-50/70 ring-1 ring-electric-500/20'
                  : 'border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-navy-900">{v.plateNumber}</span>
                <span className="font-bold tabular-nums text-electric-500">{v.batteryPercent}%</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">{v.driverName}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <StatusBadge status={v.status} />
                <span className="text-[10px] text-slate-400">{v.speedKmh} km/h</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Charging Cost Calculator */}
      <ChargingCostCalculator
        stations={filteredStations.length ? filteredStations : allStations}
        defaultStationId={selectedStation?.id || comparison.cheapest?.id}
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
