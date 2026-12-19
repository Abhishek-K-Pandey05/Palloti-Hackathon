import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

const STATUS_MAP = {
  available: { label: 'Available', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  on_delivery: { label: 'On Delivery', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  charging: { label: 'Charging', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  maintenance: { label: 'Maintenance', cls: 'bg-red-50 text-red-700 border-red-200' },
  good: { label: 'Good', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  moderate: { label: 'Moderate', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  critical: { label: 'Critical', cls: 'bg-red-50 text-red-700 border-red-200' },
  busy: { label: 'Busy', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  full: { label: 'Full', cls: 'bg-red-50 text-red-700 border-red-200' },
  high: { label: 'High Priority', cls: 'bg-red-50 text-red-700 border-red-200' },
  medium: { label: 'Medium', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  low: { label: 'Low', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  pending: { label: 'Pending', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  assigned: { label: 'Assigned', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  picked_up: { label: 'Picked Up', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  in_transit: { label: 'In Transit', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  info: { label: 'Info', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  warning: { label: 'Warning', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export function StatusBadge({ status, label }) {
  const cfg = STATUS_MAP[status] || {
    label: status || 'Unknown',
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.cls}`}>
      {label || cfg.label}
    </span>
  );
}

export function BatteryBar({ percent, showText = true, size = 'md' }) {
  const val = Math.max(0, Math.min(100, Math.round(percent || 0)));
  const color = val >= 60 ? 'bg-electric-500' : val >= 30 ? 'bg-amber-500' : 'bg-red-500';
  const height = size === 'sm' ? 'h-1.5' : 'h-2';
  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className={`flex-1 bg-slate-200 rounded-full ${height} overflow-hidden`}>
        <div className={`${color} ${height} rounded-full transition-all duration-300`} style={{ width: `${val}%` }} />
      </div>
      {showText && <span className="text-xs font-semibold text-slate-700 tabular-nums w-9 text-right">{val}%</span>}
    </div>
  );
}

export function DataSourceTag({ source = 'simulated' }) {
  const isLive = source === 'live';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
        isLive
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
      title={isLive ? 'Connected to live telematics feed' : 'Simulated demonstration telemetry'}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
      {isLive ? 'Live Data' : 'Simulated Telemetry'}
    </span>
  );
}

function Sparkline({ data, stroke = '#0F213D' }) {
  if (!Array.isArray(data) || data.length < 2) return null;
  const w = 80;
  const h = 24;
  const pad = 2;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data
    .map((val, idx) => {
      const x = pad + (idx / (data.length - 1)) * (w - pad * 2);
      const y = h - pad - ((val - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

/**
 * StatCard — backwards-compatible with string values, adds smooth ease-out
 * count-up (800ms) for numeric values, optional `decimals`, `suffix`, `trend`,
 * and `spark` polyline. Respects `prefers-reduced-motion`.
 */
export function StatCard({
  title,
  value,
  decimals = 0,
  suffix = '',
  subtitle,
  icon: Icon,
  tone = 'navy',
  trend,
  spark,
}) {
  const reduce = useReducedMotion();
  const isNumeric = typeof value === 'number' && Number.isFinite(value);
  const prevRef = useRef(0);
  const [displayNum, setDisplayNum] = useState(isNumeric ? (reduce ? value : 0) : 0);

  useEffect(() => {
    if (!isNumeric) return;
    if (reduce) {
      setDisplayNum(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const to = value;
    const duration = 800;
    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      // cubic ease-out
      const eased = 1 - (1 - t) ** 3;
      setDisplayNum(from + (to - from) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = to;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, isNumeric, reduce]);

  const tones = {
    navy: { box: 'bg-electric-50 text-electric-500', stroke: '#0F213D' },
    green: { box: 'bg-emerald-50 text-emerald-600', stroke: '#10B981' },
    sky: { box: 'bg-sky-50 text-skyaccent-600', stroke: '#38BDF8' },
    amber: { box: 'bg-amber-50 text-amber-600', stroke: '#F59E0B' },
    red: { box: 'bg-red-50 text-red-600', stroke: '#EF4444' },
  };
  const cfg = tones[tone] || tones.navy;

  const formattedValue = isNumeric
    ? `${decimals > 0 ? displayNum.toFixed(decimals) : Math.round(displayNum)}${suffix}`
    : `${value}${suffix}`;

  const hasTrend = typeof trend === 'number' && Number.isFinite(trend) && trend !== 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide truncate">
            {title}
          </p>
          <div className="mt-2 flex items-baseline gap-2 flex-wrap">
            <p className="text-2xl font-display font-semibold text-electric-500 tabular-nums">
              {formattedValue}
            </p>
            {hasTrend && (
              <span
                className={`inline-flex items-center text-[11px] font-semibold tabular-nums ${
                  trend > 0 ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {trend > 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {Math.abs(trend).toFixed(1)}%
              </span>
            )}
          </div>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            {subtitle ? (
              <p className="text-xs text-slate-500 truncate">{subtitle}</p>
            ) : (
              <span />
            )}
            {spark && <Sparkline data={spark} stroke={cfg.stroke} />}
          </div>
        </div>
        {Icon && (
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.box}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
