import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Truck,
  Route,
  MapPin,
  BatteryCharging,
  Zap,
  BarChart3,
  PackageCheck,
  BellRing,
} from 'lucide-react';

const POINTS = [
  { id: '01', icon: Truck, title: 'Smart Vehicle Allocation', x: 120, y: 82, labelPos: 'top' },
  { id: '02', icon: Route, title: 'Intelligent Route Optimization', x: 373, y: 150, labelPos: 'bottom' },
  { id: '03', icon: MapPin, title: 'Real-Time Vehicle Tracking', x: 626, y: 82, labelPos: 'top' },
  { id: '04', icon: BatteryCharging, title: 'Battery Health Monitoring', x: 880, y: 150, labelPos: 'top' },
  { id: '05', icon: Zap, title: 'Smart Charging Station Management', x: 880, y: 310, labelPos: 'bottom' },
  { id: '06', icon: BarChart3, title: 'Fleet Energy Analytics', x: 626, y: 378, labelPos: 'bottom' },
  { id: '07', icon: PackageCheck, title: 'Delivery Management', x: 373, y: 310, labelPos: 'top' },
  { id: '08', icon: BellRing, title: 'Automated Alerts and Notifications', x: 120, y: 378, labelPos: 'bottom' },
];

// Smooth circular serpentine zigzag SVG path from Point 01 through Point 08
const ZIGZAG_PATH =
  'M 120 82 ' +
  'C 210 82, 283 150, 373 150 ' +
  'C 463 150, 536 82, 626 82 ' +
  'C 716 82, 790 150, 880 150 ' +
  'C 995 150, 995 310, 880 310 ' +
  'C 790 310, 716 378, 626 378 ' +
  'C 536 378, 463 310, 373 310 ' +
  'C 283 310, 210 378, 120 378';

const VIEW_W = 1000;
const VIEW_H = 470;
const STEP_MS = 650;

export default function FeaturesZigzag() {
  const reduce = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  // Cycle active highlight sequentially from Point 01 → Point 08
  useEffect(() => {
    if (reduce) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % POINTS.length);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [reduce]);

  return (
    <section className="py-16 sm:py-20 bg-white border-b border-slate-200/70 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-electric-500">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-display font-semibold text-navy-900">
            Everything required to run an electric logistics fleet
          </h2>
        </div>

        {/* DESKTOP: Circular Serpentine Zigzag Path (Points 01 → 08) */}
        <div className="hidden lg:block relative mt-14 mx-auto max-w-[1060px]">
          <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
            {/* Connecting Animated SVG Path */}
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="absolute inset-0 w-full h-full pointer-events-none"
              fill="none"
              aria-hidden="true"
            >
              {/* Faint dashed base path */}
              <path
                d={ZIGZAG_PATH}
                stroke="#CBD5E1"
                strokeWidth="3"
                strokeDasharray="8 8"
                strokeLinecap="round"
              />

              {/* Self-drawing animated path from Point 01 to Point 08 */}
              <motion.path
                d={ZIGZAG_PATH}
                stroke="#0F213D"
                strokeWidth="3.5"
                strokeLinecap="round"
                initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 2.2, ease: 'easeInOut' }}
              />

              {/* Continuous moving pulse travelling from first point (01) to last point (08) */}
              {!reduce && (
                <>
                  <circle r="11" fill="#0F213D" opacity="0.18">
                    <animateMotion
                      dur="5.2s"
                      repeatCount="indefinite"
                      path={ZIGZAG_PATH}
                    />
                  </circle>
                  <circle r="5.5" fill="#0F213D" stroke="#FFFFFF" strokeWidth="2">
                    <animateMotion
                      dur="5.2s"
                      repeatCount="indefinite"
                      path={ZIGZAG_PATH}
                    />
                  </circle>
                </>
              )}
            </svg>

            {/* Circular Feature Nodes (no theory/paragraphs) */}
            {POINTS.map((point, idx) => {
              const Icon = point.icon;
              const isActive = !reduce && activeIdx === idx;
              const leftPct = (point.x / VIEW_W) * 100;
              const topPct = (point.y / VIEW_H) * 100;

              return (
                <motion.div
                  key={point.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ delay: idx * 0.14, duration: 0.45, type: 'spring', stiffness: 180, damping: 18 }}
                >
                  {/* Title above node when labelPos === 'top' */}
                  {point.labelPos === 'top' && (
                    <span
                      className={`absolute bottom-full mb-3 w-44 text-center text-xs font-display font-semibold leading-snug transition-colors duration-300 ${
                        isActive ? 'text-electric-500' : 'text-navy-900'
                      }`}
                    >
                      {point.title}
                    </span>
                  )}

                  {/* Circular Icon Node */}
                  <div
                    className={`relative h-[74px] w-[74px] rounded-full border-2 flex items-center justify-center transition-all duration-300 shadow-sm cursor-default ${
                      isActive
                        ? 'bg-electric-500 border-electric-500 text-white scale-110 shadow-lg shadow-electric-500/20'
                        : 'bg-white border-electric-500/30 text-electric-500 group-hover:bg-electric-500 group-hover:border-electric-500 group-hover:text-white group-hover:scale-105'
                    }`}
                  >
                    <Icon className="h-6 w-6" strokeWidth={2} />
                    <span
                      className={`absolute -top-2 -right-2 h-6 w-6 rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white transition-colors duration-300 ${
                        isActive
                          ? 'bg-skyaccent-500 text-white'
                          : 'bg-electric-500 text-white'
                      }`}
                    >
                      {point.id}
                    </span>
                  </div>

                  {/* Title below node when labelPos === 'bottom' */}
                  {point.labelPos === 'bottom' && (
                    <span
                      className={`absolute top-full mt-3 w-44 text-center text-xs font-display font-semibold leading-snug transition-colors duration-300 ${
                        isActive ? 'text-electric-500' : 'text-navy-900'
                      }`}
                    >
                      {point.title}
                    </span>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* TABLET & MOBILE: Alternating Circular Zigzag Vertical Path */}
        <div className="lg:hidden relative mt-12 max-w-md mx-auto">
          {/* Vertical dashed + animated center line */}
          <div className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-0.5 border-l-2 border-dashed border-slate-300" />
          <motion.div
            className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[3px] bg-electric-500 origin-top rounded-full"
            initial={reduce ? { scaleY: 1 } : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
          />

          <div className="space-y-8 relative">
            {POINTS.map((point, idx) => {
              const Icon = point.icon;
              const isLeft = idx % 2 === 0;
              const isActive = !reduce && activeIdx === idx;

              return (
                <motion.div
                  key={point.id}
                  className={`flex items-center gap-4 ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}
                  initial={reduce ? { opacity: 1, x: 0 } : { opacity: 0, x: isLeft ? -24 : 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ delay: idx * 0.08, duration: 0.4 }}
                >
                  <div className={`flex-1 flex flex-col ${isLeft ? 'items-end text-right' : 'items-start text-left'}`}>
                    <span className="text-[11px] font-bold text-slate-400">STEP {point.id}</span>
                    <span className="text-sm font-display font-semibold text-navy-900 leading-snug mt-0.5">
                      {point.title}
                    </span>
                  </div>

                  <div
                    className={`relative z-10 h-14 w-14 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm ${
                      isActive
                        ? 'bg-electric-500 border-electric-500 text-white scale-110'
                        : 'bg-white border-electric-500/35 text-electric-500'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="flex-1" />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
