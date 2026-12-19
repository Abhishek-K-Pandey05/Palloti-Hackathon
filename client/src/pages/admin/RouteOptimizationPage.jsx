import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import { Route as RouteIcon, Zap, Clock, Battery, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { createPinIcon, createStationIcon, NAGPUR_CENTER } from '../../lib/mapIcons';

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points?.length > 1) {
      map.fitBounds(points, { padding: [40, 40] });
    }
  }, [points, map]);
  return null;
}

export default function RouteOptimizationPage() {
  const [vehicles, setVehicles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [vehicleId, setVehicleId] = useState('');
  const [pickup, setPickup] = useState('Sitabuldi Central Hub');
  const [drop, setDrop] = useState('Butibori Logistics Zone');
  const [batteryPercent, setBatteryPercent] = useState('');
  const [result, setResult] = useState(null);
  const [activeRouteId, setActiveRouteId] = useState('route-eco');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([apiRequest('/vehicles'), apiRequest('/locations')]).then(([vRes, lRes]) => {
      const list = vRes.vehicles || [];
      setVehicles(list);
      setLocations(lRes.locations || []);
      if (list[0]) {
        setVehicleId(list[0].id);
        setBatteryPercent(String(list[0].batteryPercent));
      }
    });
  }, []);

  const handleVehicleChange = (id) => {
    setVehicleId(id);
    const v = vehicles.find((item) => item.id === id);
    if (v) setBatteryPercent(String(v.batteryPercent));
  };

  const handleOptimize = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest('/routes/optimize', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId,
          pickupLocation: pickup,
          dropLocation: drop,
          currentBatteryPercent: batteryPercent === '' ? undefined : Number(batteryPercent),
        }),
      });
      setResult(res);
      setActiveRouteId(res.recommendedRoute?.id || 'route-eco');
    } finally {
      setLoading(false);
    }
  };

  const activeRoute =
    result?.allRoutes?.find((r) => r.id === activeRouteId) || result?.recommendedRoute || null;

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleOptimize}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm"
      >
        <div className="mb-4">
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Energy-Aware Route Planner
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare routes by distance, traffic, estimated kWh consumption, and charging stop requirements.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Vehicle Selection
            </label>
            <select
              value={vehicleId}
              onChange={(e) => handleVehicleChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} ({v.batteryCapacityKwh} kWh)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Pickup Location
            </label>
            <input
              list="route-locs-a"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30"
              required
            />
            <datalist id="route-locs-a">
              {locations.map((l) => (
                <option key={l.name} value={l.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Drop Location
            </label>
            <input
              list="route-locs-b"
              value={drop}
              onChange={(e) => setDrop(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30"
              required
            />
            <datalist id="route-locs-b">
              {locations.map((l) => (
                <option key={l.name} value={l.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Current Battery (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={batteryPercent}
              onChange={(e) => setBatteryPercent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <RouteIcon className="h-4 w-4" />
            {loading ? 'Optimizing...' : 'Optimize Route'}
          </button>
        </div>
      </form>

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Map */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-[460px]">
            <MapContainer center={NAGPUR_CENTER} zoom={11} className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {activeRoute?.polyline && <FitBounds points={activeRoute.polyline} />}
              {result.allRoutes.map((r) => (
                <Polyline
                  key={r.id}
                  positions={r.polyline}
                  pathOptions={{
                    color:
                      r.id === activeRouteId
                        ? '#10B981'
                        : '#94A3B8',
                    weight: r.id === activeRouteId ? 6 : 3,
                    opacity: r.id === activeRouteId ? 0.95 : 0.55,
                    dashArray: r.id === activeRouteId ? undefined : '6 6',
                  }}
                />
              ))}
              <Marker position={[result.pickup.lat, result.pickup.lng]} icon={createPinIcon('#0F172A', 'P')}>
                <Popup>Pickup: {result.pickup.name}</Popup>
              </Marker>
              <Marker position={[result.drop.lat, result.drop.lng]} icon={createPinIcon('#10B981', 'D')}>
                <Popup>Drop: {result.drop.name}</Popup>
              </Marker>
              {activeRoute?.recommendedStops?.map((stop) => (
                <Marker
                  key={stop.stationId}
                  position={[stop.lat, stop.lng]}
                  icon={createStationIcon('available')}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-semibold">Charging Stop: {stop.name}</p>
                      <p>{stop.chargingSpeedKw} kW · ~{stop.estimatedChargeMinutes} min</p>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          {/* Route Options List */}
          <div className="lg:col-span-5 space-y-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
              <span className="font-medium inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Energy saved vs. express route
              </span>
              <span className="font-bold text-emerald-700">{result.energySavedKwh} kWh</span>
            </div>

            {result.allRoutes.map((r) => {
              const isSelected = r.id === activeRouteId;
              return (
                <button
                  key={r.id}
                  onClick={() => setActiveRouteId(r.id)}
                  className={`w-full text-left bg-white rounded-2xl border p-4 shadow-sm transition-all ${
                    isSelected
                      ? 'border-electric-500 ring-2 ring-electric-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                          r.id === 'route-eco'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.badge}
                      </span>
                      <h3 className="font-display font-semibold text-navy-900 text-sm mt-1">
                        {r.name}
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-slate-500">{r.trafficLevel} Traffic</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{r.description}</p>

                  <div className="mt-3 grid grid-cols-4 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Dist</span>
                      <span className="font-semibold text-navy-900">{r.distanceKm} km</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Time</span>
                      <span className="font-semibold text-navy-900 inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3 text-slate-400" /> {r.travelTimeMinutes}m
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Energy</span>
                      <span className="font-semibold text-skyaccent-700 inline-flex items-center gap-0.5">
                        <Zap className="h-3 w-3" /> {r.estimatedEnergyKwh}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Arrival</span>
                      <span
                        className={`font-semibold inline-flex items-center gap-0.5 ${
                          r.chargingRequired ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        <Battery className="h-3 w-3" /> {r.arrivalBatteryPercent}%
                      </span>
                    </div>
                  </div>

                  {r.chargingRequired && r.recommendedStops?.length > 0 && (
                    <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Recommended Charging Stop</p>
                        <p className="text-[11px] mt-0.5">
                          {r.recommendedStops[0].name} ({r.recommendedStops[0].chargingSpeedKw} kW, ~
                          {r.recommendedStops[0].estimatedChargeMinutes} min charge)
                        </p>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
