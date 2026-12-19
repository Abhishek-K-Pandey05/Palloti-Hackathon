import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { BatteryBar, StatusBadge } from '../../components/UI';
import VehicleSpecsCard from '../../components/VehicleSpecsCard';
import { MANUFACTURERS, getModelsByManufacturer, getCatalogVehicle } from '../../data/evCatalog';

const EMPTY_FORM = {
  plateNumber: '',
  manufacturer: '',
  model: '',
  driverName: '',
  purchaseYear: String(new Date().getFullYear()),
  batteryOriginal: true,
  batteryPurchaseDate: '',
  batteryCapacityKwh: '',
};

export default function FleetManagementPage() {
  const [vehicles, setVehicles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const selectedSpec = getCatalogVehicle(form.manufacturer, form.model);

  const load = () => {
    apiRequest('/vehicles').then((res) => setVehicles(res.vehicles || []));
  };

  useEffect(load, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const spec = getCatalogVehicle(form.manufacturer, form.model);
    const res = await apiRequest('/vehicles', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        purchaseYear: Number(form.purchaseYear),
        vehicleClass: spec?.vehicleClass || '',
        logisticsUse: spec?.logisticsUse || '',
        claimedRangeKm: spec?.claimedRangeKm ?? null,
        payloadKg: spec?.payloadKg ?? null,
        gvwKg: spec?.gvwKg ?? null,
        maxSpeedKmph: spec?.maxSpeedKmph ?? null,
        motorPowerKw: spec?.motorPowerKw ?? null,
        chargingTimeHours: spec?.chargingTimeHours ?? null,
        specSource: spec?.source || '',
        batteryCapacityKwh: form.batteryOriginal
          ? spec?.batteryCapacityKwh ?? Number(form.batteryCapacityKwh || 42)
          : Number(form.batteryCapacityKwh || 42),
      }),
    });
    setModalOpen(false);
    setFeedback(
      `Added ${res.vehicle.plateNumber}. Driver login created: ${res.generatedDriver.driverId} / ${res.generatedDriver.tempPassword}`
    );
    setForm(EMPTY_FORM);
    load();
  };

  const handleStatusChange = async (id, status) => {
    await apiRequest(`/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = async (id, plate) => {
    if (!window.confirm(`Remove ${plate} from your fleet?`)) return;
    await apiRequest(`/vehicles/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Fleet Inventory ({vehicles.length} EVs)
          </h2>
          <p className="text-xs text-slate-500">
            Add new electric vehicles, update operational status, or manage driver assignments.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Add EV
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Plate / Model</th>
                <th className="px-5 py-3">Driver</th>
                <th className="px-5 py-3">Year / Battery</th>
                <th className="px-5 py-3">Charge</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-navy-900">{v.plateNumber}</p>
                    <p className="text-xs text-slate-500">
                      {v.manufacturer ? `${v.manufacturer} ` : ''}{v.model}
                    </p>
                    {v.vehicleClass && (
                      <p className="text-[11px] text-slate-400">{v.vehicleClass}</p>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-800">
                      {v.driverName}
                    </p>
                    <p className="text-xs font-mono text-slate-500">{v.driverId}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <p className="font-medium text-navy-900">{v.purchaseYear}</p>
                    <p>
                      {v.batteryOriginal ? 'Original' : 'Replaced'} · {v.batteryCapacityKwh} kWh
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <BatteryBar percent={v.batteryPercent} size="sm" />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={v.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <select
                        value={v.status}
                        onChange={(e) => handleStatusChange(v.id, e.target.value)}
                        className="text-xs rounded-lg border border-slate-300 bg-white px-2 py-1 font-medium text-slate-700"
                      >
                        <option value="available">Available</option>
                        <option value="on_delivery">On Delivery</option>
                        <option value="charging">Charging</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                      <button
                        onClick={() => handleDelete(v.id, v.plateNumber)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title="Delete vehicle"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Vehicle Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-navy-900">Register New EV</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Plate Number *</label>
                  <input
                    required
                    value={form.plateNumber}
                    onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
                    placeholder="MH-31-EV-9001"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Driver Name *</label>
                  <input
                    required
                    value={form.driverName}
                    onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Purchase Year *</label>
                  <input
                    required
                    type="number"
                    min="2010"
                    value={form.purchaseYear}
                    onChange={(e) => setForm({ ...form, purchaseYear: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle Manufacturer *</label>
                  <select
                    required
                    value={form.manufacturer}
                    onChange={(e) => setForm({ ...form, manufacturer: e.target.value, model: '' })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="">Select manufacturer...</option>
                    {MANUFACTURERS.map((mfg) => (
                      <option key={mfg} value={mfg}>
                        {mfg}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle Model *</label>
                  <select
                    required
                    disabled={!form.manufacturer}
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 disabled:text-slate-400 text-sm"
                  >
                    <option value="">
                      {form.manufacturer ? 'Select model...' : 'Select manufacturer first'}
                    </option>
                    {getModelsByManufacturer(form.manufacturer).map((m) => (
                      <option key={m.vehicleId} value={m.model}>
                        {m.model} ({m.vehicleClass})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedSpec && <VehicleSpecsCard spec={selectedSpec} compact />}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Original Battery?</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, batteryOriginal: true })}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold border ${
                      form.batteryOriginal
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                        : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, batteryOriginal: false })}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold border ${
                      !form.batteryOriginal
                        ? 'bg-amber-50 border-amber-500 text-amber-800'
                        : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    No (Replaced)
                  </button>
                </div>
              </div>

              {!form.batteryOriginal && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Battery Purchase Date *</label>
                  <input
                    required
                    type="date"
                    value={form.batteryPurchaseDate}
                    onChange={(e) => setForm({ ...form, batteryPurchaseDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-electric-500 text-white text-sm font-semibold hover:bg-electric-600"
              >
                Save Vehicle &amp; Create Driver Account
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
