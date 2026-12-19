import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export default function EfficiencyRing({
  percentage = 0,
  isSimulated = true,
  note,
  perVehicle = [],
}) {
  const reduce = useReducedMotion();
  const target = Math.max(0, Math.min(100, Number(percentage) || 0));
  const [animatedPct, setAnimatedPct] = useState(reduce ? target : 0);

  useEffect(() => {
    if (reduce) {
      setAnimatedPct(target);
      return;
    }
    const duration = 950;
    const startTime = performance.now();
    let rafId = null;

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - t) ** 3;
      setAnimatedPct(target * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, reduce]);

  const size = 152;
  const strokeWidth = 13;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (animatedPct / 100) * circumference;

  const ringColor =
    target >= 90 ? '#10B981' : target >= 80 ? '#F59E0B' : '#EF4444';
  const statusLabel =
    target >= 90 ? 'Optimal' : target >= 80 ? 'Moderate' : 'Attention';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Charging Efficiency
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fleet average transfer ratio
          </p>
        </div>
        <span
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
          style={{
            backgroundColor: `${ringColor}14`,
            borderColor: `${ringColor}40`,
            color: ringColor,
          }}
        >
          {statusLabel}
        </span>
      </div>

      <div className="flex flex-col items-center justify-center my-4">
        <div className="relative" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            aria-label={`Charging efficiency ${target}%`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={ringColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-display font-bold text-electric-500 tabular-nums leading-none">
              {animatedPct.toFixed(1)}%
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mt-1">
              {isSimulated ? 'Simulated' : 'Measured'}
            </span>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-600 text-center max-w-[230px]">
          Energy into battery / energy from charger
        </p>
      </div>

      {perVehicle.length > 0 && (
        <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-slate-500">Best</span>
            <span className="font-semibold text-emerald-700 tabular-nums">
              {Math.max(...perVehicle.map((v) => v.efficiencyPct))}%
            </span>
          </div>
          <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-slate-500">Lowest</span>
            <span className="font-semibold text-amber-700 tabular-nums">
              {Math.min(...perVehicle.map((v) => v.efficiencyPct))}%
            </span>
          </div>
        </div>
      )}

      {note && (
        <p className="mt-2.5 text-[10px] text-slate-400 leading-snug">{note}</p>
      )}
    </div>
  );
}
