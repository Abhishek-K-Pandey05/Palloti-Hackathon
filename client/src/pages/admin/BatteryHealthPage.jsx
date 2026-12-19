import React, { useEffect, useState } from 'react';
import { AlertTriangle, BatteryCharging, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { BatteryBar, StatCard, StatusBadge } from '../../components/UI';

export default function BatteryHealthPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/battery/health')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Average Battery Health"
          value={`${data.summary.avgHealth}%`}
          subtitle="Fleet-wide SoH rating"
          icon={BatteryCharging}
          tone="green"
        />
        <StatCard
          title="Good Condition"
          value={data.summary.good}
          subtitle="SoH ≥ 85% & SoC ≥ 35%"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Moderate Condition"
          value={data.summary.moderate}
          subtitle="Monitor charging cycles"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          title="Critical Alerts"
          value={data.summary.critical}
          subtitle="Immediate action advised"
          icon={ShieldAlert}
          tone="red"
        />
      </div>

      {/* Active Alerts */}
      {data.alerts.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-display font-semibold text-navy-900 text-base mb-3">
            Active Battery &amp; Maintenance Alerts ({data.alerts.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.alerts.map((a) => (
              <div
                key={a.vehicleId}
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  a.severity === 'critical'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    a.severity === 'critical' ? 'text-red-600' : 'text-amber-600'
                  }`}
                />
                <div className="text-xs">
                  <p className="font-semibold text-navy-900">
                    {a.plateNumber} — {a.driverName} ({a.batteryPercent}% SoC · {a.batteryHealth}% SoH)
                  </p>
                  <p className="mt-1 text-slate-700 leading-relaxed">{a.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Battery Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Fleet Battery Diagnostics
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Vehicle Number</th>
                <th className="px-5 py-3">Current Battery %</th>
                <th className="px-5 py-3">Battery Health %</th>
                <th className="px-5 py-3">Capacity (kWh)</th>
                <th className="px-5 py-3">Est. Driving Range</th>
                <th className="px-5 py-3">Battery Purchase Date</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.vehicles.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-navy-900">{v.plateNumber}</p>
                    <p className="text-xs text-slate-500">
                      {v.batteryOriginal ? 'Original pack' : 'Replaced pack'} · {v.cycleCount} cycles
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <BatteryBar percent={v.batteryPercent} size="sm" />
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`font-semibold tabular-nums ${
                        v.batteryHealth >= 85
                          ? 'text-emerald-700'
                          : v.batteryHealth >= 70
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {v.batteryHealth}%
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-slate-700 tabular-nums">
                    {v.batteryCapacityKwh} kWh
                  </td>
                  <td className="px-5 py-3.5 font-medium text-navy-900 tabular-nums">
                    {v.estimatedRangeKm} km
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 text-xs">{v.batteryPurchaseDate}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={v.batteryStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
