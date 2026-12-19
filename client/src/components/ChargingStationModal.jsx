import React from 'react';
import {
  X,
  MapPin,
  Zap,
  Plug,
  IndianRupee,
  Navigation,
  Info,
  Building2,
} from 'lucide-react';

function periodBadgeClass(period) {
  if (period === 'Off-Peak') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (period === 'Peak') return 'bg-red-50 text-red-700 border-red-200';
  return 'bg-sky-50 text-sky-700 border-sky-200';
}

export default function ChargingStationModal({ station, onClose, onNavigate }) {
  if (!station) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${periodBadgeClass(
                station.tariff?.period
              )}`}
            >
              {station.tariff?.period || 'Normal'} · Estimated Price
            </span>
            <h3 className="mt-2 text-lg font-display font-semibold text-navy-900 leading-snug">
              {station.name}
            </h3>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              {station.operator || 'Operator unavailable'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-navy-900 hover:bg-slate-100"
            aria-label="Close station details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Estimated Price Highlight */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 block">
              Estimated Charging Price
            </span>
            <p className="text-2xl font-display font-bold text-electric-500 tabular-nums mt-0.5">
              {station.tariff?.energyRate !== undefined
                ? `₹${station.tariff.energyRate.toFixed(2)}`
                : 'Not available'}
              <span className="text-xs font-medium text-slate-500 ml-1">/ kWh</span>
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <span className="block font-semibold text-navy-900">
              {station.distanceKm !== null ? `${station.distanceKm} km away` : 'Distance N/A'}
            </span>
            <span className="text-[11px] text-slate-500">Simulated occ: {station.occupancy}%</span>
          </div>
        </div>

        {/* Mapped Technical Details */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 p-3">
            <span className="text-[10px] font-semibold uppercase text-slate-400 inline-flex items-center gap-1">
              <Plug className="h-3 w-3" /> Capacity
            </span>
            <p className="font-semibold text-navy-900 mt-1">
              {station.connectors !== null ? `${station.connectors} connector(s)` : 'Not available'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <span className="text-[10px] font-semibold uppercase text-slate-400 inline-flex items-center gap-1">
              <Zap className="h-3 w-3" /> Charging Speed
            </span>
            <p className="font-semibold text-navy-900 mt-1">
              {station.chargingSpeed || 'Not available'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 col-span-2">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Connector Types
            </span>
            <p className="font-semibold text-navy-900 mt-1">
              {station.connectorTypes?.length
                ? station.connectorTypes.join(', ')
                : 'Not available'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3 col-span-2">
            <span className="text-[10px] font-semibold uppercase text-slate-400 inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Coordinates
            </span>
            <p className="font-mono text-[11px] text-navy-900 mt-1">
              {station.latitude.toFixed(5)}, {station.longitude.toFixed(5)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 col-span-2">
            <span className="text-[10px] font-semibold uppercase text-amber-800 inline-flex items-center gap-1">
              <IndianRupee className="h-3 w-3" /> Idle Fee (Separate — Not in Energy Total)
            </span>
            <p className="font-semibold text-amber-900 mt-0.5">
              ₹{station.tariff?.idleFee?.toFixed(2) || '1.50'} / min (estimated)
            </p>
          </div>
        </div>

        {/* Data Transparency */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-600 space-y-1">
          <p className="font-semibold text-navy-900 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-electric-500" />
            Data Source &amp; Accuracy
          </p>
          <p>• Station info &amp; coordinates: <strong>OpenStreetMap</strong></p>
          <p>• Occupancy ({station.occupancy}%): <strong>Simulated occupancy</strong></p>
          <p>• Tariff: <strong>SankalpEV demonstration pricing model</strong></p>
          <p>• Live availability: <strong>Not verified live</strong></p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate?.(station);
              onClose();
            }}
            className="py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Navigation className="h-4 w-4" />
            Navigate
          </button>
        </div>
      </div>
    </div>
  );
}
