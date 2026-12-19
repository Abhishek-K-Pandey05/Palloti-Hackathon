import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, Zap, Activity, Truck, CheckCircle2 } from 'lucide-react';
import { apiRequest, getStoredToken } from '../../lib/api';
import { StatCard } from '../../components/UI';

export default function AnalyticsReportsPage() {
  const [range, setRange] = useState('weekly');
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest(`/analytics?range=${range}`).then(setData);
  }, [range]);

  const handleDownload = async () => {
    const token = getStoredToken();
    const res = await fetch(`/api/analytics/export?range=${range}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ev-fleet-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) {
    return <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Range Toggle & Download */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1">
          {['daily', 'weekly', 'monthly'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                range === r ? 'bg-skyaccent-500 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <button
          onClick={handleDownload}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold shadow-sm"
        >
          <Download className="h-4 w-4" />
          Download CSV Report
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Energy Consumed"
          value={`${data.kpis.totalConsumptionKwh} kWh`}
          subtitle={`${data.kpis.regenRecoveredKwh} kWh regen recovered`}
          icon={Zap}
          tone="sky"
        />
        <StatCard
          title="Avg Utilization"
          value={`${data.kpis.avgUtilization}%`}
          subtitle={`${range} fleet average`}
          icon={Activity}
          tone="navy"
        />
        <StatCard
          title="Total Deliveries"
          value={data.kpis.totalDeliveries}
          subtitle={`${data.kpis.completedRate}% completion rate`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Fleet Efficiency"
          value={`${data.kpis.fleetEfficiencyKmPerKwh}`}
          subtitle="km per kWh average"
          icon={Truck}
          tone="amber"
        />
      </div>

      {/* Energy & Deliveries Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <h2 className="font-display font-semibold text-navy-900 text-base capitalize">
            {range} Energy Consumption (kWh)
          </h2>
          <p className="text-xs text-slate-500 mb-4">Consumed vs. regenerative braking recovery</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.energySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="consumptionKwh" name="Consumption" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="recoveredKwh" name="Regen Recovered" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Battery Performance by Vehicle
          </h2>
          <p className="text-xs text-slate-500 mb-4">State of Health (SoH) vs. Current Charge (SoC)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.batteryPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="plate" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="health" name="Health (SoH %)" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="soc" name="Charge (SoC %)" stroke="#0EA5E9" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charging Efficiency Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Charging Hub Efficiency
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Hub</th>
                <th className="px-5 py-3">Sessions</th>
                <th className="px-5 py-3">Avg Duration</th>
                <th className="px-5 py-3">Port Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.chargingEfficiency.map((row) => (
                <tr key={row.hub}>
                  <td className="px-5 py-3 font-semibold text-navy-900">{row.hub}</td>
                  <td className="px-5 py-3 text-slate-700">{row.sessions}</td>
                  <td className="px-5 py-3 text-slate-700">{row.avgMinutes} min</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2 max-w-[160px]">
                      <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-2 bg-skyaccent-500 rounded-full" style={{ width: `${row.utilizationPct}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-slate-700">{row.utilizationPct}%</span>
                    </div>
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
