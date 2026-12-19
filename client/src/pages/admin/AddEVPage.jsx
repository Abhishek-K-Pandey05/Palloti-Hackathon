import React, { useState } from 'react';
import { PlusCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import VehicleSpecsCard from '../../components/VehicleSpecsCard';
import { MANUFACTURERS, getModelsByManufacturer, getCatalogVehicle } from '../../data/evCatalog';

const EMPTY_FORM = {
  plateNumber: '',
  driverName: '',
  purchaseYear: String(new Date().getFullYear()),
  manufacturer: '',
  model: '',
  batteryOriginal: true,
  batteryPurchaseDate: '',
  batteryCapacityKwh: '',
};

export default function AddEVPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(null);

  const selectedSpec = getCatalogVehicle(form.manufacturer, form.model);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setAdded(null);

    if (!form.plateNumber.trim() || !form.driverName.trim() || !form.purchaseYear) {
      setError('Plate number, driver name, and purchase year are required.');
      return;
    }
    if (!form.manufacturer || !form.model) {
      setError('Please select both a vehicle manufacturer and model.');
      return;
    }
    if (!form.batteryOriginal) {
      if (!form.batteryPurchaseDate || !form.batteryCapacityKwh || Number(form.batteryCapacityKwh) <= 0) {
        setError('Battery purchase date and capacity (kW) are required for a replaced battery.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/vehicles', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          purchaseYear: Number(form.purchaseYear),
          vehicleClass: selectedSpec?.vehicleClass || '',
          logisticsUse: selectedSpec?.logisticsUse || '',
          claimedRangeKm: selectedSpec?.claimedRangeKm ?? null,
          payloadKg: selectedSpec?.payloadKg ?? null,
          gvwKg: selectedSpec?.gvwKg ?? null,
          maxSpeedKmph: selectedSpec?.maxSpeedKmph ?? null,
          motorPowerKw: selectedSpec?.motorPowerKw ?? null,
          chargingTimeHours: selectedSpec?.chargingTimeHours ?? null,
          specSource: selectedSpec?.source || '',
          batteryCapacityKwh: form.batteryOriginal
            ? selectedSpec?.batteryCapacityKwh ?? 42
            : Number(form.batteryCapacityKwh),
        }),
      });
      setAdded(res);
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err.message || 'Failed to add EV.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      {added && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Added {added.vehicle.plateNumber} ({added.vehicle.manufacturer} {added.vehicle.model})
            </p>
            <p className="text-xs text-emerald-800 mt-1 font-mono">
              Driver Login Created → ID: <strong>{added.generatedDriver.driverId}</strong> · Temp Password:{' '}
              <strong>{added.generatedDriver.tempPassword}</strong>
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="font-display font-semibold text-navy-900 text-lg flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-electric-500" />
            Add New Electric Vehicle
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Register an EV to your fleet and automatically generate login credentials for the assigned driver.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* 1. Vehicle Registration / Plate Number */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              1. Vehicle Registration / Plate Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.plateNumber}
              onChange={(e) => setForm({ ...form, plateNumber: e.target.value })}
              placeholder="e.g., MH-31-EV-9001"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            />
          </div>

          {/* 2. Driver Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              2. Driver Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.driverName}
              onChange={(e) => setForm({ ...form, driverName: e.target.value })}
              placeholder="Full name of assigned driver"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            />
          </div>

          {/* 3. Vehicle Purchase Year */}
          <div className="sm:col-span-2 sm:max-w-sm">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              3. Vehicle Purchase Year <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              required
              min="2010"
              max={new Date().getFullYear() + 1}
              value={form.purchaseYear}
              onChange={(e) => setForm({ ...form, purchaseYear: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            />
          </div>

          {/* 4. Vehicle Manufacturer */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              4. Vehicle Manufacturer (Company) <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value, model: '' })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
            >
              <option value="">Select manufacturer...</option>
              {MANUFACTURERS.map((mfg) => (
                <option key={mfg} value={mfg}>
                  {mfg}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Vehicle Model */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              5. Vehicle Model <span className="text-red-500">*</span>
            </label>
            <select
              required
              disabled={!form.manufacturer}
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white disabled:bg-slate-100 disabled:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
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

          {/* Auto-populated Vehicle Specs Card */}
          {selectedSpec && (
            <div className="sm:col-span-2">
              <VehicleSpecsCard spec={selectedSpec} />
            </div>
          )}

          {/* 6. Is the Battery Original? */}
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              6. Is the Battery Original? <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, batteryOriginal: true })}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  form.batteryOriginal
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                    : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                YES — Original Battery
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, batteryOriginal: false })}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  !form.batteryOriginal
                    ? 'bg-amber-50 border-amber-500 text-amber-800'
                    : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                }`}
              >
                NO — Replaced Battery
              </button>
            </div>
          </div>

          {!form.batteryOriginal && (
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-2xl bg-amber-50/60 border border-amber-200">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  1. Battery Purchase Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={form.batteryPurchaseDate}
                  onChange={(e) => setForm({ ...form, batteryPurchaseDate: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  2. Battery Capacity / Power (kW) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.5"
                  value={form.batteryCapacityKwh}
                  onChange={(e) => setForm({ ...form, batteryCapacityKwh: e.target.value })}
                  placeholder="e.g., 21.3"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <PlusCircle className="h-4 w-4" />
            {submitting ? 'Adding Vehicle...' : 'Add EV to Fleet'}
          </button>
        </div>
      </form>
    </div>
  );
}
