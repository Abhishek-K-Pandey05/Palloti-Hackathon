import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  Package,
  MapPin,
  BatteryCharging,
  Zap,
  Route,
  CarFront,
  BarChart3,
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
  { to: '/admin/allot-vehicle', label: 'Allot Vehicle', icon: Truck },
  { to: '/admin/deliveries', label: 'Delivery Management', icon: Package },
  { to: '/admin/track-location', label: 'Track Location', icon: MapPin },
  { to: '/admin/battery-health', label: 'Battery Health', icon: BatteryCharging },
  { to: '/admin/charging-stations', label: 'Charging Stations', icon: Zap },
  { to: '/admin/route-optimization', label: 'Route Optimization', icon: Route },
  { to: '/admin/fleet', label: 'Fleet Management', icon: CarFront },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, company, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentItem =
    NAV_ITEMS.find((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to))) ||
    NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white text-slate-700 border-r border-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80">
        <BrandLogo size="sm" />
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-navy-900 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Workspace</p>
        <p className="text-sm font-semibold text-navy-900 truncate mt-0.5">
          {company?.name || 'EV Logistics Fleet'}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-electric-600 border border-blue-200/90'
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
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-display font-semibold text-navy-900 truncate">
              {currentItem.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block">
              <DataSourceTag source="simulated" />
            </div>
            <button
              onClick={() => navigate('/admin/notifications')}
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-electric-500" />
            </button>
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200">
              <div className="h-8 w-8 rounded-full bg-blue-100 text-electric-600 border border-blue-200 flex items-center justify-center text-xs font-semibold">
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
