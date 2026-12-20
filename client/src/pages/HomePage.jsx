import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  ArrowRight,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  X,
  Mail,
  Phone,
  Building2,
  Users,
  Leaf,
  Layers,
  Download,
  ExternalLink,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import FeaturesZigzag from '../components/FeaturesZigzag';
import DriverAppPreview from '../components/DriverAppPreview';

const APK_DOWNLOAD_URL =
  'https://github.com/Abhishek-K-Pandey05/Palloti-Hackathon/raw/main/downloads/SankalpEV-Driver.apk';

const FOOTER_MODALS = {
  about: {
    title: 'About SankalpEV',
    icon: Building2,
    body: 'SankalpEV is a unified logistics software platform designed for commercial electric vehicle fleets. It connects dispatch administrators and delivery partners through transparent vehicle allocation scoring, energy-aware routing, battery diagnostics, and charging hub coordination.',
  },
  contact: {
    title: 'Contact Us',
    icon: Mail,
    body: 'Have questions about onboarding your electric fleet or running a pilot? Reach our team at support@sankalpev.com or call +91 712 555 0194 (Mon–Sat, 09:00–19:00 IST). Office: Sitabuldi Central Tech Park, Nagpur.',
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

export default function HomePage() {
  const [activeModal, setActiveModal] = useState(null);
  const modal = activeModal ? FOOTER_MODALS[activeModal] : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header — Logo + Home, About Us, Contact Us */}
      <header id="home" className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-3 sm:px-4 py-2 rounded-xl text-sm font-medium text-electric-500 hover:bg-electric-50 transition-colors"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-3 sm:px-4 py-2 rounded-xl text-sm font-medium text-slate-700 hover:text-electric-500 hover:bg-electric-50 transition-colors"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('contact')}
              className="px-3 sm:px-4 py-2 rounded-xl text-sm font-semibold text-white bg-electric-500 hover:bg-electric-600 transition-colors shadow-sm"
            >
              Contact Us
            </button>
          </nav>
        </div>
      </header>

      {/* Unified Seamless Background across Hero + Platform Capabilities + Download */}
      <div className="relative bg-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none"
        >
          <div
            className="sticky top-0 h-screen w-full bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/world-map-bg.jpg')" }}
          />
        </div>

        {/* Hero Section — Seamless transparent over shared world map */}
        <section className="relative text-electric-500">
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-display font-bold tracking-tight leading-[1.08] text-electric-500">
              Smart EV Fleet
              <br />
              Management.
              <br />
              Efficient Logistics.
              <br />
              Sustainable Future.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
              Optimize your electric vehicle fleet with intelligent vehicle allocation, efficient
              route planning, battery monitoring, and smart charging management.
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
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-electric-50 border border-slate-200 text-electric-500 font-semibold text-sm transition-colors shadow-sm"
              >
                Company Login
              </Link>
              <Link
                to="/login?role=driver"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-electric-50 border border-slate-200 text-electric-500 font-semibold text-sm transition-colors shadow-sm"
              >
                Delivery Partner Login
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden shadow-xl shadow-slate-300/40 border border-slate-200/80 bg-white">
              <img
                src="/hero-solar-ev-fleet.jpg"
                alt="Electric delivery vans charging under a solar canopy"
                className="w-full h-[320px] sm:h-[400px] lg:h-[440px] object-cover"
              />
            </div>
          </div>
        </div>
        </section>

        {/* Features Section — Seamless over the exact same shared world map */}
        <FeaturesZigzag />

        {/* Download Mobile Application Section */}
        <section className="relative py-16 sm:py-20">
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

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                {/* Real Direct Android APK Download */}
                <a
                  href={APK_DOWNLOAD_URL}
                  download="SankalpEV-Driver.apk"
                  className="inline-flex items-center gap-3 px-6 py-3.5 rounded-xl bg-electric-500 text-white hover:bg-electric-600 transition-colors shadow-sm"
                >
                  <Download className="h-5 w-5 shrink-0" />
                  <div className="text-left leading-tight">
                    <p className="text-[10px] uppercase tracking-wide text-slate-300 font-medium">
                      Android APK · v1.5 (5.86 MB)
                    </p>
                    <p className="text-sm font-semibold">Download Driver App</p>
                  </div>
                </a>

                {/* Web Driver App Shortcut */}
                <Link
                  to="/login?role=driver"
                  className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-navy-900 transition-colors shadow-sm text-sm font-semibold"
                >
                  <ExternalLink className="h-4 w-4 text-electric-500" />
                  Open Web App
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <a
                  href={APK_DOWNLOAD_URL}
                  download="SankalpEV-Driver.apk"
                  className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm shrink-0 hover:border-electric-300 transition-colors"
                  title="Scan or click to download SankalpEV Driver APK"
                >
                  <img
                    src="/sankalpev-apk-qr.png"
                    alt="QR code to download SankalpEV Driver Android APK"
                    className="h-28 w-28 sm:h-32 sm:w-32 rounded-lg block"
                  />
                </a>
                <div className="text-sm text-slate-600">
                  <p className="font-semibold text-navy-900">Scan to download APK</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-[240px] leading-relaxed">
                    Point your Android phone camera at this QR code to download{' '}
                    <span className="font-medium text-navy-900">SankalpEV-Driver.apk</span>{' '}
                    directly.
                  </p>
                  <a
                    href="/sankalpev-apk-qr.png"
                    download="SankalpEV-Driver-QR.png"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-electric-500 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save QR Code
                  </a>
                </div>
              </div>
            </div>

            {/* Interactive Actual SankalpEV Driver App UI */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <DriverAppPreview />
              <p className="mt-3 text-[11px] font-medium text-slate-500">
                Interactive preview — tap tabs inside the phone to explore the Driver App
              </p>
            </div>
          </div>
        </div>
        </section>

        {/* About Us Section — Seamless at the bottom of the front page */}
        <section id="about" className="relative py-16 sm:py-20 scroll-mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white/90 backdrop-blur-sm border border-slate-200/90 rounded-3xl p-8 sm:p-12 shadow-sm">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-electric-500">
                  About Us
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-display font-semibold text-navy-900 leading-tight">
                  Driving India&apos;s Transition to Smarter Electric Logistics
                </h2>
                <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                  <strong className="text-navy-900">SankalpEV</strong> is a unified EV fleet
                  optimization and management platform built for modern logistics operators and
                  their delivery partners. We bring vehicle allocation, route efficiency, battery
                  health tracking, and charging station coordination together in one clean,
                  easy-to-use workspace.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5">
                  <div className="h-10 w-10 rounded-xl bg-electric-50 border border-electric-100 text-electric-500 flex items-center justify-center mb-3">
                    <Users className="h-5 w-5" />
                  </div>
                  <h3 className="font-display font-semibold text-navy-900 text-sm">
                    Unified Fleet Command
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    Connects logistics administrators and on-road delivery partners with real-time
                    dispatch status and clear role-based workflows.
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-3">
                    <Leaf className="h-5 w-5" />
                  </div>
                  <h3 className="font-display font-semibold text-navy-900 text-sm">
                    Energy-First Optimization
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    Matches the right EV to every order using battery charge, health, range margin,
                    and energy-efficient route corridors.
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/80 p-5">
                  <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-skyaccent-600 flex items-center justify-center mb-3">
                    <Layers className="h-5 w-5" />
                  </div>
                  <h3 className="font-display font-semibold text-navy-900 text-sm">
                    Built for Commercial EVs
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                    Supports 2-wheeler, 3-wheeler, and 4-wheeler Indian commercial electric fleets
                    with manufacturer-specific technical catalogs.
                  </p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-slate-600">
                  Office: Sitabuldi Central Tech Park, Nagpur ·{' '}
                  <button
                    type="button"
                    onClick={() => setActiveModal('contact')}
                    className="font-semibold text-electric-500 hover:underline"
                  >
                    support@sankalpev.com
                  </button>
                </p>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold transition-colors shadow-sm shrink-0"
                >
                  Register Your Fleet
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="text-xs text-slate-400">© {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <button
              onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-navy-900 transition-colors"
            >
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
                <span>+91 712 555 0194 · support@sankalpev.com</span>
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
