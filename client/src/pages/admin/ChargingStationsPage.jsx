import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Zap, Clock, MapPin, Navigation } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { createStationIcon, NAGPUR_CENTER } from '../../lib/mapIcons';
import { StatusBadge } from '../../components/UI';

function CenterStation({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.flyTo(coords, 13, { duration: 0.6 });
  }, [coords, map]);
  return null;
}

export default function ChargingStationsPage() {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [stations, setStations] = useState([]);
  const [focusStation, setFocusStation] = useState(null);

  const loadStations = async (vehId = '') => {
    if (vehId) {
      const res = await apiRequest('/charging-stations/recommend', {
        method: 'POST',
        body: JSON.stringify({ vehicleId: vehId, targetPercent: 85 }),
      });
      setStations(res.stations || []);
      if (res.stations?.[0]) setFocusStation(res.stations[0]);
    } else {
      const res = await apiRequest('/charging-stations');
      setStations(res.stations || []);
    }
  };

  useEffect(() => {
    apiRequest('/vehicles').then((res) => setVehicles(res.vehicles || []));
    loadStations();
  }, []);

  const handleVehicleChange = (e) => {
    const val = e.target.value;
    setSelectedVehicleId(val);
    loadStations(val);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Smart Charging Station Scheduler
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a vehicle to rank nearby charging hubs by distance, open points, speed, and estimated charge time to 85%.
          </p>
        </div>
        <select
          value={selectedVehicleId}
          onChange={handleVehicleChange}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-navy-900 min-w-[240px] focus:outline-none focus:ring-2 focus:ring-electric-500/30"
        >
          <option value="">All Stations (Default Hub)</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.plateNumber} — {v.batteryPercent}% SoC ({v.batteryCapacityKwh} kWh)
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-[500px]">
          <MapContainer center={NAGPUR_CENTER} zoom={12} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {focusStation && <CenterStation coords={[focusStation.lat, focusStation.lng]} />}
            {stations.map((s) => (
              <Marker
                key={s.id}
                position={[s.lat, s.lng]}
                icon={createStationIcon(s.status)}
                eventHandlers={{ click: () => setFocusStation(s) }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900">{s.name}</p>
                    <p className="text-slate-600 mt-0.5">{s.availablePoints}/{s.totalPoints} points open</p>
                    <p className="text-emerald-700 font-medium">{s.chargingSpeedKw} kW · ~{s.estimatedChargeMinutes} min</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="lg:col-span-5 space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {stations.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setFocusStation(s)}
              className={`w-full text-left bg-white rounded-2xl border p-4 shadow-sm transition-all ${
                focusStation?.id === s.id
                  ? 'border-electric-500 ring-2 ring-electric-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {idx === 0 && selectedVehicleId && s.availablePoints > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-electric-500 text-white text-[10px] font-semibold uppercase">
                        Recommended
                      </span>
                    )}
                    <h3 className="font-display font-semibold text-navy-900 text-sm">{s.name}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {s.location}
                  </p>
                </div>
                <StatusBadge status={s.status} />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                <div>
                  <span className="text-[10px] text-slate-400 block">Ports Open</span>
                  <span className="font-semibold text-navy-900">
                    {s.availablePoints} / {s.totalPoints}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Speed</span>
                  <span className="font-semibold text-electric-700 inline-flex items-center gap-0.5">
                    <Zap className="h-3 w-3" /> {s.chargingSpeedKw} kW
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Est. Time</span>
                  <span className="font-semibold text-navy-900 inline-flex items-center gap-0.5">
                    <Clock className="h-3 w-3 text-slate-400" /> {s.estimatedChargeMinutes} min
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Navigation className="h-3 w-3" /> {s.distanceKm} km away · {s.chargerType}
                </span>
                <span className="font-medium text-navy-900">₹{s.pricePerKwh}/kWh</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
