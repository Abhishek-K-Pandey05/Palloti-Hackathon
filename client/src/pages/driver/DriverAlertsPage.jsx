import React, { useEffect, useState } from 'react';
import { Bell, AlertTriangle, Info, Check } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { StatusBadge } from '../../components/UI';

export default function DriverAlertsPage() {
  const [notifications, setNotifications] = useState([]);

  const load = () => {
    apiRequest('/notifications').then((r) => setNotifications(r.notifications || []));
  };

  useEffect(load, []);

  const markRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-semibold text-navy-900 text-base flex items-center gap-2">
          <Bell className="h-4 w-4 text-navy-900" />
          Notifications &amp; Alerts
        </h1>
        <span className="text-xs text-slate-500">
          {notifications.filter((n) => !n.read).length} unread
        </span>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No notifications right now.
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
