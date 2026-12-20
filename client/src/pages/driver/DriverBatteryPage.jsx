import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BatteryCharging, Zap, AlertTriangle, CheckCircle2, Gauge } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { StatusBadge } from '../../components/UI';

export default function DriverBatteryPage() {
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/driver/dashboard')
      .then((res) => setVehicle(res.vehicle || null))
      .catch((err) => setError(err.message || 'Unable to load battery info.'));
  }, []);

  if (error && !vehicle) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!vehicle) {
    return <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const isLow = vehicle.batteryPercent < 35;
  const estConsumptionPerKm = (1 / Math.max(vehicle.efficiencyKmPerKwh || 5, 3)).toFixed(2);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-center">
        <div className="inline-flex items-center gap-2 mb-3">
          <BatteryCharging className="h-5 w-5 text-electric-600" />
          <span className="font-display font-semibold text-navy-900 text-sm">{vehicle.plateNumber}</span>
        </div>

        <div className="relative w-36 h-36 mx-auto my-2 flex items-center justify-center rounded-full border-[10px] border-slate-100">
          <div
            className={`absolute inset-[-10px] rounded-full border-[10px] border-transparent ${
              vehicle.batteryPercent >= 60
                ? 'border-t-electric-500 border-r-electric-500 border-b-electric-500'
                : vehicle.batteryPercent >= 30
                  ? 'border-t-amber-500 border-r-amber-500'
                  : 'border-t-red-500'
            }`}
            style={{ transform: 'rotate(-45deg)' }}
          />
          <div>
            <p className="text-3xl font-display font-bold text-navy-900">{vehicle.batteryPercent}%</p>
            <p className="text-[11px] text-slate-500">Current Charge</p>
          </div>
        </div>

        <div className="mt-3">
          <StatusBadge status={vehicle.batteryStatus} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] text-slate-500">Battery Health (SoH)</p>
          <p className="text-xl font-display font-bold text-emerald-600 mt-1">{vehicle.batteryHealth}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] text-slate-500">Remaining Range</p>
          <p className="text-xl font-display font-bold text-navy-900 mt-1">{vehicle.estimatedRangeKm} km</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] text-slate-500">Pack Capacity</p>
          <p className="text-xl font-display font-bold text-navy-900 mt-1">{vehicle.batteryCapacityKwh} kWh</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] text-slate-500 flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5" /> Consumption
          </p>
          <p className="text-xl font-display font-bold text-skyaccent-600 mt-1">
            {estConsumptionPerKm} <span className="text-xs font-medium text-slate-400">kWh/km</span>
          </p>
        </div>
      </div>

      {/* Alert & Recommendation */}
      <div
        className={`rounded-2xl border p-4 flex items-start gap-3 ${
          isLow
            ? 'bg-red-50 border-red-200 text-red-900'
            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
        }`}
      >
        {isLow ? (
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
        )}
        <div className="text-xs">
          <p className="font-semibold">
            {isLow ? 'Low Battery Charging Recommendation' : 'Battery Status Healthy'}
          </p>
          <p className="mt-1 leading-relaxed">{vehicle.recommendation}</p>
        </div>
      </div>

      <Link
        to="/driver/charging"
        className="w-full py-3 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold flex items-center justify-center gap-2"
      >
        <Zap className="h-4 w-4" />
        Find Nearby Charging Station
      </Link>
    </div>
  );
}
