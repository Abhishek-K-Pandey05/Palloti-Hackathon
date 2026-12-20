import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import {
  BatteryCharging,
  Map as MapIcon,
  ArrowRight,
  Bell,
  Truck,
  CheckCircle2,
  Clock,
  Navigation,
  RefreshCw,
  Maximize2,
  Minimize2,
  LocateFixed,
  TrendingDown,
  User,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { subscribeToTable } from '../../lib/supabase';
import { useCharging } from '../../context/ChargingContext';
import { calculateDistance, getPriceComparisonSummary } from '../../evTariffApi';
import {
  createPinIcon,
  createStationIcon,
  createVehicleIcon,
  NAGPUR_CENTER,
} from '../../lib/mapIcons';
import { BatteryBar, StatusBadge } from '../../components/UI';
import ChargingStationModal from '../../components/ChargingStationModal';

function RecenterController({ target, trigger }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 13, { duration: 0.6 });
  }, [target, trigger, map]);
  return null;
}

export default function DriverDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [modalStation, setModalStation] = useState(null);
  const [mapMaximized, setMapMaximized] = useState(false);
  const [recenterTick, setRecenterTick] = useState(0);

  const {
    stations: contextStations,
    loading: chargingLoading,
    error: chargingError,
    driverLocation,
    locationStatus,
    requestLocation,
    loadStations,
    refreshStations,
  } = useCharging();

  const loadDashboard = () => {
    setLoadError('');
    apiRequest('/driver/dashboard')
      .then(setData)
      .catch((err) => setLoadError(err.message || 'Unable to load dashboard.'));
  };

  useEffect(() => {
    loadDashboard();
    loadStations();
    requestLocation();
    const unsubNotif = subscribeToTable('notifications', loadDashboard);
    const unsubDel = subscribeToTable('deliveries', loadDashboard);
    return () => {
      unsubNotif();
      unsubDel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vehicle = data?.vehicle || null;

  const origin = useMemo(() => {
    if (driverLocation) return driverLocation;
    if (vehicle?.currentLocation) {
      return { lat: vehicle.currentLocation.lat, lng: vehicle.currentLocation.lng };
    }
    return null;
  }, [driverLocation, vehicle]);

  const enrichedStations = useMemo(
    () =>
      contextStations.map((s) => ({
        ...s,
        distanceKm: origin
          ? calculateDistance(origin.lat, origin.lng, s.latitude, s.longitude)
          : s.distanceKm,
      })),
    [contextStations, origin]
  );

  const priceSummary = useMemo(
    () => getPriceComparisonSummary(enrichedStations),
    [enrichedStations]
  );

  if (loadError && !data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3 shadow-sm">
        <p className="text-sm font-semibold text-red-700">{loadError}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-4 py-2 rounded-xl bg-electric-500 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        <div className="h-24 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const { driver, stats, activeDelivery } = data;
  const cheapest = priceSummary.cheapest;
  const mapCenter = origin ? [origin.lat, origin.lng] : NAGPUR_CENTER;

  return (
    <div className="space-y-4">
      {/* 1. Header with Greeting, Notifications, Profile Shortcut & 2. Compact Battery Status */}
      <div className="bg-gradient-to-br from-white via-blue-50/55 to-sky-50/65 border border-slate-200 text-navy-900 rounded-2xl p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Delivery Partner</p>
            <h1 className="text-xl font-display font-semibold mt-0.5 text-navy-900">
              {driver.name}
            </h1>
            <p className="text-xs text-slate-600 font-mono mt-0.5">
              {driver.driverId} · {vehicle?.plateNumber || 'Unassigned'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/driver/alerts"
              className="relative p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {stats.unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-electric-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {stats.unreadNotifications}
                </span>
              )}
            </Link>
            <Link
              to="/driver/profile"
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900"
              aria-label="Profile"
            >
              <User className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {vehicle && (
          <div className="mt-4 bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <BatteryCharging className="h-4 w-4 text-electric-600" />
                Current Battery
              </span>
              <StatusBadge status={vehicle.status} />
            </div>
            <div className="flex items-end justify-between gap-4">
              <div className="flex-1">
                <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full ${
                      vehicle.batteryPercent >= 60
                        ? 'bg-emerald-500'
                        : vehicle.batteryPercent >= 30
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                    }`}
                    style={{ width: `${vehicle.batteryPercent}%` }}
                  />
                </div>
              </div>
              <span className="text-2xl font-display font-bold leading-none text-navy-900">
                {vehicle.batteryPercent}%
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>Est. range: {vehicle.estimatedRangeKm} km</span>
              <span>Health: {vehicle.batteryHealth}% SoH</span>
            </div>
          </div>
        )}
      </div>

      {/* 2.5 Quick Access: Delivery Map, Charging Map & Alerts from Higher Authority */}
      <div className="grid grid-cols-3 gap-2.5">
        <Link
          to="/driver/map"
          className="bg-white hover:bg-blue-50/60 border border-slate-200 rounded-2xl p-3 text-center shadow-sm transition-colors"
        >
          <div className="h-9 w-9 rounded-xl bg-electric-50 text-electric-600 flex items-center justify-center mx-auto">
            <MapIcon className="h-4 w-4" />
          </div>
          <p className="text-[11px] font-semibold text-navy-900 mt-1.5 leading-tight">
            Delivery Map
          </p>
        </Link>
        <Link
          to="/driver/charging"
          className="bg-white hover:bg-emerald-50/60 border border-slate-200 rounded-2xl p-3 text-center shadow-sm transition-colors"
        >
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <BatteryCharging className="h-4 w-4" />
          </div>
          <p className="text-[11px] font-semibold text-navy-900 mt-1.5 leading-tight">
            Charging Map
          </p>
        </Link>
        <Link
          to="/driver/alerts"
          className="relative bg-white hover:bg-amber-50/60 border border-slate-200 rounded-2xl p-3 text-center shadow-sm transition-colors"
        >
          {stats.unreadNotifications > 0 && (
            <span className="absolute top-1.5 right-2 h-4 min-w-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
              {stats.unreadNotifications}
            </span>
          )}
          <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Bell className="h-4 w-4" />
          </div>
          <p className="text-[11px] font-semibold text-navy-900 mt-1.5 leading-tight">
            Authority Alerts
          </p>
        </Link>
      </div>

      {/* 3. NEW: Lowest Charging Price Dashboard Card */}
      <div className="bg-white rounded-2xl border border-emerald-200/90 p-4 shadow-sm space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingDown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-navy-900 text-sm">
                Lowest Charging Price
              </h2>
              <p className="text-[11px] text-slate-500">
                Find affordable charging near you
              </p>
            </div>
          </div>
          <Link
            to="/driver/charging?sort=price"
            className="text-[11px] font-semibold text-electric-500 hover:underline shrink-0 inline-flex items-center gap-0.5"
          >
            View All Prices <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {chargingLoading && !cheapest ? (
          <div className="p-3 rounded-xl bg-slate-50 text-xs text-slate-500 flex items-center gap-2">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-electric-500" />
            Finding lowest estimated charging prices...
          </div>
        ) : chargingError || !cheapest ? (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Charging price information is currently unavailable.
            </p>
            <button
              type="button"
              onClick={refreshStations}
              className="px-2.5 py-1 rounded-lg bg-electric-500 text-white text-[11px] font-semibold shrink-0"
            >
              Refresh
            </button>
          </div>
        ) : (
          <>
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                    Estimated {cheapest.tariff.period} Price
                  </span>
                  <p className="mt-1.5 font-display font-semibold text-navy-900 text-sm truncate">
                    {cheapest.name}
                  </p>
                  {cheapest.operator && cheapest.operator !== 'Operator unavailable' && (
                    <p className="text-[11px] text-slate-600 truncate">{cheapest.operator}</p>
                  )}
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {cheapest.distanceKm !== null
                      ? `${cheapest.distanceKm} km away`
                      : 'Enable location for distance sorting'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-2xl font-display font-bold text-emerald-700 tabular-nums leading-none">
                    ₹{cheapest.tariff.energyRate.toFixed(2)}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1">per kWh</p>
                  <p className="text-[9px] text-slate-400">Estimated price</p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setModalStation(cheapest)}
                  className="py-2 rounded-xl bg-white border border-slate-300 text-navy-900 text-xs font-semibold hover:bg-slate-50"
                >
                  View Station
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/driver/charging?station=${encodeURIComponent(cheapest.id)}&navigate=1`)
                  }
                  className="py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Navigate
                </button>
              </div>
            </div>

            {/* Compact Price Comparison Strip */}
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                <span className="text-[9px] uppercase text-slate-400 block">Cheapest</span>
                <span className="font-bold text-emerald-700 tabular-nums">
                  ₹{priceSummary.cheapest.tariff.energyRate.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                <span className="text-[9px] uppercase text-slate-400 block">Average</span>
                <span className="font-bold text-navy-900 tabular-nums">
                  ₹{priceSummary.averagePrice.toFixed(2)}
                </span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                <span className="text-[9px] uppercase text-slate-400 block">Compared</span>
                <span className="font-bold text-navy-900 tabular-nums">
                  {priceSummary.count} hubs
                </span>
              </div>
            </div>
          </>
        )}

        {!driverLocation && locationStatus !== 'idle' && (
          <p className="text-[10px] text-sky-700">
            Tip: Enable location permission to sort equal prices by nearest station.
          </p>
        )}
      </div>

      {/* 4. Main Map (Maximize / Minimize / Zoom / Recenter / Stations / Deliveries) */}
      <div
        className={`bg-white border border-slate-200 shadow-sm overflow-hidden ${
          mapMaximized
            ? 'fixed inset-2 z-50 rounded-2xl flex flex-col'
            : 'rounded-2xl relative'
        }`}
      >
        <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-white">
          <span className="text-xs font-semibold text-navy-900 inline-flex items-center gap-1.5">
            <MapIcon className="h-3.5 w-3.5 text-electric-500" />
            Live Fleet &amp; Charging Map
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                requestLocation();
                setRecenterTick((t) => t + 1);
              }}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title="Recenter location"
              aria-label="Recenter location"
            >
              <LocateFixed className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMapMaximized((m) => !m)}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title={mapMaximized ? 'Minimize map' : 'Maximize map'}
              aria-label={mapMaximized ? 'Minimize map' : 'Maximize map'}
            >
              {mapMaximized ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
        <div className={mapMaximized ? 'flex-1 w-full' : 'h-[220px] w-full'}>
          <MapContainer center={mapCenter} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <RecenterController target={origin} trigger={recenterTick} />
            {origin && (
              <Marker
                position={[origin.lat, origin.lng]}
                icon={createVehicleIcon(vehicle?.status || 'on_delivery', true)}
              >
                <Popup>Your location ({vehicle?.plateNumber || 'Driver'})</Popup>
              </Marker>
            )}
            {activeDelivery?.dropCoords && (
              <Marker
                position={[activeDelivery.dropCoords.lat, activeDelivery.dropCoords.lng]}
                icon={createPinIcon('#10B981', 'D')}
              >
                <Popup>Drop: {activeDelivery.dropLocation}</Popup>
              </Marker>
            )}
            {enrichedStations.map((s) => (
              <Marker
                key={s.id}
                position={[s.latitude, s.longitude]}
                icon={createStationIcon(cheapest?.id === s.id ? 'available' : 'busy')}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-electric-500 font-bold">
                      ₹{s.tariff.energyRate.toFixed(2)}/kWh ({s.tariff.period})
                    </p>
                    <button
                      type="button"
                      onClick={() => setModalStation(s)}
                      className="mt-1 underline text-skyaccent-600 font-semibold"
                    >
                      View Details
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* 5. Existing Dashboard Content */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm">
          <Truck className="h-4 w-4 text-navy-900 mx-auto" />
          <p className="text-xl font-display font-bold text-navy-900 mt-1">
            {stats.todayDeliveries}
          </p>
          <p className="text-[10px] font-medium text-slate-500">Today&apos;s Total</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 mx-auto" />
          <p className="text-xl font-display font-bold text-emerald-600 mt-1">
            {stats.completedDeliveries}
          </p>
          <p className="text-[10px] font-medium text-slate-500">Completed</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm">
          <Clock className="h-4 w-4 text-skyaccent-600 mx-auto" />
          <p className="text-xl font-display font-bold text-skyaccent-600 mt-1">
            {stats.pendingDeliveries}
          </p>
          <p className="text-[10px] font-medium text-slate-500">Pending</p>
        </div>
      </div>

      {activeDelivery ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-skyaccent-600">
              Active Delivery · {activeDelivery.code}
            </span>
            <StatusBadge status={activeDelivery.status} />
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 rounded-full bg-navy-900 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px]">Pickup</span>
                <span className="font-semibold text-navy-900">{activeDelivery.pickupLocation}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px]">Drop</span>
                <span className="font-semibold text-navy-900">{activeDelivery.dropLocation}</span>
              </div>
            </div>
          </div>
          <Link
            to="/driver/map"
            className="mt-3 w-full py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MapIcon className="h-4 w-4" />
            Open Delivery Map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm">
          <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
          <p className="font-semibold text-navy-900 text-sm mt-2">All caught up!</p>
          <p className="text-xs text-slate-500 mt-0.5">No pending deliveries assigned right now.</p>
        </div>
      )}

      {vehicle && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold text-navy-900 mb-2">Vehicle Health Quick Check</p>
          <BatteryBar percent={vehicle.batteryPercent} />
          <p className="text-[11px] text-slate-500 mt-2">{vehicle.recommendation}</p>
        </div>
      )}

      {/* Station Details Modal */}
      <ChargingStationModal
        station={modalStation}
        onClose={() => setModalStation(null)}
        onNavigate={(station) =>
          navigate(`/driver/charging?station=${encodeURIComponent(station.id)}&navigate=1`)
        }
      />
    </div>
  );
}
