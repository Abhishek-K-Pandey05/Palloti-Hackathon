import React from 'react';
import {
  Truck,
  Package,
  BatteryCharging,
  Route,
  Gauge,
  Zap,
  Clock,
  Weight,
  Info,
} from 'lucide-react';

function fmt(val, unit = '') {
  if (val === null || val === undefined || val === '') return '—';
  return `${val}${unit ? ` ${unit}` : ''}`;
}

export default function VehicleSpecsCard({ spec, compact = false }) {
  if (!spec) return null;

  const items = [
    { label: 'Vehicle Class', value: spec.vehicleClass || '—', icon: Truck },
    { label: 'Battery Capacity', value: fmt(spec.batteryCapacityKwh, 'kWh'), icon: BatteryCharging },
    { label: 'Claimed Range', value: fmt(spec.claimedRangeKm, 'km'), icon: Route },
    { label: 'Payload', value: fmt(spec.payloadKg, 'kg'), icon: Package },
    { label: 'GVW', value: fmt(spec.gvwKg, 'kg'), icon: Weight },
    { label: 'Max Speed', value: fmt(spec.maxSpeedKmph, 'km/h'), icon: Gauge },
    { label: 'Motor Power', value: fmt(spec.motorPowerKw, 'kW'), icon: Zap },
    { label: 'Charging Time', value: fmt(spec.chargingTimeHours, 'hrs'), icon: Clock },
  ];

  return (
    <div className="rounded-2xl border border-electric-100 bg-electric-50/50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-electric-500">
            Selected Vehicle Specifications
          </p>
          <p className="text-sm font-display font-semibold text-navy-900">
            {spec.manufacturer} — {spec.model}
            <span className="ml-2 text-xs font-mono font-normal text-slate-500">
              ({spec.vehicleId})
            </span>
          </p>
        </div>
      </div>

      {/* Logistics Use */}
      <div className="bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 block">
          Logistics Use
        </span>
        <span className="text-xs font-medium text-navy-900 mt-0.5 block">
          {spec.logisticsUse || '—'}
        </span>
      </div>

      {/* Specs Grid */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {items.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200/80 px-3 py-2.5"
          >
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              <Icon className="h-3 w-3 text-electric-500" />
              {label}
            </span>
            <p className="text-xs font-semibold text-navy-900 mt-1 tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {spec.source && (
        <p className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-0.5">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
          <span>Source: {spec.source}</span>
        </p>
      )}
    </div>
  );
}
