import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import { Navigation, Battery, MapPin, Clock, Info, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { createVehicleIcon, NAGPUR_CENTER } from '../../lib/mapIcons';
import { BatteryBar, StatusBadge } from '../../components/UI';

function MapFlyTo({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.flyTo(coords, 13, { duration: 0.7 });
    }
  }, [coords, map]);
  return null;
}

const LEGEND = [
  { status: 'available', label: 'Available Vehicles', color: '#10B981' },
  { status: 'on_delivery', label: 'On Delivery', color: '#0EA5E9' },
  { status: 'charging', label: 'At Charging Stations', color: '#F59E0B' },
  { status: 'maintenance', label: 'Requires Attention', color: '#EF4444' },
];

export default function TrackLocationPage() {
  const [vehicles, setVehicles] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [disclaimer, setDisclaimer] = useState('');

  const load = () => {
    apiRequest('/tracking').then((res) => {
      setVehicles(res.vehicles || []);
      setDisclaimer(res.disclaimer || '');
      setSelected((prev) => {
        if (!prev) return res.vehicles?.[0] || null;
        return res.vehicles.find((v) => v.id === prev.id) || res.vehicles?.[0] || null;
      });
    });
  };

  useEffect(load, []);

  const visible =
    filter === 'all' ? vehicles : vehicles.filter((v) => v.status === filter);

  return (
    <div className="space-y-5">
      {disclaimer && (
        <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-sky-600" />
            {disclaimer}
          </span>
          <button
            onClick={load}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-sky-200 font-semibold hover:bg-sky-50 shrink-0"
          >
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
      )}

      {/* Filter Legend */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
            filter === 'all'
              ? 'bg-skyaccent-500 text-white border-skyaccent-500'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All ({vehicles.length})
        </button>
        {LEGEND.map((item) => {
          const count = vehicles.filter((v) => v.status === item.status).length;
          return (
            <button
              key={item.status}
              onClick={() => setFilter(item.status)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border inline-flex items-center gap-2 transition-colors ${
                filter === item.status
                  ? 'bg-skyaccent-500 text-white border-skyaccent-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
              {item.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Map + Details Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-[500px]">
          <MapContainer center={NAGPUR_CENTER} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {selected?.currentLocation && (
              <MapFlyTo coords={[selected.currentLocation.lat, selected.currentLocation.lng]} />
            )}
            {visible.map((v) => (
              <Marker
                key={v.id}
                position={[v.currentLocation.lat, v.currentLocation.lng]}
                icon={createVehicleIcon(v.status, selected?.id === v.id)}
                eventHandlers={{ click: () => setSelected(v) }}
              />
            ))}
          </MapContainer>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {/* Selected Vehicle Details */}
          {selected ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Selected Vehicle
                  </p>
                  <h3 className="text-lg font-display font-semibold text-navy-900 mt-0.5">
                    {selected.plateNumber}
                  </h3>
                  <p className="text-xs text-slate-500">{selected.model}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 text-xs">Driver Name</span>
                  <span className="font-semibold text-navy-900 text-xs">
                    {selected.driverName} ({selected.driverId})
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> Current Location
                  </span>
                  <span className="font-medium text-navy-900 text-xs text-right max-w-[170px]">
                    {selected.currentLocation?.name}
                  </span>
                </div>
                <div className="py-2 border-b border-slate-100">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                      <Battery className="h-3.5 w-3.5" /> Battery Percentage
                    </span>
                    <span className="text-xs text-slate-500">{selected.estimatedRangeKm} km range</span>
                  </div>
                  <BatteryBar percent={selected.batteryPercent} />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                    <Navigation className="h-3.5 w-3.5" /> Current Speed
                  </span>
                  <span className="font-semibold text-navy-900 text-xs tabular-nums">
                    {selected.speedKmh} km/h
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500 text-xs">Delivery Destination</span>
                  <span className="font-medium text-navy-900 text-xs text-right max-w-[170px]">
                    {selected.destination || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> Estimated Arrival Time
                  </span>
                  <span className="font-semibold text-electric-600 text-xs">
                    {selected.etaMinutes ? `${selected.etaMinutes} min` : '—'}
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Quick Vehicle Picker */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm max-h-[210px] overflow-y-auto space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 uppercase px-1 mb-1">Fleet Units</p>
            {visible.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelected(v)}
                className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between text-xs transition-colors ${
                  selected?.id === v.id
                    ? 'bg-sky-50 text-skyaccent-700 border border-sky-200'
                    : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                }`}
              >
                <div>
                  <p className="font-semibold">{v.plateNumber}</p>
                  <p className={selected?.id === v.id ? 'text-skyaccent-600' : 'text-slate-500'}>
                    {v.driverName}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{v.batteryPercent}%</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
