import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export default function EnergyByVehicle({ items = [] }) {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(Boolean(reduce));

  useEffect(() => {
    if (reduce) {
      setReady(true);
      return;
    }
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [reduce]);

  const maxVal = items.length
    ? Math.max(...items.map((item) => item.kWhPer100km), 1)
    : 1;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col h-full">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Energy by Vehicle
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            kWh per 100 km (lower is better · sorted most to least efficient)
          </p>
        </div>
        <Link
          to="/admin/battery-health"
          className="text-xs font-semibold text-electric-500 hover:underline inline-flex items-center gap-1 shrink-0"
        >
          Details <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 py-8 text-center">
          No vehicle energy data available yet.
        </p>
      ) : (
        <div className="space-y-3 flex-1">
          {items.map((item, idx) => {
            const widthPct = Math.max(8, (item.kWhPer100km / maxVal) * 100);
            const barColor = item.isLeastEfficient ? '#F59E0B' : '#0F213D';

            return (
              <Link
                key={item.vehicleId}
                to="/admin/battery-health"
                className="block group rounded-xl px-2 py-1.5 -mx-2 hover:bg-slate-50 transition-colors"
                title={`View ${item.plateNumber} battery health`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-navy-900 group-hover:text-electric-500 truncate">
                      {item.plateNumber}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate hidden sm:inline">
                      {item.model}
                    </span>
                    {item.isLeastEfficient && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-semibold shrink-0">
                        Least efficient
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-navy-900 tabular-nums shrink-0">
                    {item.kWhPer100km.toFixed(1)} kWh/100km
                  </span>
                </div>

                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-2.5 rounded-full"
                    style={{
                      width: ready ? `${widthPct}%` : '0%',
                      backgroundColor: barColor,
                      transition: reduce
                        ? 'none'
                        : `width 700ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 45}ms`,
                    }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{item.deliveries} delivery order(s)</span>
                  <span>{item.kWh} kWh est.</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
