import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Zap } from 'lucide-react';

const HOURS = [0, 4, 8, 12, 16, 20, 24];

const PERIOD_STYLES = {
  active: { label: 'Charging Now', bg: '#F59E0B', text: 'text-amber-700', chip: 'bg-amber-50 border-amber-200' },
  priority: { label: 'Priority Slot', bg: '#38BDF8', text: 'text-sky-700', chip: 'bg-sky-50 border-sky-200' },
  off_peak: { label: 'Off-Peak', bg: '#10B981', text: 'text-emerald-700', chip: 'bg-emerald-50 border-emerald-200' },
  maintenance: { label: 'Inspection', bg: '#EF4444', text: 'text-red-700', chip: 'bg-red-50 border-red-200' },
};

function formatHour(h) {
  const clamped = Math.max(0, Math.min(24, h));
  const hrs = Math.floor(clamped);
  const mins = Math.round((clamped - hrs) * 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export default function ChargingSchedule({ items = [] }) {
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

  const now = new Date();
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const nowPct = Math.min(100, Math.max(0, (nowHour / 24) * 100));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display font-semibold text-navy-900 text-base inline-flex items-center gap-2">
            <Zap className="h-4 w-4 text-electric-500" />
            Charging Schedule Timeline
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            24-hour fleet charging windows derived from current battery SoC &amp; status (simulated)
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {Object.entries(PERIOD_STYLES).map(([key, cfg]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-slate-600"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cfg.bg }} />
              {cfg.label}
            </span>
          ))}
        </div>
      </div>

      {/* Scrollable timeline wrapper so page never scrolls horizontally on mobile */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px]">
          {/* Time axis header */}
          <div className="grid grid-cols-12 gap-3 mb-2 items-center">
            <div className="col-span-3 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Vehicle / SoC
            </div>
            <div className="col-span-9 relative h-5">
              {HOURS.map((h) => (
                <span
                  key={h}
                  className="absolute top-0 text-[10px] font-medium text-slate-400 tabular-nums -translate-x-1/2"
                  style={{ left: `${(h / 24) * 100}%` }}
                >
                  {String(h).padStart(2, '0')}:00
                </span>
              ))}
            </div>
          </div>

          {/* Rows */}
          <div className="relative divide-y divide-slate-100 border-t border-slate-100">
            {items.map((item, idx) => {
              const style = PERIOD_STYLES[item.period] || PERIOD_STYLES.off_peak;
              const leftPct = Math.max(0, Math.min(96, (item.startHour / 24) * 100));
              const maxSpan = 100 - leftPct;
              const widthPct = Math.max(4, Math.min(maxSpan, (item.durationHours / 24) * 100));
              const endHour = Math.min(24, item.startHour + item.durationHours);

              return (
                <div key={item.vehicleId} className="grid grid-cols-12 gap-3 py-2.5 items-center">
                  <div className="col-span-3 min-w-0">
                    <p className="text-xs font-semibold text-navy-900 truncate">
                      {item.plateNumber}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.batteryPercent}% SoC · {item.driverName.split(' ')[0]}
                    </p>
                  </div>

                  <div className="col-span-9 relative h-7 bg-slate-50 rounded-lg border border-slate-100">
                    {/* Vertical 4-hour gridlines */}
                    {HOURS.slice(1, -1).map((h) => (
                      <div
                        key={h}
                        aria-hidden="true"
                        className="absolute top-0 bottom-0 w-px bg-slate-200/70"
                        style={{ left: `${(h / 24) * 100}%` }}
                      />
                    ))}

                    {/* Current time marker */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-[1.5px] bg-electric-500/70 z-10"
                      style={{ left: `${nowPct}%` }}
                      title={`Current time: ${formatHour(nowHour)}`}
                    />

                    {/* Scheduled charging bar */}
                    <div
                      className="absolute top-1 bottom-1 rounded-md shadow-sm flex items-center px-2 overflow-hidden z-20 cursor-default"
                      style={{
                        left: `${leftPct}%`,
                        width: ready ? `${widthPct}%` : '0%',
                        backgroundColor: style.bg,
                        transition: reduce
                          ? 'none'
                          : `width 650ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 40}ms`,
                      }}
                      title={`${item.plateNumber} • ${style.label} • ${formatHour(item.startHour)}–${formatHour(endHour)} • ${item.stationName}`}
                    >
                      <span className="text-[10px] font-semibold text-white whitespace-nowrap truncate">
                        {formatHour(item.startHour)}–{formatHour(endHour)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-end text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-0.5 bg-electric-500 inline-block" />
              Current time ({formatHour(nowHour)})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
