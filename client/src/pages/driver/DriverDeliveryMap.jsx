import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import { Navigation, PackageCheck, CheckCircle2, Play, Clock, MapPin, Zap, Bell, LocateFixed } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { subscribeToTable } from '../../lib/supabase';
import { useCharging } from '../../context/ChargingContext';
import { calculateDistance } from '../../evTariffApi';
import { createPinIcon, createVehicleIcon, NAGPUR_CENTER } from '../../lib/mapIcons';
import { StatusBadge } from '../../components/UI';

function FitRoute({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points?.length > 1) map.fitBounds(points, { padding: [36, 36] });
  }, [points, map]);
  return null;
}

export default function DriverDeliveryMap() {
  const { driverLocation, locationStatus, requestLocation } = useCharging();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [navActive, setNavActive] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState('');

  const load = () => {
    setLoadError('');
    return apiRequest('/driver/dashboard')
      .then(setData)
      .catch((err) => setLoadError(err.message || 'Unable to load delivery map.'));
  };
  useEffect(() => {
    load();
    requestLocation();
    return subscribeToTable('deliveries', load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStatus = async (status, label) => {
    const del = data?.activeDelivery;
    if (!del) return;
    setUpdating(true);
    try {
      await apiRequest(`/deliveries/${del.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setToast(`Delivery marked as ${label}. Admin dashboard updated.`);
      setTimeout(() => setToast(''), 3000);
      await load();
    } finally {
      setUpdating(false);
    }
  };

  if (loadError && !data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3 shadow-sm">
        <p className="text-sm font-semibold text-red-700">{loadError}</p>
        <button
          type="button"
          onClick={load}
          className="px-4 py-2 rounded-xl bg-electric-500 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return <div className="h-80 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const { vehicle, activeDelivery } = data;

  if (!activeDelivery) {
    const vehPos = driverLocation
      ? { lat: driverLocation.lat, lng: driverLocation.lng, name: 'Your GPS Location' }
      : vehicle?.currentLocation || { lat: NAGPUR_CENTER[0], lng: NAGPUR_CENTER[1], name: 'Sitabuldi Hub' };
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm h-[300px]">
          <MapContainer center={[vehPos.lat, vehPos.lng]} zoom={13} className="h-full w-full">
            <TileLayer
              attribution='&copy; OpenStreetMap'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[vehPos.lat, vehPos.lng]} icon={createVehicleIcon(vehicle?.status || 'available', true)}>
              <Popup>
                {vehicle?.plateNumber || 'Your Vehicle'} · {vehPos.name || 'Current Location'}
              </Popup>
            </Marker>
          </MapContainer>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm">
          <CheckCircle2 className="h-9 w-9 text-emerald-500 mx-auto" />
          <h2 className="font-display font-semibold text-navy-900 mt-2">No Active Delivery Yet</h2>
          <p className="text-xs text-slate-500 mt-1">
            Your live vehicle position is shown above. New deliveries assigned by your Logistics Admin will appear here with pickup/drop routes.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              to="/driver/charging"
              className="py-2.5 px-3 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Zap className="h-3.5 w-3.5" />
              Charging Map
            </Link>
            <Link
              to="/driver/alerts"
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Bell className="h-3.5 w-3.5" />
              Authority Alerts
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const defaultPickup = activeDelivery.pickupCoords || { lat: NAGPUR_CENTER[0], lng: NAGPUR_CENTER[1] };
  const defaultDrop = activeDelivery.dropCoords || { lat: NAGPUR_CENTER[0] - 0.05, lng: NAGPUR_CENTER[1] - 0.03 };
  const defaultVeh = vehicle?.currentLocation || defaultPickup;

  // If the user's real GPS location is > 25 km away from Nagpur demo coords,
  // re-anchor the simulated delivery route around the user's actual location.
  const farFromDemo =
    driverLocation &&
    calculateDistance(driverLocation.lat, driverLocation.lng, defaultPickup.lat, defaultPickup.lng) > 25;

  const vehLoc = driverLocation
    ? { lat: driverLocation.lat, lng: driverLocation.lng, name: 'Your GPS Location' }
    : defaultVeh;
  const pickup = farFromDemo
    ? { lat: driverLocation.lat + 0.012, lng: driverLocation.lng + 0.01 }
    : defaultPickup;
  const drop = farFromDemo
    ? { lat: driverLocation.lat + 0.032, lng: driverLocation.lng - 0.018 }
    : defaultDrop;

  const routeLine = [
    [vehLoc.lat, vehLoc.lng],
    [pickup.lat, pickup.lng],
    [(pickup.lat + drop.lat) / 2 + 0.008, (pickup.lng + drop.lng) / 2 - 0.005],
    [drop.lat, drop.lng],
  ];

  const directions = [
    `Depart ${vehLoc.name || 'current location'} toward ${activeDelivery.pickupLocation}`,
    `Confirm cargo loading (${activeDelivery.cargoWeightKg} kg) and mark picked up`,
    `Follow steady-speed energy-efficient corridor toward ${activeDelivery.dropLocation}`,
    `Deliver shipment and tap Complete Delivery on arrival`,
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 font-medium">
          <LocateFixed className={`h-3 w-3 ${locationStatus === 'granted' ? 'text-emerald-600' : 'text-slate-400'}`} />
          {locationStatus === 'granted'
            ? farFromDemo
              ? 'Route adapted to your GPS location (simulated stops)'
              : 'Using your live GPS location'
            : 'Default Nagpur area — allow GPS for your location'}
        </span>
      </div>
      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {toast}
        </div>
      )}

      {/* Map */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm h-[300px]">
        <MapContainer center={[pickup.lat, pickup.lng]} zoom={12} className="h-full w-full">
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitRoute points={routeLine} />
          <Polyline positions={routeLine} pathOptions={{ color: '#10B981', weight: 5, opacity: 0.9 }} />
          <Marker position={[vehLoc.lat, vehLoc.lng]} icon={createVehicleIcon(vehicle?.status || 'on_delivery', true)}>
            <Popup>Your Vehicle: {vehicle?.plateNumber}</Popup>
          </Marker>
          <Marker position={[pickup.lat, pickup.lng]} icon={createPinIcon('#0F172A', 'P')}>
            <Popup>Pickup: {activeDelivery.pickupLocation}</Popup>
          </Marker>
          <Marker position={[drop.lat, drop.lng]} icon={createPinIcon('#10B981', 'D')}>
            <Popup>Drop: {activeDelivery.dropLocation}</Popup>
          </Marker>
        </MapContainer>
      </div>

      {/* Delivery Summary & Action Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono font-semibold text-slate-500">{activeDelivery.code}</p>
            <h2 className="font-display font-semibold text-navy-900 text-sm">
              {activeDelivery.dropLocation}
            </h2>
          </div>
          <StatusBadge status={activeDelivery.status} />
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 rounded-xl p-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-electric-600 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 block">Distance</span>
              <span className="font-semibold text-navy-900">{activeDelivery.distanceKm} km</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-skyaccent-600 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 block">ETA</span>
              <span className="font-semibold text-navy-900">{activeDelivery.etaMinutes || 20} min</span>
            </div>
          </div>
        </div>

        {/* All 4 required buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            disabled={updating || activeDelivery.status === 'in_transit'}
            onClick={() => updateStatus('in_transit', 'In Transit')}
            className="py-2.5 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Play className="h-3.5 w-3.5" />
            Start Delivery
          </button>
          <button
            onClick={() => setNavActive((v) => !v)}
            className="py-2.5 px-3 rounded-xl bg-skyaccent-500 hover:bg-skyaccent-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Navigation className="h-3.5 w-3.5" />
            {navActive ? 'Hide Steps' : 'Navigate'}
          </button>
          <button
            disabled={updating || activeDelivery.status === 'picked_up'}
            onClick={() => updateStatus('picked_up', 'Picked Up')}
            className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <PackageCheck className="h-3.5 w-3.5" />
            Mark as Picked Up
          </button>
          <button
            disabled={updating}
            onClick={() => updateStatus('completed', 'Completed')}
            className="py-2.5 px-3 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Complete Delivery
          </button>
        </div>
      </div>

      {/* Turn-by-turn navigation instructions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <h3 className="text-xs font-semibold text-navy-900 uppercase tracking-wide mb-3">
          Navigation Instructions
        </h3>
        <ol className="space-y-2.5">
          {directions.map((step, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2.5 text-xs p-2 rounded-xl ${
                navActive && idx === 0 ? 'bg-sky-50 text-sky-900 font-medium' : 'text-slate-600'
              }`}
            >
              <span className="h-5 w-5 rounded-full bg-sky-100 text-skyaccent-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
