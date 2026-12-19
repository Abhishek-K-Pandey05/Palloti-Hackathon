import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  Route,
  MapPin,
  BatteryCharging,
  Zap,
  BarChart3,
  PackageCheck,
  BellRing,
  ArrowRight,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  X,
  Mail,
  Phone,
  Building2,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

const FEATURES = [
  {
    icon: Truck,
    title: 'Smart Vehicle Allocation',
    description:
      'Score and assign the best electric vehicle for each order based on battery charge, health, range margin, availability, and distance to pickup.',
  },
  {
    icon: Route,
    title: 'Intelligent Route Optimization',
    description:
      'Compare energy-efficient, shortest, and express routes with estimated kWh usage, traffic impact, and automatic charging stop suggestions.',
  },
  {
    icon: MapPin,
    title: 'Real-Time Vehicle Tracking',
    description:
      'Monitor active deliveries, idle units, charging vehicles, and maintenance flags on an interactive fleet map with instant status popups.',
  },
  {
    icon: BatteryCharging,
    title: 'Battery Health Monitoring',
    description:
      'Track state of charge, state of health, pack capacity, cycle counts, and color-coded alerts to prevent unexpected downtime.',
  },
  {
    icon: Zap,
    title: 'Smart Charging Station Management',
    description:
      'Locate nearby charging hubs with open connectors, charger speeds, estimated charge durations, and vehicle-specific recommendations.',
  },
  {
    icon: BarChart3,
    title: 'Fleet Energy Analytics',
    description:
      'Analyze daily, weekly, and monthly energy consumption, regenerative recovery, vehicle utilization, and exportable CSV performance reports.',
  },
  {
    icon: PackageCheck,
    title: 'Delivery Management',
    description:
      'Manage every dispatch lifecycle from assignment and pickup through transit and completion with synchronized driver mobile updates.',
  },
  {
    icon: BellRing,
    title: 'Automated Alerts and Notifications',
    description:
      'Send low-battery warnings, route updates, priority changes, and direct dispatcher instructions straight to delivery partners.',
  },
];

const FOOTER_MODALS = {
  about: {
    title: 'About EV Fleet Optimizer',
    icon: Building2,
    body: 'EV Fleet Optimizer is a unified logistics software platform designed for commercial electric vehicle fleets. It connects dispatch administrators and delivery partners through transparent vehicle allocation scoring, energy-aware routing, battery diagnostics, and charging hub coordination.',
  },
  contact: {
    title: 'Contact Us',
    icon: Mail,
    body: 'Have questions about onboarding your electric fleet or running a pilot? Reach our team at support@evfleetoptimizer.com or call +91 712 555 0194 (Mon–Sat, 09:00–19:00 IST). Office: Sitabuldi Central Tech Park, Nagpur.',
  },
  privacy: {
    title: 'Privacy Policy',
    icon: ShieldCheck,
    body: 'We collect only operational data required to coordinate fleet vehicles, drivers, and deliveries. Passwords are hashed using bcrypt, API sessions are protected by signed JWT tokens, and simulated telemetry is clearly distinguished from live GPS integrations.',
  },
  terms: {
    title: 'Terms & Conditions',
    icon: CheckCircle2,
    body: 'Fleet operators remain responsible for verifying vehicle roadworthiness, local traffic laws, and physical charger compatibility. Route energy estimates and simulated demo metrics are provided for operational planning assistance.',
  },
};

function QrPlaceholder() {
  // Clean crisp deterministic SVG QR-style pattern
  const pattern = [
    1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,
    1,0,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,0,1,
    1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,1,1,0,1,
    1,0,1,1,1,0,1,0,0,0,1,0,1,0,1,1,1,0,1,
    1,0,1,1,1,0,1,0,1,0,0,0,1,0,1,1,1,0,1,
    1,0,0,0,0,0,1,0,0,1,1,0,1,0,0,0,0,0,1,
    1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,
    0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,
    1,1,0,1,1,0,1,1,0,1,0,1,1,0,1,0,1,1,0,
    0,1,1,0,0,1,0,0,1,0,1,0,0,1,0,1,0,0,1,
    1,0,1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1,1,
    0,0,0,0,0,0,0,0,1,0,1,0,1,0,0,1,1,0,0,
    1,1,1,1,1,1,1,0,0,1,0,1,1,1,0,1,0,1,0,
    1,0,0,0,0,0,1,0,1,0,1,0,0,0,1,0,1,0,1,
    1,0,1,1,1,0,1,0,1,1,0,1,1,0,1,1,1,1,0,
    1,0,1,1,1,0,1,0,0,0,1,0,0,1,0,0,1,0,1,
    1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,1,0,1,1,
    1,0,0,0,0,0,1,0,0,1,0,1,0,1,0,0,1,0,0,
    1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,0,1,1,
  ];
  const size = 19;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-28 h-28 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
      {pattern.map((cell, idx) =>
        cell ? (
          <rect
            key={idx}
            x={idx % size}
            y={Math.floor(idx / size)}
            width="1"
            height="1"
            fill="#0F172A"
            rx="0.15"
          />
        ) : null
      )}
    </svg>
  );
}

export default function HomePage() {
  const [activeModal, setActiveModal] = useState(null);
  const modal = activeModal ? FOOTER_MODALS[activeModal] : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header — strictly Logo + ONLY Register Logistics & Login */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              to="/register"
              className="inline-flex items-center justify-center px-3.5 sm:px-4 py-2 rounded-xl text-sm font-medium text-navy-900 border border-slate-300 bg-white hover:bg-slate-50 transition-colors"
            >
              Register Logistics
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center px-4 sm:px-5 py-2 rounded-xl text-sm font-semibold text-white bg-electric-500 hover:bg-electric-600 transition-colors shadow-sm"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Bright Light & #0F213D Theme */}
      <section className="relative bg-gradient-to-br from-white via-slate-50/70 to-electric-50/80 text-navy-900 border-b border-slate-200/80 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electric-50 border border-electric-100 text-electric-500 text-xs font-medium mb-5">
              <Zap className="h-3.5 w-3.5 text-electric-500" />
              Enterprise EV Logistics Platform
            </div>

            <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight leading-tight text-navy-900">
              Smart EV Fleet Management &amp; Optimization
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Coordinate electric delivery fleets from one bright, clean workspace — optimize vehicle
              allocation, energy-efficient delivery routes, battery health monitoring, and charging
              schedules for both logistics administrators and delivery partners.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-sm transition-colors shadow-sm"
              >
                Company Registration
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login?role=admin"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-electric-50 border border-electric-100 text-electric-500 font-semibold text-sm transition-colors shadow-sm"
              >
                Company Login
              </Link>
              <Link
                to="/login?role=driver"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-electric-50 hover:bg-electric-100 border border-electric-100 text-electric-500 font-semibold text-sm transition-colors"
              >
                Delivery Partner Login
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 max-w-md pt-7 border-t border-slate-200">
              <div>
                <p className="text-xl sm:text-2xl font-display font-semibold text-navy-900">2 Roles</p>
                <p className="text-xs text-slate-500 mt-0.5">Admin &amp; Driver</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-display font-semibold text-electric-500">Multi-Factor</p>
                <p className="text-xs text-slate-500 mt-0.5">EV Allocation</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-display font-semibold text-skyaccent-600">Energy-First</p>
                <p className="text-xs text-slate-500 mt-0.5">Route Planning</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white p-2.5 sm:p-3 rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-200/60">
              <img
                src="/hero-ev-fleet.jpg"
                alt="Electric delivery vans on optimized green logistics routes"
                className="w-full h-auto rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-electric-600">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-semibold text-navy-900">
              Everything required to run an electric logistics fleet
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Built to balance delivery commitments with battery capacity, health diagnostics, and
              charging station availability.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white p-6 transition-all hover:shadow-md hover:border-slate-300"
              >
                <div className="h-11 w-11 rounded-xl bg-electric-50 border border-electric-100 text-electric-500 flex items-center justify-center mb-4 group-hover:bg-electric-500 group-hover:text-white group-hover:border-electric-500 transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-semibold text-navy-900 text-base">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Download Mobile Application Section */}
      <section className="py-20 bg-slate-50 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-electric-50/90 via-white to-sky-50/85 border border-slate-200 rounded-3xl p-8 sm:p-12 lg:p-14 text-navy-900 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center overflow-hidden shadow-sm">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100/80 border border-sky-200 text-skyaccent-700 text-xs font-medium mb-4">
                <Smartphone className="h-3.5 w-3.5" />
                Delivery Partner Mobile App
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-semibold leading-tight text-navy-900">
                Empower every driver with a clean mobile workflow
              </h2>
              <p className="mt-4 text-slate-600 text-sm sm:text-base max-w-xl leading-relaxed">
                Delivery partners receive instant dispatch notifications, turn-by-turn delivery
                routes, nearby charging stations, real-time battery status, and one-tap delivery
                updates — accessible on any Android or iOS device.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {/* Google Play */}
                <Link
                  to="/login?role=driver"
                  className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-electric-500 text-white hover:bg-electric-600 transition-colors shadow-sm"
                >
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3.609 1.814 13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92Zm10.89 10.893 2.302 2.302-10.937 6.333 8.635-8.635Zm3.199-3.198 2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491ZM5.864 2.658 16.8 8.99l-2.302 2.302-8.634-8.634Z" />
                  </svg>
                  <div className="text-left leading-tight">
                    <p className="text-[10px] uppercase tracking-wide text-slate-300 font-medium">Get it on</p>
                    <p className="text-sm font-semibold">Google Play</p>
                  </div>
                </Link>

                {/* Apple App Store */}
                <Link
                  to="/login?role=driver"
                  className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-navy-900 transition-colors shadow-sm"
                >
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.66-.81 1.11-1.93.99-3.05-.96.04-2.12.64-2.81 1.45-.61.71-1.15 1.86-1.01 2.96 1.07.08 2.16-.54 2.83-1.36" />
                  </svg>
                  <div className="text-left leading-tight">
                    <p className="text-[10px] uppercase tracking-wide text-slate-500 font-medium">Download on the</p>
                    <p className="text-sm font-semibold">App Store</p>
                  </div>
                </Link>
              </div>

              <div className="mt-8 flex items-center gap-4">
                <QrPlaceholder />
                <div className="text-sm text-slate-600">
                  <p className="font-semibold text-navy-900">Scan to install Driver App</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-[220px]">
                    QR placeholder for mobile app distribution. Or launch the responsive web driver
                    app directly via Login.
                  </p>
                </div>
              </div>
            </div>

            {/* Light Mobile App Mockup */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-[270px] rounded-[2.5rem] bg-white p-3 border-[6px] border-slate-200 shadow-xl">
                <div className="bg-slate-50 rounded-[1.85rem] overflow-hidden text-navy-900 border border-slate-200/70">
                  <div className="bg-gradient-to-br from-electric-50 to-sky-50 text-navy-900 px-4 pt-4 pb-5 border-b border-slate-200/70">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-3">
                      <span>9:41</span>
                      <span className="h-1 w-12 rounded-full bg-slate-300" />
                      <span>5G</span>
                    </div>
                    <p className="text-xs text-slate-500">Good afternoon,</p>
                    <p className="text-sm font-semibold text-navy-900">Rohan Deshmukh</p>
                    <div className="mt-3 flex items-center justify-between bg-white rounded-xl p-2.5 border border-slate-200/80 shadow-sm">
                      <div>
                        <p className="text-[10px] text-slate-500">MH-31-EV-1024</p>
                        <p className="text-xs font-semibold text-electric-600">On Delivery</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-navy-900">84%</p>
                        <p className="text-[10px] text-slate-500">176 km range</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-white rounded-xl p-2 border border-slate-200">
                        <p className="text-sm font-bold text-navy-900">4</p>
                        <p className="text-[10px] text-slate-500">Today</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-slate-200">
                        <p className="text-sm font-bold text-electric-600">2</p>
                        <p className="text-[10px] text-slate-500">Done</p>
                      </div>
                      <div className="bg-white rounded-xl p-2 border border-slate-200">
                        <p className="text-sm font-bold text-skyaccent-600">2</p>
                        <p className="text-[10px] text-slate-500">Pending</p>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-3 border border-slate-200">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-skyaccent-600 uppercase">Active Route</span>
                        <span className="text-[10px] font-medium text-slate-500">ETA 22 min</span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-navy-900">Sitabuldi Hub → MIHAN SEZ</p>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div className="h-1.5 bg-electric-500 w-3/5 rounded-full" />
                      </div>
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                        <span className="text-[10px] text-center py-1.5 rounded-lg bg-skyaccent-500 text-white font-medium">
                          Navigate
                        </span>
                        <span className="text-[10px] text-center py-1.5 rounded-lg bg-electric-500 text-white font-medium">
                          Complete
                        </span>
                      </div>
                    </div>

                    <div className="bg-electric-50 border border-electric-100 rounded-xl p-2.5 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-semibold text-electric-500">Nearest Fast Charger</p>
                        <p className="text-[10px] text-slate-600">Wardha Rd Hub · 120 kW</p>
                      </div>
                      <Zap className="h-4 w-4 text-electric-500" />
                    </div>
                  </div>

                  <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-around text-[9px] font-medium text-slate-500">
                    <span className="text-electric-600">Home</span>
                    <span>Map</span>
                    <span>Charge</span>
                    <span>Battery</span>
                    <span>Profile</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="text-xs text-slate-400">© {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <button onClick={() => setActiveModal('about')} className="hover:text-navy-900 transition-colors">
              About Us
            </button>
            <button onClick={() => setActiveModal('contact')} className="hover:text-navy-900 transition-colors">
              Contact
            </button>
            <button onClick={() => setActiveModal('privacy')} className="hover:text-navy-900 transition-colors">
              Privacy Policy
            </button>
            <button onClick={() => setActiveModal('terms')} className="hover:text-navy-900 transition-colors">
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </footer>

      {/* Footer Info Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-electric-50 text-electric-600 flex items-center justify-center">
                  <modal.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-semibold text-navy-900">{modal.title}</h3>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{modal.body}</p>
            {activeModal === 'contact' && (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <Phone className="h-3.5 w-3.5 text-electric-600" />
                <span>+91 712 555 0194 · support@evfleetoptimizer.com</span>
              </div>
            )}
            <button
              onClick={() => setActiveModal(null)}
              className="mt-6 w-full py-2.5 rounded-xl bg-electric-500 text-white text-sm font-medium hover:bg-electric-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
