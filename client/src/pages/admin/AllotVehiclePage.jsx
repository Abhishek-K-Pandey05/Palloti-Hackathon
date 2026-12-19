import React, { useEffect, useState } from 'react';
import { Sparkles, CheckCircle2, Truck, MapPin, AlertCircle, Battery } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { BatteryBar, StatusBadge } from '../../components/UI';

export default function AllotVehiclePage() {
  const [vehicles, setVehicles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [pickup, setPickup] = useState('Sitabuldi Central Hub');
  const [drop, setDrop] = useState('MIHAN SEZ Cargo Terminal');
  const [priority, setPriority] = useState('high');
  const [cargoWeightKg, setCargoWeightKg] = useState('320');
  const [notes, setNotes] = useState('');

  const [recommendation, setRecommendation] = useState(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [loadingRec, setLoadingRec] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    const [vehRes, locRes] = await Promise.all([
      apiRequest('/vehicles'),
      apiRequest('/locations'),
    ]);
    setVehicles(vehRes.vehicles || []);
    setLocations(locRes.locations || []);
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleRecommend = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setLoadingRec(true);
    try {
      const res = await apiRequest('/deliveries/recommend', {
        method: 'POST',
        body: JSON.stringify({ pickupLocation: pickup, dropLocation: drop, priority }),
      });
      setRecommendation(res);
      if (res.recommendations?.[0]) {
        setSelectedVehicleId(res.recommendations[0].vehicleId);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoadingRec(false);
    }
  };

  const handleConfirmAssign = async () => {
    if (!selectedVehicleId) return;
    setFeedback(null);
    setAssigning(true);
    try {
      const res = await apiRequest('/deliveries', {
        method: 'POST',
        body: JSON.stringify({
          vehicleId: selectedVehicleId,
          pickupLocation: pickup,
          dropLocation: drop,
          priority,
          cargoWeightKg: Number(cargoWeightKg) || 250,
          notes,
        }),
      });
      setFeedback({
        type: 'success',
        text: `Assigned ${res.delivery.code} to ${res.delivery.vehiclePlate} (${res.delivery.driverName}). Driver notification sent.`,
      });
      setNotes('');
      await loadData();
      setRecommendation(null);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Delivery Request Form */}
      <form
        onSubmit={handleRecommend}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display font-semibold text-navy-900 text-base">
              New Delivery Allocation Request
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter pickup, drop, and priority to rank EVs by availability, battery %, health, range, and proximity.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-electric-700 bg-electric-50 border border-electric-200 px-3 py-1 rounded-full">
            <Sparkles className="h-3.5 w-3.5" />
            Multi-Factor Scoring
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Pickup Location
            </label>
            <input
              list="ev-locations-pickup"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              placeholder="Enter pickup address"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
              required
            />
            <datalist id="ev-locations-pickup">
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
              list="ev-locations-drop"
              value={drop}
              onChange={(e) => setDrop(e.target.value)}
              placeholder="Enter drop address"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
              required
            />
            <datalist id="ev-locations-drop">
              {locations.map((l) => (
                <option key={l.name} value={l.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Delivery Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            >
              <option value="high">High Priority (35% range reserve)</option>
              <option value="medium">Medium Priority (25% range reserve)</option>
              <option value="low">Low Priority (15% range reserve)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Cargo Weight (kg)
            </label>
            <input
              type="number"
              min="1"
              value={cargoWeightKg}
              onChange={(e) => setCargoWeightKg(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1.5">
              Dispatch Instructions (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Fragile cartons, call receiver 10 min before arrival"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            />
          </div>
          <button
            type="submit"
            disabled={loadingRec}
            className="px-6 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Sparkles className="h-4 w-4 text-electric-400" />
            {loadingRec ? 'Evaluating Fleet...' : 'Find Best Vehicle'}
          </button>
        </div>
      </form>

      {/* Recommendations Output */}
      {recommendation && (
        <div className="bg-white rounded-2xl border border-electric-200 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-semibold text-navy-900">
                Recommended Vehicles ({recommendation.deliveryDistanceKm} km delivery)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{recommendation.algorithm}</p>
            </div>
            <button
              type="button"
              disabled={!selectedVehicleId || assigning}
              onClick={handleConfirmAssign}
              className="px-5 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              {assigning ? 'Assigning...' : 'Confirm Vehicle Assignment'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {recommendation.recommendations.slice(0, 6).map((rec, idx) => {
              const isSelected = selectedVehicleId === rec.vehicleId;
              return (
                <button
                  type="button"
                  key={rec.vehicleId}
                  onClick={() => setSelectedVehicleId(rec.vehicleId)}
                  className={`text-left rounded-2xl border p-4 transition-all ${
                    isSelected
                      ? 'border-electric-500 bg-emerald-50/50 ring-2 ring-electric-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-electric-500 text-white text-[10px] font-semibold uppercase">
                            Top Match
                          </span>
                        )}
                        <span className="font-display font-semibold text-navy-900">
                          {rec.plateNumber}
                        </span>
                        <StatusBadge status={rec.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {rec.driverName} · {rec.model}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-display font-bold text-navy-900">
                        {rec.score}
                        <span className="text-xs font-medium text-slate-400">/100</span>
                      </p>
                      <p className="text-[10px] uppercase tracking-wide text-slate-500">Match Score</p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Battery</span>
                      <span className="font-semibold text-navy-900">{rec.batteryPercent}% SoC</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Range</span>
                      <span className="font-semibold text-navy-900">{rec.rangeKm} km</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Est. Energy</span>
                      <span className="font-semibold text-navy-900">{rec.estimatedEnergyKwh} kWh</span>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1">
                    {rec.reasons.map((r, i) => (
                      <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                        <span className="text-electric-600 font-bold">•</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* All Registered Vehicles Overview Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-navy-900" />
            <h3 className="font-display font-semibold text-navy-900 text-base">
              All Registered Fleet Vehicles ({vehicles.length})
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Vehicle</th>
                <th className="px-5 py-3">Driver</th>
                <th className="px-5 py-3">Availability</th>
                <th className="px-5 py-3">Battery %</th>
                <th className="px-5 py-3">Health</th>
                <th className="px-5 py-3">Current Location</th>
                <th className="px-5 py-3 text-right">Select</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-navy-900">{v.plateNumber}</p>
                    <p className="text-xs text-slate-500">{v.model}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-slate-800 font-medium">{v.driverName}</p>
                    <p className="text-xs text-slate-400">{v.driverId}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={v.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    <BatteryBar percent={v.batteryPercent} size="sm" />
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                      <Battery className="h-3.5 w-3.5 text-electric-600" />
                      {v.batteryHealth}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {v.currentLocation?.name}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedVehicleId(v.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        selectedVehicleId === v.id
                          ? 'bg-electric-500 text-white'
                          : 'bg-slate-100 text-navy-900 hover:bg-slate-200'
                      }`}
                    >
                      {selectedVehicleId === v.id ? 'Selected' : 'Select'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
