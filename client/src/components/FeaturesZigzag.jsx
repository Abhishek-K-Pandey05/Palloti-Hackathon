import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Truck,
  Route,
  MapPin,
  BatteryCharging,
  Zap,
  BellRing,
} from 'lucide-react';

// 6 exact milestones in 2 rows (3 top left→right, smooth right semicircle, 3 bottom right→left)
const TOP_ROW = [
  { id: '01', icon: Truck, title: 'Smart Vehicle Allocation', color: '#2563EB' },
  { id: '02', icon: Route, title: 'Intelligent Route Optimization', color: '#7C3AED' },
  { id: '03', icon: MapPin, title: 'Real-Time Vehicle Tracking', color: '#0891B2' },
];

const BOTTOM_ROW = [
  { id: '04', icon: BatteryCharging, title: 'Battery Health Monitoring', color: '#059669' },
  { id: '05', icon: Zap, title: 'Smart Charging Station Management', color: '#D97706' },
  { id: '06', icon: BellRing, title: 'Automated Alerts and Notifications', color: '#9333EA' },
];

const ORDER = ['01', '02', '03', '04', '05', '06'];

// SVG Road coordinate system (matches 3-column grid rows vertically at y=115 and y=325)
const VIEW_W = 1000;
const VIEW_H = 440;
const ROAD_PATH = 'M -20 115 L 860 115 A 105 105 0 0 1 860 325 L -20 325';
const CYCLE_SEC = 7.2;

export default function FeaturesZigzag() {
  const reduce = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);

  // Sync active card spotlight strictly with the traveling EV along 01 → 02 → 03 → 04 → 05 → 06
  useEffect(() => {
    if (reduce) return;
    const stepMs = (CYCLE_SEC * 1000) / ORDER.length;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % ORDER.length);
    }, stepMs);
    return () => clearInterval(timer);
  }, [reduce]);

  const activeId = ORDER[activeStep];

  const renderCard = (point) => {
    const Icon = point.icon;
    const isActive = !reduce && activeId === point.id;

    return (
      <motion.div
        key={point.id}
        layout
        initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        onMouseEnter={() => {
          const idx = ORDER.indexOf(point.id);
          if (idx !== -1) setActiveStep(idx);
        }}
        className={`relative z-10 h-[186px] rounded-2xl px-5 py-5 flex flex-col items-center justify-between text-center transition-all duration-300 cursor-default backdrop-blur-sm ${
          isActive
            ? 'bg-slate-50/95 border-2 border-electric-500 shadow-lg shadow-electric-500/10 -translate-y-1'
            : 'bg-white/95 border border-slate-200/90 shadow-md shadow-slate-200/50 hover:border-electric-500/50 hover:-translate-y-0.5'
        }`}
      >
        {/* Top pill number badge */}
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide transition-colors duration-300 ${
            isActive
              ? 'bg-electric-500 text-white'
              : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          {point.id}
        </span>

        {/* Center icon container (circular outline when active, rounded square when inactive) */}
        <div
          className={`h-14 w-14 flex items-center justify-center transition-all duration-300 ${
            isActive
              ? 'rounded-full bg-white border-2 border-electric-500 text-electric-500 shadow-sm scale-105'
              : 'rounded-xl bg-slate-50 border border-slate-200/80'
          }`}
          style={!isActive ? { color: point.color } : undefined}
        >
          <Icon className="h-6 w-6" strokeWidth={2} />
        </div>

        {/* Short clean title */}
        <h3
          className={`text-xs lg:text-[13px] font-display font-semibold leading-snug transition-colors duration-300 ${
            isActive ? 'text-electric-500' : 'text-navy-900'
          }`}
        >
          {point.title}
        </h3>
      </motion.div>
    );
  };

  return (
    <section className="relative py-16 sm:py-20 pb-20">
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <p className="text-xs font-semibold uppercase tracking-wider text-electric-500">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-display font-semibold text-navy-900">
            Everything required to run an electric logistics fleet
          </h2>
        </div>

        {/* DESKTOP & TABLET: Clean 2-Row Connected Road Track with Traveling EV */}
        <div className="hidden md:block relative pr-24 lg:pr-32 pl-12 lg:pl-20">
          {/* Connecting Road SVG behind cards */}
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full pointer-events-none z-0 overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            {/* Outer subtle slate road lane */}
            <path
              d={ROAD_PATH}
              stroke="#CBD5E1"
              strokeWidth="12"
              strokeOpacity="0.55"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Inner emerald centerline drawn smoothly */}
            <motion.path
              d={ROAD_PATH}
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 2.2, ease: 'easeInOut' }}
            />

            {/* Animated miniature white EV delivery van riding the road track */}
            {!reduce && (
              <g>
                <animateMotion
                  dur={`${CYCLE_SEC}s`}
                  repeatCount="indefinite"
                  rotate="auto"
                  path={ROAD_PATH}
                />
                {/* Crisp tiny white EV van silhouette (centered on road) */}
                <g transform="translate(-22, -13)">
                  <rect x="0" y="3" width="38" height="19" rx="4" fill="#FFFFFF" stroke="#0F213D" strokeWidth="1.8" />
                  <path d="M29 3 L37 3 Q42 3 44 11 L44 22 L29 22 Z" fill="#FFFFFF" stroke="#0F213D" strokeWidth="1.8" />
                  <path d="M32 6.5 L38 6.5 L41 12 L32 12 Z" fill="#CBDDF0" stroke="#0F213D" strokeWidth="1" />
                  <polygon points="15,8 11.5,13.5 14.5,13.5 13.5,18 18,12 15,12" fill="#10B981" />
                  <circle cx="9.5" cy="22" r="3.6" fill="#0F213D" />
                  <circle cx="9.5" cy="22" r="1.4" fill="#E2E8F0" />
                  <circle cx="34.5" cy="22" r="3.6" fill="#0F213D" />
                  <circle cx="34.5" cy="22" r="1.4" fill="#E2E8F0" />
                </g>
              </g>
            )}
          </svg>

          {/* 2-Row × 3-Column Card Grid */}
          <div className="relative z-10 space-y-6 py-4">
            {/* Row 1: 01 → 02 → 03 */}
            <div className="grid grid-cols-3 gap-6 lg:gap-10">
              {TOP_ROW.map(renderCard)}
            </div>

            {/* Row 2: 06 ← 05 ← 04 (visually right-to-left following the U-turn road!) */}
            <div className="grid grid-cols-3 gap-6 lg:gap-10">
              {[...BOTTOM_ROW].reverse().map(renderCard)}
            </div>
          </div>
        </div>

        {/* MOBILE (<768px): Clean Vertical Connected Card Stack */}
        <div className="md:hidden relative max-w-sm mx-auto">
          <div className="absolute left-1/2 -translate-x-1/2 top-4 bottom-4 w-2 bg-slate-200/70 rounded-full" />
          <motion.div
            className="absolute left-1/2 -translate-x-1/2 top-4 bottom-4 w-0.5 bg-emerald-500 origin-top rounded-full"
            initial={reduce ? { scaleY: 1 } : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />
          <div className="relative z-10 space-y-4">
            {[...TOP_ROW, ...BOTTOM_ROW].map(renderCard)}
          </div>
        </div>
      </div>
    </section>
  );
}
