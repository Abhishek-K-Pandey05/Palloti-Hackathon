import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, AlertTriangle, Info, Check, ShieldAlert, Map, Zap } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { subscribeToTable } from '../../lib/supabase';
import { StatusBadge } from '../../components/UI';

function sourceLabel(n) {
  if (n.type === 'instruction' || n.type === 'delivery') return 'From Logistics Admin';
  if (n.targetRole === 'all') return 'Higher Authority Broadcast';
  return 'System Alert';
}

export default function DriverAlertsPage() {
  const [notifications, setNotifications] = useState([]);

  const load = () => {
    apiRequest('/notifications').then((r) => setNotifications(r.notifications || []));
  };

  useEffect(() => {
    load();
    return subscribeToTable('notifications', load);
  }, []);

  const markRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display font-semibold text-navy-900 text-base flex items-center gap-2">
            <Bell className="h-4 w-4 text-navy-900" />
            Alerts from Higher Authority
          </h1>
          <p className="text-[11px] text-slate-500">
            Instructions, delivery updates, and notices from your Logistics Admin.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 shrink-0">
          {notifications.filter((n) => !n.read).length} unread
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          to="/driver/map"
          className="py-2 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Map className="h-3.5 w-3.5 text-electric-500" />
          Delivery Map
        </Link>
        <Link
          to="/driver/charging"
          className="py-2 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-navy-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Zap className="h-3.5 w-3.5 text-emerald-600" />
          Charging Map
        </Link>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No alerts from higher authority right now.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 shadow-sm ${
                n.read ? 'bg-white border-slate-200' : 'bg-sky-50/70 border-sky-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                    n.severity === 'critical'
                      ? 'bg-red-100 text-red-600'
                      : n.severity === 'warning'
                        ? 'bg-amber-100 text-amber-600'
                        : 'bg-sky-100 text-sky-600'
                  }`}
                >
                  {n.severity === 'critical' || n.severity === 'warning' ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <Info className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-electric-600 mb-0.5">
                    <ShieldAlert className="h-3 w-3" />
                    {sourceLabel(n)}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-navy-900">{n.title}</h3>
                    <StatusBadge status={n.severity} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {new Date(n.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!n.read && (
                      <button
                        onClick={() => markRead(n.id)}
                        className="inline-flex items-center gap-1 text-electric-700 font-semibold hover:underline"
                      >
                        <Check className="h-3 w-3" /> Mark Read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
