import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BatteryCharging,
  Map,
  Zap,
  ArrowRight,
  Bell,
  Truck,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { BatteryBar, StatusBadge } from '../../components/UI';

export default function DriverDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiRequest('/driver/dashboard').then(setData);
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        <div className="h-24 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const { driver, vehicle, stats, activeDelivery, nearbyStations } = data;

  return (
    <div className="space-y-4">
      {/* Driver Hero Card — Light & Dark Blue Theme */}
      <div className="bg-gradient-to-br from-white via-blue-50/55 to-sky-50/65 border border-slate-200 text-navy-900 rounded-2xl p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Delivery Partner</p>
            <h1 className="text-xl font-display font-semibold mt-0.5 text-navy-900">{driver.name}</h1>
            <p className="text-xs text-slate-600 font-mono mt-0.5">
              {driver.driverId} · {vehicle?.plateNumber || 'Unassigned'}
            </p>
          </div>
          <Link
            to="/driver/alerts"
            className="relative p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900"
          >
            <Bell className="h-4 w-4" />
            {stats.unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-electric-500 text-white text-[10px] font-bold flex items-center justify-center">
                {stats.unreadNotifications}
              </span>
            )}
          </Link>
        </div>

        {vehicle && (
          <div className="mt-4 bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                <BatteryCharging className="h-4 w-4 text-electric-600" />
                Current Battery
              </span>
              <StatusBadge status={vehicle.status} />
            </div>
            <div className="flex items-end justify-between gap-4">
              <div className="flex-1">
                <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full ${
                      vehicle.batteryPercent >= 60
                        ? 'bg-electric-500'
                        : vehicle.batteryPercent >= 30
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                    }`}
                    style={{ width: `${vehicle.batteryPercent}%` }}
                  />
                </div>
              </div>
              <span className="text-2xl font-display font-bold leading-none text-navy-900">
                {vehicle.batteryPercent}%
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>Est. range: {vehicle.estimatedRangeKm} km</span>
              <span>Health: {vehicle.batteryHealth}% SoH</span>
            </div>
          </div>
        )}
      </div>

      {/* Today's Stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm">
          <Truck className="h-4 w-4 text-navy-900 mx-auto" />
          <p className="text-xl font-display font-bold text-navy-900 mt-1">{stats.todayDeliveries}</p>
          <p className="text-[10px] font-medium text-slate-500">Today&apos;s Total</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 mx-auto" />
          <p className="text-xl font-display font-bold text-emerald-600 mt-1">{stats.completedDeliveries}</p>
          <p className="text-[10px] font-medium text-slate-500">Completed</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm">
          <Clock className="h-4 w-4 text-skyaccent-600 mx-auto" />
          <p className="text-xl font-display font-bold text-skyaccent-600 mt-1">{stats.pendingDeliveries}</p>
          <p className="text-[10px] font-medium text-slate-500">Pending</p>
        </div>
      </div>

      {/* Active Delivery Card */}
      {activeDelivery ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-skyaccent-600">
              Active Delivery · {activeDelivery.code}
            </span>
            <StatusBadge status={activeDelivery.status} />
          </div>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 rounded-full bg-navy-900 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px]">Pickup</span>
                <span className="font-semibold text-navy-900">{activeDelivery.pickupLocation}</span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <span className="mt-1 h-2 w-2 rounded-full bg-electric-500 shrink-0" />
              <div>
                <span className="text-slate-400 block text-[10px]">Drop</span>
                <span className="font-semibold text-navy-900">{activeDelivery.dropLocation}</span>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{activeDelivery.distanceKm} km · ETA {activeDelivery.etaMinutes || 20} min</span>
            <span>{activeDelivery.estimatedEnergyKwh} kWh est.</span>
          </div>
          <Link
            to="/driver/map"
            className="mt-3 w-full py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Map className="h-4 w-4" />
            Open Delivery Map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-sm">
          <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
          <p className="font-semibold text-navy-900 text-sm mt-2">All caught up!</p>
          <p className="text-xs text-slate-500 mt-0.5">No pending deliveries assigned right now.</p>
        </div>
      )}

      {/* Nearest Fast Charger */}
      {nearbyStations?.[0] && (
        <Link
          to="/driver/charging"
          className="block bg-emerald-50 border border-emerald-200 rounded-2xl p-4 hover:bg-emerald-100/70 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-electric-500 text-white flex items-center justify-center shrink-0">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-900">
                  {nearbyStations[0].name}
                </p>
                <p className="text-[11px] text-emerald-700">
                  {nearbyStations[0].distanceKm} km away · {nearbyStations[0].availablePoints} open ·{' '}
                  {nearbyStations[0].chargingSpeedKw} kW
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-emerald-700" />
          </div>
        </Link>
      )}

      {vehicle && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-semibold text-navy-900 mb-2">Vehicle Health Quick Check</p>
          <BatteryBar percent={vehicle.batteryPercent} />
          <p className="text-[11px] text-slate-500 mt-2">{vehicle.recommendation}</p>
        </div>
      )}
    </div>
  );
}
