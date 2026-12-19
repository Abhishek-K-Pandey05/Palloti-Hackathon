import React, { useEffect, useState } from 'react';
import { Bell, Send, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { StatusBadge } from '../../components/UI';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [driverId, setDriverId] = useState('all');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState('info');
  const [sentMsg, setSentMsg] = useState('');

  const load = () => {
    apiRequest('/notifications?all=true').then((r) => setNotifications(r.notifications || []));
    apiRequest('/vehicles').then((r) => setVehicles(r.vehicles || []));
  };

  useEffect(load, []);

  const handleSend = async (e) => {
    e.preventDefault();
    setSentMsg('');
    await apiRequest('/notifications', {
      method: 'POST',
      body: JSON.stringify({
        targetRole: driverId === 'all' ? 'all' : 'driver',
        driverId: driverId === 'all' ? null : driverId,
        title,
        message,
        severity,
        type: 'instruction',
      }),
    });
    setTitle('');
    setMessage('');
    setSentMsg('Notification dispatched successfully.');
    load();
  };

  const markRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleSend}
        className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm h-fit space-y-4"
      >
        <div className="flex items-center gap-2">
          <Send className="h-4 w-4 text-electric-600" />
          <h2 className="font-display font-semibold text-navy-900 text-base">
            Dispatch Alert to Driver
          </h2>
        </div>
        {sentMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {sentMsg}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Recipient</label>
          <select
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="all">All Delivery Partners</option>
            {vehicles.map((v) => (
              <option key={v.driverId} value={v.driverId}>
                {v.driverName} ({v.driverId} · {v.plateNumber})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Severity</label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
          >
            <option value="info">Info / Instruction</option>
            <option value="warning">Warning / Priority Update</option>
            <option value="critical">Critical Alert</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Route Detour Advisory"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Message</label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write instructions for the delivery partner..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm resize-none"
          />
        </div>
        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold"
        >
          Send Notification
        </button>
      </form>

      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display font-semibold text-navy-900 text-base flex items-center gap-2">
            <Bell className="h-4 w-4 text-navy-900" />
            Notifications Log ({notifications.length})
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 sm:p-5 flex items-start gap-3 ${n.read ? 'bg-white' : 'bg-sky-50/40'}`}>
              <div
                className={`mt-0.5 h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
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
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="font-semibold text-sm text-navy-900">{n.title}</p>
                  <StatusBadge status={n.severity} />
                </div>
                <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Target: {n.driverId ? `Driver ${n.driverId}` : n.targetRole}
                  </span>
                  {!n.read && (
                    <button
                      onClick={() => markRead(n.id)}
                      className="text-skyaccent-600 font-semibold hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
