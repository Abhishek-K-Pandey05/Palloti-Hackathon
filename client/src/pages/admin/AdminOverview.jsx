import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  CheckCircle2,
  Navigation,
  Zap,
  Wrench,
  Activity,
  Clock,
  BatteryCharging,
  AlertTriangle,
  Gauge,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { apiRequest } from '../../lib/api';
import { DataSourceTag, StatCard } from '../../components/UI';
import EfficiencyRing from '../../components/dashboard/EfficiencyRing';
import EnergyByVehicle from '../../components/dashboard/EnergyByVehicle';
import ChargingSchedule from '../../components/dashboard/ChargingSchedule';

const ENERGY_RANGES = [
  { key: 'daily', label: '24h', subtitle: 'Hourly consumption vs. regen recovery (kWh)' },
  { key: 'weekly', label: '7d', subtitle: 'Daily consumption vs. regen recovery (kWh)' },
  { key: 'monthly', label: '30d', subtitle: 'Weekly consumption vs. regen recovery (kWh)' },
];

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [energyRange, setEnergyRange] = useState('daily');

  useEffect(() => {
    apiRequest('/dashboard/overview')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
        Failed to load dashboard overview: {error || 'Unknown error'}
      </div>
    );
  }

  const {
    summary,
    statusDistribution,
    batteryOverview,
    chargingEfficiency,
    energyByVehicle = [],
    chargingSchedule = [],
    energyLogs,
    dailyEnergy,
    weeklyUtilization,
    sparks = {},
    trends = {},
    deliveryStats,
    recentActivities,
  } = data;

  const activeRangeCfg =
    ENERGY_RANGES.find((r) => r.key === energyRange) || ENERGY_RANGES[0];
  const energySeries = energyLogs?.[energyRange] || dailyEnergy || [];

  const completionPct = deliveryStats.total
    ? Math.round((deliveryStats.completed / deliveryStats.total) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Fleet command overview — energy, efficiency, utilization, and active charging schedule
        </p>
        <DataSourceTag source={data.dataSource || 'simulated'} />
      </div>

      {/* Top 8 Summary Cards (numeric count-up + trend + sparklines) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Registered Vehicles"
          value={summary.totalVehicles}
          subtitle={`Avg health: ${summary.avgBatteryHealth}% SoH`}
          icon={Truck}
          tone="navy"
        />
        <StatCard
          title="Available Vehicles"
          value={summary.availableVehicles}
          subtitle="Ready for dispatch"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Currently on Delivery"
          value={summary.onDeliveryVehicles}
          subtitle={`${deliveryStats.inTransit + deliveryStats.pickedUp} active transit`}
          icon={Navigation}
          tone="sky"
          spark={sparks.deliveries}
        />
        <StatCard
          title="Vehicles Charging"
          value={summary.chargingVehicles}
          subtitle={`Avg charge: ${summary.avgBatteryPercent}% SoC`}
          icon={Zap}
          tone="amber"
        />
        <StatCard
          title="Requiring Maintenance"
          value={summary.maintenanceVehicles}
          subtitle={`${batteryOverview.critical} critical alert(s)`}
          icon={Wrench}
          tone="red"
        />
        <StatCard
          title="Total Energy Consumption"
          value={summary.totalEnergyConsumption}
          decimals={1}
          suffix=" kWh"
          subtitle="Simulated 24h total"
          icon={Activity}
          tone="navy"
          trend={trends.energy}
          spark={sparks.energy}
        />
        <StatCard
          title="Battery Utilization"
          value={summary.batteryUtilization ?? 0}
          suffix="%"
          subtitle="Daily kWh vs. pack capacity"
          icon={BatteryCharging}
          tone="sky"
          trend={trends.batteryUtilization}
          spark={sparks.utilization}
        />
        <StatCard
          title="Charging Efficiency"
          value={summary.chargingEfficiency ?? 0}
          decimals={1}
          suffix="%"
          subtitle="Simulated transfer ratio"
          icon={Gauge}
          tone={
            (summary.chargingEfficiency ?? 0) >= 90
              ? 'green'
              : (summary.chargingEfficiency ?? 0) >= 80
                ? 'amber'
                : 'red'
          }
          trend={trends.chargingEfficiency}
          spark={sparks.efficiency}
        />
      </div>

      {/* Charts Row 1: Energy Consumption (with 24h / 7d / 30d toggle) + Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display font-semibold text-navy-900 text-base">
                Energy Consumption
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{activeRangeCfg.subtitle}</p>
            </div>
            {energyLogs && (
              <div className="inline-flex bg-slate-100 rounded-xl p-1 gap-0.5">
                {ENERGY_RANGES.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setEnergyRange(r.key)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      energyRange === r.key
                        ? 'bg-electric-500 text-white shadow-sm'
                        : 'text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={energySeries} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="navyEnergyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F213D" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0F213D" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="greenRegenFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="consumptionKwh"
                  name="Consumed (kWh)"
                  stroke="#0F213D"
                  strokeWidth={2.4}
                  fill="url(#navyEnergyFill)"
                />
                <Area
                  type="monotone"
                  dataKey="recoveredKwh"
                  name="Regen Recovered (kWh)"
                  stroke="#10B981"
                  strokeWidth={2.1}
                  fill="url(#greenRegenFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col">
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Vehicle Status Distribution
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Fleet operational breakdown</p>

          <div className="h-48 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution.filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {statusDistribution
                    .filter((d) => d.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-2">
            {statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-2.5 py-2">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                  {item.name}
                </span>
                <span className="font-semibold text-navy-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* NEW Row: Charging Efficiency Ring + Energy by Vehicle */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4">
          <EfficiencyRing
            percentage={chargingEfficiency?.average ?? summary.chargingEfficiency ?? 0}
            isSimulated={chargingEfficiency?.isSimulated !== false}
            note={chargingEfficiency?.note}
            perVehicle={chargingEfficiency?.perVehicle || []}
          />
        </div>
        <div className="lg:col-span-8">
          <EnergyByVehicle items={energyByVehicle} />
        </div>
      </div>

      {/* NEW Row: 24-Hour Charging Schedule Timeline */}
      <ChargingSchedule items={chargingSchedule} />

      {/* Charts Row: Weekly Utilization (navy) + Battery Health & Delivery Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Weekly Fleet Utilization (%)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Percentage of active EV capacity scheduled across deliveries
          </p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyUtilization} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar
                  dataKey="utilization"
                  name="Utilization (%)"
                  fill="#0F213D"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <BatteryCharging className="h-4 w-4 text-electric-500" />
                <h2 className="font-display font-semibold text-navy-900 text-base">
                  Battery Health Overview
                </h2>
              </div>
              <Link to="/admin/battery-health" className="text-xs font-semibold text-electric-500 hover:underline">
                View All
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                <p className="text-xl font-display font-semibold text-emerald-700">{batteryOverview.good}</p>
                <p className="text-[11px] font-medium text-emerald-700 mt-0.5">Good</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                <p className="text-xl font-display font-semibold text-amber-700">{batteryOverview.moderate}</p>
                <p className="text-[11px] font-medium text-amber-700 mt-0.5">Moderate</p>
              </div>
              <div className="rounded-xl bg-red-50 border border-red-200 p-3">
                <p className="text-xl font-display font-semibold text-red-700">{batteryOverview.critical}</p>
                <p className="text-[11px] font-medium text-red-700 mt-0.5">Critical</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-navy-900 text-base">
                Delivery Completion Statistics
              </h2>
              <span className="text-sm font-bold text-electric-500">{completionPct}%</span>
            </div>
            <div className="mt-3 h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-2.5 bg-electric-500 rounded-full transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                <span className="text-slate-500">Completed</span>
                <span className="font-semibold text-emerald-700">{deliveryStats.completed}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                <span className="text-slate-500">In Transit</span>
                <span className="font-semibold text-skyaccent-700">{deliveryStats.inTransit}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                <span className="text-slate-500">Picked Up</span>
                <span className="font-semibold text-amber-700">{deliveryStats.pickedUp}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                <span className="text-slate-500">Assigned</span>
                <span className="font-semibold text-navy-900">{deliveryStats.assigned}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-navy-900 text-base">Recent Activities</h2>
          <Link
            to="/admin/fleet?tab=allot"
            className="px-3.5 py-1.5 rounded-xl bg-electric-500 text-white text-xs font-semibold hover:bg-electric-600 transition-colors"
          >
            + Allot Vehicle
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {recentActivities.map((act) => (
            <div key={act.id} className="py-3 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                    act.type === 'alert'
                      ? 'bg-red-50 text-red-600'
                      : act.type === 'charging'
                        ? 'bg-amber-50 text-amber-600'
                        : act.type === 'completed'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-sky-50 text-sky-600'
                  }`}
                >
                  {act.type === 'alert' ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : act.type === 'charging' ? (
                    <Zap className="h-4 w-4" />
                  ) : act.type === 'completed' ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <Truck className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-navy-900">{act.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{act.detail}</p>
                </div>
              </div>
              <span className="text-[11px] text-slate-400 shrink-0 inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
