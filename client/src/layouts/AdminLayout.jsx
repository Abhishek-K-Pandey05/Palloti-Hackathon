import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  Package,
  MapPin,
  BatteryCharging,
  Zap,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { DataSourceTag } from '../components/UI';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/fleet', label: 'Fleet & Allocation', icon: Truck },
  { to: '/admin/deliveries', label: 'Delivery Management', icon: Package },
  { to: '/admin/track-route', label: 'Track & Optimize', icon: MapPin },
  { to: '/admin/battery-health', label: 'Battery Health', icon: BatteryCharging },
  { to: '/admin/charging-stations', label: 'Charging Stations', icon: Zap },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, company, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const currentItem =
    NAV_ITEMS.find((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to))) ||
    NAV_ITEMS[0];

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Slide-over Navigation Drawer (triggered by three-lines menu button) */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-200 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!menuOpen}
      >
        <div
          className="fixed inset-0 bg-navy-950/40 backdrop-blur-[2px]"
          onClick={() => setMenuOpen(false)}
        />
        <aside
          className={`relative w-72 max-w-[82vw] h-full bg-white text-slate-700 border-r border-slate-200 shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
            menuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80">
            <BrandLogo size="sm" />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-navy-900 hover:bg-slate-100 transition-colors"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
            <p className="text-sm font-semibold text-navy-900 truncate">
              {company?.name || 'SankalpEV Fleet'}
            </p>
            <p className="text-xs text-slate-500 truncate">{user?.name || 'Logistics Admin'}</p>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-electric-50 text-electric-500 border border-electric-100 font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 border border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="p-3 border-t border-slate-200/80">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content Area (Full Width) */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="p-2 -ml-1 rounded-xl text-electric-500 hover:bg-electric-50 border border-slate-200 transition-colors"
              aria-label="Open menu"
              title="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center pr-3 border-r border-slate-200">
              <BrandLogo size="sm" />
            </div>
            <h1 className="text-base sm:text-lg font-display font-semibold text-navy-900 truncate">
              {currentItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:block">
              <DataSourceTag source="simulated" />
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/notifications')}
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-electric-500" />
            </button>
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200">
              <div className="h-8 w-8 rounded-full bg-electric-50 text-electric-500 border border-electric-100 flex items-center justify-center text-xs font-semibold">
                {(user?.name || 'A').slice(0, 1).toUpperCase()}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-navy-900">{user?.name || 'Admin'}</p>
                <p className="text-[11px] text-slate-500">Logistics Admin</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-20 lg:pb-24 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
