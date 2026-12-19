import React from 'react';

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

export function StatCard({ title, value, subtitle, icon: Icon, tone = 'navy' }) {
  const tones = {
    navy: 'bg-navy-900/5 text-navy-900',
    green: 'bg-emerald-50 text-emerald-600',
    sky: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{title}</p>
          <p className="mt-2 text-2xl font-display font-semibold text-navy-900 tabular-nums">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${tones[tone] || tones.navy}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
