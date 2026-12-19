import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, Database } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [companyName, setCompanyName] = useState('');
  const [storageMode, setStorageMode] = useState('json');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiRequest('/settings').then((res) => {
      setSettings(res.settings);
      setCompanyName(res.company?.name || '');
      setStorageMode(res.storageMode || 'json');
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    await apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify({ ...settings, companyName }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (!settings) {
    return <div className="h-56 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      {saved && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Settings saved successfully.
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <h2 className="font-display font-semibold text-navy-900 text-base">
          Company &amp; Optimization Thresholds
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Company Name</label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Low Battery Alert Threshold (%)
            </label>
            <input
              type="number"
              min="5"
              max="50"
              value={settings.lowBatteryThreshold}
              onChange={(e) => setSettings({ ...settings, lowBatteryThreshold: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Critical Health Threshold (SoH %)
            </label>
            <input
              type="number"
              min="40"
              max="90"
              value={settings.criticalHealthThreshold}
              onChange={(e) => setSettings({ ...settings, criticalHealthThreshold: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Default Target Charge (%)
            </label>
            <input
              type="number"
              min="60"
              max="100"
              value={settings.defaultChargingTargetPercent}
              onChange={(e) => setSettings({ ...settings, defaultChargingTargetPercent: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Map Tile Provider
            </label>
            <select
              value={settings.mapProvider}
              onChange={(e) => setSettings({ ...settings, mapProvider: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            >
              <option value="openstreetmap">OpenStreetMap (Active — No Key Needed)</option>
              <option value="google">Google Maps (Requires API Key)</option>
              <option value="mapbox">Mapbox (Requires Access Token)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <h2 className="font-display font-semibold text-navy-900 text-base">Alert Channels</h2>
        <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
          <span>In-App Notifications</span>
          <input
            type="checkbox"
            checked={settings.notificationsEnabled}
            onChange={(e) => setSettings({ ...settings, notificationsEnabled: e.target.checked })}
            className="h-4 w-4 accent-electric-500"
          />
        </label>
        <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
          <span>Email Maintenance Alerts</span>
          <input
            type="checkbox"
            checked={settings.emailAlerts}
            onChange={(e) => setSettings({ ...settings, emailAlerts: e.target.checked })}
            className="h-4 w-4 accent-electric-500"
          />
        </label>
        <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
          <span>SMS Low-Battery Alerts</span>
          <input
            type="checkbox"
            checked={settings.smsAlerts}
            onChange={(e) => setSettings({ ...settings, smsAlerts: e.target.checked })}
            className="h-4 w-4 accent-electric-500"
          />
        </label>
      </div>

      <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-between text-xs text-slate-600">
        <span className="inline-flex items-center gap-2 font-medium">
          <Database className="h-4 w-4 text-navy-900" />
          Backend Storage Engine: <strong className="uppercase text-navy-900">{storageMode}</strong>
        </span>
        <span>Set <code>MONGO_URI</code> in <code>server/.env</code> to use MongoDB</span>
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold"
      >
        <Save className="h-4 w-4" />
        Save Preferences
      </button>
    </form>
  );
}
