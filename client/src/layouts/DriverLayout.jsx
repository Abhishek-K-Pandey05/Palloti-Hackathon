import React, { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Home, Map, Zap, BatteryCharging, Bell, User, Download } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { DataSourceTag } from '../components/UI';

const TABS = [
  { to: '/driver', label: 'Home', icon: Home, end: true },
  { to: '/driver/map', label: 'Map', icon: Map },
  { to: '/driver/charging', label: 'Charge', icon: Zap },
  { to: '/driver/battery', label: 'Battery', icon: BatteryCharging },
  { to: '/driver/alerts', label: 'Alerts', icon: Bell },
  { to: '/driver/profile', label: 'Profile', icon: User },
];

export default function DriverLayout() {
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center">
      <div className="w-full max-w-lg min-h-screen bg-slate-50 shadow-sm sm:border-x sm:border-slate-200 flex flex-col relative">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur border-b border-slate-200 px-4 flex items-center justify-between gap-2">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-electric-500 hover:bg-electric-600 text-white text-[11px] font-semibold shadow-sm"
              >
                <Download className="h-3 w-3" />
                Install App
              </button>
            )}
            <DataSourceTag source="simulated" />
          </div>
        </header>

        {/* Scrollable Screen Content */}
        <main className="flex-1 p-4 pb-36">
          <Outlet />
        </main>

        {/* Bottom Mobile Navigation Bar (safe-area aware for Android gesture bar) */}
        <nav
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-1 pt-1.5 grid grid-cols-6"
          style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
        >
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-electric-600'
                    : 'text-slate-500 hover:text-navy-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`p-1.5 rounded-xl transition-colors ${
                      isActive ? 'bg-electric-50 text-electric-600' : ''
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" size={18} />
                  </div>
                  <span className="mt-0.5">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
