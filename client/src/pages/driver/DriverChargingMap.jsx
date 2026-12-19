import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Zap, Navigation, Clock, MapPin } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { createStationIcon, NAGPUR_CENTER } from '../../lib/mapIcons';
import { StatusBadge } from '../../components/UI';

function FocusStation({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) map.flyTo(coords, 14, { duration: 0.6 });
  }, [coords, map]);
  return null;
}

export default function DriverChargingMap() {
  const [stations, setStations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [navNotice, setNavNotice] = useState('');

  const findNearby = () => {
    apiRequest('/charging-stations').then((res) => {
      const list = res.stations || [];
      setStations(list);
      if (list[0]) setSelected(list[0]);
    });
  };

  useEffect(findNearby, []);

  const handleNavigate = (station) => {
    setSelected(station);
    setNavNotice(`Route pinned to ${station.name} (${station.distanceKm} km away).`);
    setTimeout(() => setNavNotice(''), 3500);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-semibold text-navy-900 text-base">Nearby Charging Stations</h1>
          <p className="text-xs text-slate-500">Simulated real-time port availability</p>
        </div>
        <button
          onClick={findNearby}
          className="px-3 py-1.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-xs font-semibold"
        >
          Find Nearby
        </button>
      </div>

      {navNotice && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-medium">
          {navNotice}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm h-[260px]">
        <MapContainer center={NAGPUR_CENTER} zoom={12} className="h-full w-full">
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {selected && <FocusStation coords={[selected.lat, selected.lng]} />}
          {stations.map((s) => (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={createStationIcon(s.status)}
              eventHandlers={{ click: () => setSelected(s) }}
            >
              <Popup>
                <div className="text-xs">
                  <p className="font-semibold">{s.name}</p>
                  <p>{s.availablePoints}/{s.totalPoints} open · {s.chargingSpeedKw} kW</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div className="space-y-3">
        {stations.map((s) => (
          <div
            key={s.id}
            className={`bg-white rounded-2xl border p-4 shadow-sm ${
              selected?.id === s.id ? 'border-electric-500 ring-2 ring-electric-500/20' : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-semibold text-navy-900 text-sm">{s.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {s.distanceKm} km away · {s.location}
                </p>
              </div>
              <StatusBadge status={s.status} />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
              <div>
                <span className="text-[10px] text-slate-400 block">Available</span>
                <span className="font-semibold text-navy-900">{s.availablePoints}/{s.totalPoints} ports</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Speed</span>
                <span className="font-semibold text-electric-700 inline-flex items-center gap-0.5">
                  <Zap className="h-3 w-3" /> {s.chargingSpeedKw} kW
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Charge Time</span>
                <span className="font-semibold text-navy-900 inline-flex items-center gap-0.5">
                  <Clock className="h-3 w-3 text-slate-400" /> ~{s.estimatedChargeMinutes}m
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => setSelected(s)}
                className="py-2 rounded-xl border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50"
              >
                View Details
              </button>
              <button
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
    </div>
  );
}
