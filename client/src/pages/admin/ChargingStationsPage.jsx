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
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useCharging } from '../../context/ChargingContext';
import { createStationIcon, createVehicleIcon, NAGPUR_CENTER } from '../../lib/mapIcons';
import { calculateDistance, getPriceComparisonSummary } from '../../evTariffApi';
import ChargingCostCalculator from '../../components/ChargingCostCalculator';
import ChargingStationModal from '../../components/ChargingStationModal';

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
    stations: contextStations,
    loading,
    error,
    lastFetchedAt,
    baseRate,
    setBaseRate,
    driverLocation,
    locationStatus,
    requestLocation,
    loadStations,
    refreshStations,
    refreshTariffs,
  } = useCharging();

  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [search, setSearch] = useState('');
  const [connectorFilter, setConnectorFilter] = useState('all');
  const [sortBy, setSortBy] = useState(initialSort);
  const [selectedStation, setSelectedStation] = useState(null);
  const [modalStation, setModalStation] = useState(null);
  const [navTarget, setNavTarget] = useState(null);

  useEffect(() => {
    loadStations();
    apiRequest('/vehicles')
      .then((res) => setVehicles(res.vehicles || []))
      .catch(() => {});
  }, [loadStations]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  // Origin for distance: selected vehicle location -> browser GPS -> null
  const origin = useMemo(() => {
    if (selectedVehicle?.currentLocation) {
      return {
        lat: selectedVehicle.currentLocation.lat,
        lng: selectedVehicle.currentLocation.lng,
        label: `${selectedVehicle.plateNumber} location`,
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
  }, [selectedVehicle, driverLocation]);

  // Recalculate distances cleanly against chosen origin (without calling Overpass again)
  const enrichedStations = useMemo(() => {
    return contextStations.map((s) => ({
      ...s,
      distanceKm: origin
        ? calculateDistance(origin.lat, origin.lng, s.latitude, s.longitude)
        : s.distanceKm,
    }));
  }, [contextStations, origin]);

  const comparison = useMemo(
    () => getPriceComparisonSummary(enrichedStations),
    [enrichedStations]
  );

  const filteredStations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedStations.filter((s) => {
      const matchesSearch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.operator || '').toLowerCase().includes(q);
      const matchesConnector =
        connectorFilter === 'all' ||
        (s.connectorTypes || []).some((ct) =>
          ct.toLowerCase().includes(connectorFilter.toLowerCase())
        );
      return matchesSearch && matchesConnector;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'distance') {
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
      }
      // Lowest estimated price first; tie-break by nearest distance when available
      const diff = a.tariff.energyRate - b.tariff.energyRate;
      if (Math.abs(diff) > 0.001) return diff;
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return 0;
    });
  }, [enrichedStations, search, connectorFilter, sortBy]);

  useEffect(() => {
    if (selectedStation) {
      const updated = enrichedStations.find((s) => s.id === selectedStation.id);
      if (updated) setSelectedStation(updated);
    }
  }, [enrichedStations, selectedStation]);

  const handleNavigate = (station) => {
    setSelectedStation(station);
    setNavTarget(station);
  };

  const isLowBattery = selectedVehicle && selectedVehicle.batteryPercent < 25;

  return (
    <div className="space-y-5">
      {/* Data Transparency Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-electric-500" />
            <strong>Stations:</strong> OpenStreetMap data
          </span>
          <span><strong>Occupancy:</strong> Simulated occupancy</span>
          <span><strong>Tariff:</strong> Estimated demonstration price</span>
          <span><strong>Availability:</strong> Not verified live</span>
        </div>
        <div className="flex items-center gap-2">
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
            }}
            disabled={loading}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white font-semibold"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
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
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[200px]">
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
            Stations Compared
          </p>
          <p className="text-2xl font-display font-bold text-navy-900 mt-1 tabular-nums">
            {comparison.count}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {lastFetchedAt
              ? `Updated ${lastFetchedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Fetched via Overpass API'}
          </p>
        </div>
      </div>

      {/* Controls Bar: Vehicle, Base Rate, Search, Connector Filter, Sort */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Compare From Vehicle
          </label>
          <select
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900"
          >
            <option value="">Default / My Location</option>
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
            Search Station / Operator
          </label>
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
            Connector Filter
          </label>
          <select
            value={connectorFilter}
            onChange={(e) => setConnectorFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900"
          >
            <option value="all">All Connectors</option>
            <option value="type 2">Type 2</option>
            <option value="ccs">CCS</option>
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
                Low Battery Warning — {selectedVehicle.plateNumber} at {selectedVehicle.batteryPercent}% SoC
              </p>
              <p className="mt-0.5">
                Availability is not verified live. Compare estimated options below:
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

      {/* Missing Location Notice */}
      {!origin && locationStatus !== 'idle' && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
          Location permission is unavailable — showing estimated prices without distance sorting. Enable location or select a vehicle to find the cheapest nearby option.
        </div>
      )}

      {/* Map + Station List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Map */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-[520px] relative">
          <MapContainer center={NAGPUR_CENTER} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {selectedStation && (
              <MapFocus coords={[selectedStation.latitude, selectedStation.longitude]} zoom={13} />
            )}
            {origin && (
              <Marker
                position={[origin.lat, origin.lng]}
                icon={createVehicleIcon('on_delivery', true)}
              >
                <Popup>
                  <div className="text-xs font-semibold">{origin.label}</div>
                </Popup>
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
            {filteredStations.map((s) => (
              <Marker
                key={s.id}
                position={[s.latitude, s.longitude]}
                icon={createStationIcon(
                  comparison.cheapest?.id === s.id ? 'available' : 'busy'
                )}
                eventHandlers={{ click: () => setSelectedStation(s) }}
              >
                <Popup>
                  <div className="text-xs space-y-1 min-w-[160px]">
                    <p className="font-semibold text-navy-900">{s.name}</p>
                    <p className="text-slate-500">{s.operator}</p>
                    <p className="font-bold text-electric-500">
                      ₹{s.tariff.energyRate.toFixed(2)}/kWh ({s.tariff.period})
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Estimated price · Simulated occ: {s.occupancy}%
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
          </MapContainer>
        </div>

        {/* Station List */}
        <div className="lg:col-span-5 space-y-3 max-h-[520px] overflow-y-auto pr-1">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              <RefreshCw className="h-6 w-6 mx-auto mb-2 animate-spin text-electric-500" />
              Fetching OpenStreetMap charging stations...
            </div>
          ) : error ? (
            <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
              <AlertTriangle className="h-7 w-7 mx-auto text-red-500" />
              <p className="text-sm font-semibold text-navy-900">
                Charging price information is currently unavailable.
              </p>
              <p className="text-xs text-slate-500">{error}</p>
              <button
                type="button"
                onClick={refreshStations}
                className="px-4 py-2 rounded-xl bg-electric-500 text-white text-xs font-semibold hover:bg-electric-600"
              >
                Retry Fetch
              </button>
            </div>
          ) : filteredStations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2">
              <Zap className="h-6 w-6 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-navy-900">No matching stations found</p>
              <p className="text-xs text-slate-500">
                Try clearing your search/filter or refreshing OpenStreetMap data.
              </p>
            </div>
          ) : (
            filteredStations.map((s) => {
              const isCheapest = comparison.cheapest?.id === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedStation(s)}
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
                        {s.distanceKm !== null ? `${s.distanceKm} km` : 'Not available'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Connectors</span>
                      <span className="font-semibold text-navy-900">
                        {s.connectors !== null ? s.connectors : 'Not available'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Speed</span>
                      <span className="font-semibold text-navy-900">
                        {s.chargingSpeed || 'Not available'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> Sim. occ: {s.occupancy}% · OpenStreetMap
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
            })
          )}
        </div>
      </div>

      {/* Charging Cost Calculator */}
      <ChargingCostCalculator
        stations={filteredStations.length ? filteredStations : enrichedStations}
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
