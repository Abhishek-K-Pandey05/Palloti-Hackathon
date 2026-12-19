import React, { useMemo, useState, useEffect } from 'react';
import { Calculator, Info } from 'lucide-react';

export default function ChargingCostCalculator({ stations = [], defaultStationId = null }) {
  const [selectedId, setSelectedId] = useState(
    defaultStationId ? String(defaultStationId) : ''
  );
  const [energyKwh, setEnergyKwh] = useState('20');

  useEffect(() => {
    if (defaultStationId) {
      setSelectedId(String(defaultStationId));
    } else if (!selectedId && stations[0]) {
      setSelectedId(String(stations[0].id));
    }
  }, [defaultStationId, stations, selectedId]);

  const station = useMemo(
    () => stations.find((s) => String(s.id) === String(selectedId)) || stations[0] || null,
    [stations, selectedId]
  );

  const kwh = Math.max(0, Number(energyKwh) || 0);
  const rate = station?.tariff?.energyRate ?? null;
  const totalEnergyCost = rate !== null ? Number((kwh * rate).toFixed(2)) : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-electric-50 border border-electric-100 text-electric-500 flex items-center justify-center">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-navy-900 text-sm">
              Charging Cost Calculator
            </h3>
            <p className="text-[11px] text-slate-500">
              Demonstration estimate — idle fees shown separately
            </p>
          </div>
        </div>
      </div>

      {!station ? (
        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
          No charging stations loaded yet to estimate charging costs.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Selected Station
              </label>
              <select
                value={selectedId || String(station.id)}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500/30"
              >
                {stations.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name} (₹{s.tariff.energyRate.toFixed(2)}/kWh)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Energy Required (kWh)
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={energyKwh}
                onChange={(e) => setEnergyKwh(e.target.value)}
                placeholder="e.g., 20"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                Station
              </span>
              <span className="font-semibold text-navy-900 line-clamp-1 mt-0.5">
                {station.name}
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                Est. Price / kWh
              </span>
              <span className="font-semibold text-navy-900 tabular-nums mt-0.5 block">
                ₹{rate.toFixed(2)} ({station.tariff.period})
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                Required Energy
              </span>
              <span className="font-semibold text-navy-900 tabular-nums mt-0.5 block">
                {kwh} kWh
              </span>
            </div>
            <div className="rounded-xl bg-electric-50 border border-electric-100 p-3">
              <span className="text-[10px] uppercase font-semibold text-electric-500 block">
                Total Est. Cost
              </span>
              <span className="font-display font-bold text-base text-electric-500 tabular-nums mt-0.5 block">
                ₹{totalEnergyCost.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 bg-amber-50/70 border border-amber-200/80 rounded-xl px-3 py-2">
            <span className="inline-flex items-center gap-1.5 text-amber-900">
              <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              Separate estimated idle fee: <strong>₹{station.tariff.idleFee.toFixed(2)}/min</strong> (not added to energy total above).
            </span>
          </div>
        </>
      )}
    </div>
  );
}
