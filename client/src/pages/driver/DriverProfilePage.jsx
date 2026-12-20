import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Phone, Truck, IdCard, Package } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/UI';

export default function DriverProfilePage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/driver/profile')
      .then(setProfile)
      .catch((err) => setError(err.message || 'Unable to load profile.'));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  if (error && !profile) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!profile) {
    return <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const { driver, company, vehicle, deliveryHistory } = profile;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm text-center">
        <div className="h-16 w-16 rounded-full bg-blue-100 border border-blue-200 text-electric-600 flex items-center justify-center text-2xl font-display font-bold mx-auto">
          {(driver.name || 'D').slice(0, 1).toUpperCase()}
        </div>
        <h1 className="mt-3 text-lg font-display font-semibold text-navy-900">{driver.name}</h1>
        <p className="text-xs text-slate-500">{company?.name || 'EV Logistics Fleet'}</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 shadow-sm text-sm">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500 inline-flex items-center gap-2">
            <IdCard className="h-4 w-4 text-slate-400" /> Driver ID
          </span>
          <span className="font-mono font-semibold text-navy-900 text-xs">{driver.driverId}</span>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500 inline-flex items-center gap-2">
            <Phone className="h-4 w-4 text-slate-400" /> Mobile Number
          </span>
          <span className="font-medium text-navy-900 text-xs">{driver.mobile}</span>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500 inline-flex items-center gap-2">
            <Truck className="h-4 w-4 text-slate-400" /> Assigned Vehicle
          </span>
          <span className="font-medium text-navy-900 text-xs">{vehicle?.model || '—'}</span>
        </div>
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500">Vehicle Registration Number</span>
          <span className="font-mono font-semibold text-navy-900 text-xs">
            {vehicle?.plateNumber || '—'}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <h2 className="text-xs font-semibold text-navy-900 uppercase tracking-wide flex items-center gap-1.5 mb-3">
          <Package className="h-4 w-4" /> Delivery History ({deliveryHistory.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {deliveryHistory.map((d) => (
            <div key={d.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-navy-900 truncate">
                  {d.code} · {d.dropLocation}
                </p>
                <p className="text-[11px] text-slate-500">
                  {d.distanceKm} km · {d.estimatedEnergyKwh} kWh
                </p>
              </div>
              <StatusBadge status={d.status} />
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleLogout}
        className="w-full py-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </div>
  );
}
