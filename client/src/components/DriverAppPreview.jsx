import React, { useState } from 'react';
import {
  Home,
  Map as MapIcon,
  Zap,
  BatteryCharging,
  Bell,
  User,
  TrendingDown,
  Navigation,
  CheckCircle2,
  Clock,
  Truck,
  ShieldAlert,
  Play,
  PackageCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

const PREVIEW_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'map', label: 'Map', icon: MapIcon },
  { id: 'charge', label: 'Charge', icon: Zap },
  { id: 'battery', label: 'Battery', icon: BatteryCharging },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function DriverAppPreview() {
  const [tab, setTab] = useState('home');

  return (
    <div className="w-[300px] sm:w-[318px] rounded-[2.6rem] bg-navy-950 p-2.5 shadow-2xl shadow-navy-950/20 ring-1 ring-slate-300/60">
      <div className="bg-slate-50 rounded-[2.1rem] overflow-hidden text-navy-900 flex flex-col h-[580px] border border-slate-200/80">
        {/* Realistic Android Status Bar */}
        <div className="bg-white px-5 pt-2.5 pb-1 flex items-center justify-between text-[10px] font-semibold text-navy-900">
          <span>9:41</span>
          <span className="h-3.5 w-16 rounded-full bg-slate-900/90" />
          <span className="inline-flex items-center gap-1">5G · 87%</span>
        </div>

        {/* Actual SankalpEV Driver Top App Bar (matches DriverLayout.jsx) */}
        <div className="bg-white/95 border-b border-slate-200 px-3.5 h-11 flex items-center justify-between shrink-0">
          <BrandLogo size="sm" />
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Simulated
          </span>
        </div>

        {/* Scrollable Screen Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-left">
          {tab === 'home' && (
            <>
              {/* Header + Battery Card */}
              <div className="bg-gradient-to-br from-white via-blue-50/60 to-sky-50/70 border border-slate-200 rounded-2xl p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[9px] text-slate-500 font-medium">Delivery Partner</p>
                    <p className="text-sm font-display font-semibold text-navy-900 leading-tight">
                      Rohan Deshmukh
                    </p>
                    <p className="text-[9px] font-mono text-slate-600 mt-0.5">
                      DRV-101 · MH-31-EV-1024
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTab('alerts')}
                      className="relative p-1.5 rounded-lg bg-white border border-slate-200 text-navy-900"
                      aria-label="Preview Alerts"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span className="absolute -top-1 -right-1 h-3.5 min-w-[14px] px-0.5 rounded-full bg-electric-500 text-white text-[8px] font-bold flex items-center justify-center">
                        2
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('profile')}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 text-navy-900"
                      aria-label="Preview Profile"
                    >
                      <User className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 bg-white border border-slate-200/80 rounded-xl p-2.5">
                  <div className="flex items-center justify-between text-[9px] mb-1.5">
                    <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                      <BatteryCharging className="h-3.5 w-3.5 text-electric-600" />
                      Current Battery
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[8px] font-semibold">
                      On Delivery
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-2 bg-emerald-500 rounded-full w-[84%]" />
                    </div>
                    <span className="text-base font-display font-bold text-navy-900 leading-none">
                      84%
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[8.5px] text-slate-500">
                    <span>Est. range: 176 km</span>
                    <span>Health: 96% SoH</span>
                  </div>
                </div>
              </div>

              {/* 3-Button Quick Access Strip */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTab('map')}
                  className="bg-white border border-slate-200 rounded-xl p-2 text-center shadow-sm hover:border-electric-300 transition-colors"
                >
                  <div className="h-6 w-6 rounded-lg bg-electric-50 text-electric-600 flex items-center justify-center mx-auto">
                    <MapIcon className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-[9px] font-semibold text-navy-900 mt-1">Delivery Map</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('charge')}
                  className="bg-white border border-slate-200 rounded-xl p-2 text-center shadow-sm hover:border-emerald-300 transition-colors"
                >
                  <div className="h-6 w-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <Zap className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-[9px] font-semibold text-navy-900 mt-1">Charging Map</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('alerts')}
                  className="relative bg-white border border-slate-200 rounded-xl p-2 text-center shadow-sm hover:border-amber-300 transition-colors"
                >
                  <span className="absolute top-1 right-1 h-3 min-w-[12px] px-0.5 rounded-full bg-red-500 text-white text-[7px] font-bold flex items-center justify-center">
                    2
                  </span>
                  <div className="h-6 w-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                    <Bell className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-[9px] font-semibold text-navy-900 mt-1">Alerts</p>
                </button>
              </div>

              {/* Lowest Charging Price Card */}
              <div className="bg-white rounded-2xl border border-emerald-200 p-2.5 shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <div className="h-6 w-6 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                      <TrendingDown className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-display font-semibold text-navy-900 leading-tight">
                        Lowest Charging Price
                      </p>
                      <p className="text-[8px] text-slate-500">Find affordable charging near you</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('charge')}
                    className="text-[8.5px] font-semibold text-electric-500 shrink-0"
                  >
                    View All →
                  </button>
                </div>

                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-2">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <span className="inline-block px-1.5 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700 text-[7.5px] font-semibold">
                        Estimated Off-Peak Price
                      </span>
                      <p className="mt-1 text-[10.5px] font-semibold text-navy-900 truncate">
                        Wardha Rd Fast Charge
                      </p>
                      <p className="text-[8.5px] text-slate-500">2.4 km away</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-display font-bold text-emerald-700 leading-none">
                        ₹12.00
                      </p>
                      <p className="text-[8px] text-slate-500">per kWh</p>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTab('charge')}
                      className="py-1 rounded-lg bg-white border border-slate-300 text-navy-900 text-[8.5px] font-semibold"
                    >
                      View Station
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('map')}
                      className="py-1 rounded-lg bg-electric-500 text-white text-[8.5px] font-semibold inline-flex items-center justify-center gap-0.5"
                    >
                      <Navigation className="h-2.5 w-2.5" />
                      Navigate
                    </button>
                  </div>
                </div>
              </div>

              {/* Compact Delivery Stats */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="bg-white rounded-xl border border-slate-200 py-2">
                  <Truck className="h-3 w-3 text-navy-900 mx-auto" />
                  <p className="text-sm font-bold text-navy-900 leading-tight mt-0.5">4</p>
                  <p className="text-[8px] text-slate-500">Today</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 py-2">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600 mx-auto" />
                  <p className="text-sm font-bold text-emerald-600 leading-tight mt-0.5">2</p>
                  <p className="text-[8px] text-slate-500">Completed</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 py-2">
                  <Clock className="h-3 w-3 text-skyaccent-600 mx-auto" />
                  <p className="text-sm font-bold text-skyaccent-600 leading-tight mt-0.5">2</p>
                  <p className="text-[8px] text-slate-500">Pending</p>
                </div>
              </div>
            </>
          )}

          {tab === 'map' && (
            <>
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-[#eef3f8] shadow-sm relative h-[195px]">
                <svg viewBox="0 0 260 195" className="w-full h-full">
                  <rect width="260" height="195" fill="#e8eef5" />
                  <path d="M0 40 L260 55 M0 115 L260 95 M0 160 L260 170 M60 0 L45 195 M145 0 L155 195 M215 0 L200 195" stroke="#ffffff" strokeWidth="6" />
                  <path d="M0 40 L260 55 M0 115 L260 95 M60 0 L45 195 M145 0 L155 195" stroke="#d5e0ec" strokeWidth="1.2" strokeDasharray="4 4" />
                  <path d="M52 145 Q 105 90, 150 96 T 212 42" fill="none" stroke="#10B981" strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="52" cy="145" r="8" fill="#0F213D" />
                  <text x="52" y="148.5" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">P</text>
                  <circle cx="130" cy="96" r="7" fill="#38BDF8" stroke="white" strokeWidth="2" />
                  <circle cx="212" cy="42" r="8" fill="#10B981" />
                  <text x="212" y="45.5" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">D</text>
                </svg>
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-[8.5px] font-semibold text-navy-900 shadow-sm">
                  Live GPS Route
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[9px] font-mono text-slate-500">DLV-2041</p>
                    <p className="text-xs font-semibold text-navy-900">MIHAN SEZ Cargo Terminal</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[8.5px] font-semibold">
                    In Transit
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[9.5px] bg-slate-50 rounded-xl p-2">
                  <div>
                    <span className="text-slate-400 block text-[8px]">Distance</span>
                    <span className="font-semibold text-navy-900">13.4 km</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[8px]">ETA</span>
                    <span className="font-semibold text-navy-900">22 min</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[9px] font-semibold text-white">
                  <span className="py-1.5 rounded-lg bg-indigo-500 inline-flex items-center justify-center gap-1">
                    <Play className="h-2.5 w-2.5" /> Start Delivery
                  </span>
                  <span className="py-1.5 rounded-lg bg-skyaccent-500 inline-flex items-center justify-center gap-1">
                    <Navigation className="h-2.5 w-2.5" /> Navigate
                  </span>
                  <span className="py-1.5 rounded-lg bg-amber-500 inline-flex items-center justify-center gap-1">
                    <PackageCheck className="h-2.5 w-2.5" /> Picked Up
                  </span>
                  <span className="py-1.5 rounded-lg bg-electric-500 inline-flex items-center justify-center gap-1">
                    <CheckCircle2 className="h-2.5 w-2.5" /> Complete
                  </span>
                </div>
              </div>
            </>
          )}

          {tab === 'charge' && (
            <div className="space-y-2">
              <p className="text-xs font-display font-semibold text-navy-900">
                Nearby Charging Stations
              </p>
              {[
                { name: 'Wardha Rd Fast Charge', dist: '2.4 km', rate: '₹12.00', period: 'Off-Peak', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                { name: 'Sitabuldi Hub Chargers', dist: '3.1 km', rate: '₹12.80', period: 'Normal', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
                { name: 'Sadar Metro Plaza', dist: '4.6 km', rate: '₹14.50', period: 'Normal', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
                { name: 'MIHAN Freight EV Depot', dist: '9.8 km', rate: '₹15.20', period: 'Peak', cls: 'bg-red-50 text-red-700 border-red-200' },
              ].map((st) => (
                <div key={st.name} className="bg-white rounded-xl border border-slate-200 p-2.5 shadow-sm flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold text-navy-900 truncate">{st.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[8.5px] text-slate-500">{st.dist}</span>
                      <span className={`px-1.5 py-0.2 rounded-full border text-[7.5px] font-semibold ${st.cls}`}>
                        {st.period}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-navy-900">{st.rate}</p>
                    <p className="text-[7.5px] text-slate-400">est./kWh</p>
                  </div>
                </div>
              ))}
              <p className="text-[8.5px] text-slate-500 text-center pt-1">
                Estimated demonstration tariff · OpenStreetMap stations
              </p>
            </div>
          )}

          {tab === 'battery' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-sm space-y-3">
              <p className="text-xs font-semibold text-navy-900">MH-31-EV-1024</p>
              <div className="w-24 h-24 rounded-full border-[8px] border-emerald-500/90 bg-emerald-50/40 flex flex-col items-center justify-center mx-auto">
                <span className="text-xl font-display font-bold text-navy-900">84%</span>
                <span className="text-[8.5px] text-emerald-700 font-semibold">Good</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-left text-[9.5px]">
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                  <span className="text-slate-400 block text-[8px]">Health (SoH)</span>
                  <span className="font-bold text-navy-900">96%</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                  <span className="text-slate-400 block text-[8px]">Est. Range</span>
                  <span className="font-bold text-navy-900">176 km</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                  <span className="text-slate-400 block text-[8px]">Capacity</span>
                  <span className="font-bold text-navy-900">42 kWh</span>
                </div>
                <div className="bg-slate-50 rounded-xl p-2 border border-slate-200/80">
                  <span className="text-slate-400 block text-[8px]">Efficiency</span>
                  <span className="font-bold text-navy-900">5.2 km/kWh</span>
                </div>
              </div>
            </div>
          )}

          {tab === 'alerts' && (
            <div className="space-y-2">
              <p className="text-xs font-display font-semibold text-navy-900">
                Alerts from Higher Authority
              </p>
              <div className="rounded-xl bg-sky-50/80 border border-sky-200 p-2.5 space-y-1">
                <span className="inline-flex items-center gap-1 text-[8px] font-semibold text-electric-600">
                  <ShieldAlert className="h-2.5 w-2.5" /> From Logistics Admin
                </span>
                <p className="text-[10.5px] font-semibold text-navy-900">Priority Route Active</p>
                <p className="text-[9px] text-slate-600 leading-snug">
                  DLV-2041 to MIHAN SEZ is active. Maintain smooth braking for optimal regen.
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-1">
                <span className="inline-flex items-center gap-1 text-[8px] font-semibold text-emerald-700">
                  <ShieldAlert className="h-2.5 w-2.5" /> Higher Authority Broadcast
                </span>
                <p className="text-[10.5px] font-semibold text-navy-900">Off-Peak Charging Window</p>
                <p className="text-[9px] text-slate-600 leading-snug">
                  Lowest estimated tariffs available between 00:00 and 06:00 at Nagpur hubs.
                </p>
              </div>
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-2.5">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-sm">
                <div className="h-12 w-12 rounded-full bg-blue-100 border border-blue-200 text-electric-600 flex items-center justify-center text-lg font-bold mx-auto">
                  R
                </div>
                <p className="mt-2 text-xs font-semibold text-navy-900">Rohan Deshmukh</p>
                <p className="text-[9px] text-slate-500">Apex Green Logistics</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-[9.5px]">
                <div className="px-3 py-2 flex justify-between"><span className="text-slate-500">Driver ID</span><span className="font-mono font-semibold">DRV-101</span></div>
                <div className="px-3 py-2 flex justify-between"><span className="text-slate-500">Mobile</span><span className="font-semibold">9811100101</span></div>
                <div className="px-3 py-2 flex justify-between"><span className="text-slate-500">Vehicle</span><span className="font-semibold">Tata Ace EV</span></div>
                <div className="px-3 py-2 flex justify-between"><span className="text-slate-500">Plate</span><span className="font-mono font-semibold">MH-31-EV-1024</span></div>
              </div>
            </div>
          )}
        </div>

        {/* Actual 6-Tab Bottom Navigation Bar (matches DriverLayout.jsx) */}
        <div className="bg-white/95 border-t border-slate-200 px-1 py-1.5 grid grid-cols-6 shrink-0">
          {PREVIEW_TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex flex-col items-center justify-center py-0.5 rounded-lg text-[8px] font-medium transition-colors ${
                  active ? 'text-electric-600' : 'text-slate-500 hover:text-navy-900'
                }`}
              >
                <div className={`p-1 rounded-lg ${active ? 'bg-electric-50 text-electric-600' : ''}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
