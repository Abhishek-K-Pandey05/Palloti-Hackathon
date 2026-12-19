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

// Exact 4-row straight horizontal bars + true circular semicircular U-turns (right → left → right)
// viewBox: 900 x 660, row spacing = 160 (arc radius = 80), horizontal bars from x=140 to x=760
const VIEW_W = 900;
const VIEW_H = 660;
const R = 80;

const POINTS = [
  // Row 1 (left → right)
  { id: '01', icon: Truck, title: 'Smart Vehicle Allocation', x: 300, y: 80 },
  { id: '02', icon: Route, title: 'Intelligent Route Optimization', x: 600, y: 80 },
  // Row 2 (right → left)
  { id: '03', icon: MapPin, title: 'Real-Time Vehicle Tracking', x: 600, y: 240 },
  { id: '04', icon: BatteryCharging, title: 'Battery Health Monitoring', x: 300, y: 240 },
  // Row 3 (left → right)
  { id: '05', icon: Zap, title: 'Smart Charging Station Management', x: 300, y: 400 },
  { id: '06', icon: BarChart3, title: 'Fleet Energy Analytics', x: 600, y: 400 },
  // Row 4 (right → left)
  { id: '07', icon: PackageCheck, title: 'Delivery Management', x: 600, y: 560 },
  { id: '08', icon: BellRing, title: 'Automated Alerts and Notifications', x: 300, y: 560 },
];

const SERPENTINE_PATH = [
  `M 140 80`,
  `L 760 80`,
  `A ${R} ${R} 0 0 1 760 240`,
  `L 140 240`,
  `A ${R} ${R} 0 0 0 140 400`,
  `L 760 400`,
  `A ${R} ${R} 0 0 1 760 560`,
  `L 140 560`,
].join(' ');

const STEP_MS = 700;

export default function FeaturesZigzag() {
  const reduce = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  // Sequential active highlight moving smoothly from Point 01 → Point 08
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

        {/* DESKTOP & TABLET: Exact Horizontal Serpentine Loop with Circular U-Turns */}
        <div className="hidden sm:block relative mt-12 mx-auto max-w-[900px]">
          <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
            {/* Bold Serpentine Track + Self-Drawing Path + Moving Dot */}
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-0"
              fill="none"
              aria-hidden="true"
            >
              {/* Subtle base track */}
              <path
                d={SERPENTINE_PATH}
                stroke="#E2E8F0"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Self-drawing animated path from Point 01 to Point 08 */}
              <motion.path
                d={SERPENTINE_PATH}
                stroke="#0F213D"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 2.6, ease: 'easeInOut' }}
              />

              {/* Continuous animated energy pulse moving strictly along the track 01 → 08 */}
              {!reduce && (
                <>
                  <circle r="13" fill="#10B981" opacity="0.28">
                    <animateMotion
                      dur="6s"
                      repeatCount="indefinite"
                      path={SERPENTINE_PATH}
                    />
                  </circle>
                  <circle r="6.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5">
                    <animateMotion
                      dur="6s"
                      repeatCount="indefinite"
                      path={SERPENTINE_PATH}
                    />
                  </circle>
                </>
              )}
            </svg>

            {/* Circular Feature Nodes (no theory/paragraphs, clean label below) */}
            {POINTS.map((point, idx) => {
              const Icon = point.icon;
              const isActive = !reduce && activeIdx === idx;
              const leftPct = (point.x / VIEW_W) * 100;
              const topPct = (point.y / VIEW_H) * 100;

              return (
                <motion.div
                  key={point.id}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.65 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    delay: idx * 0.12,
                    duration: 0.4,
                    type: 'spring',
                    stiffness: 200,
                    damping: 20,
                  }}
                >
                  {/* Circular Icon Node */}
                  <div
                    className={`relative h-16 w-16 md:h-[74px] md:w-[74px] rounded-full border-[3px] flex items-center justify-center transition-all duration-300 shadow-sm cursor-default ${
                      isActive
                        ? 'bg-electric-500 border-electric-500 text-white scale-110 shadow-lg shadow-electric-500/25'
                        : 'bg-white border-electric-500 text-electric-500 group-hover:bg-electric-500 group-hover:text-white group-hover:scale-105'
                    }`}
                  >
                    <Icon className="h-6 w-6" strokeWidth={2} />
                    <span
                      className={`absolute -top-2 -right-2 h-6 w-6 rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white transition-colors duration-300 ${
                        isActive ? 'bg-emerald-500 text-white' : 'bg-electric-500 text-white'
                      }`}
                    >
                      {point.id}
                    </span>
                  </div>

                  {/* Clean short title below the circle */}
                  <span
                    className={`absolute top-full mt-2.5 w-48 text-center text-xs md:text-[13px] font-display font-semibold leading-snug bg-white/95 px-1.5 py-0.5 rounded-md transition-colors duration-300 ${
                      isActive ? 'text-electric-500' : 'text-navy-900'
                    }`}
                  >
                    {point.title}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* MOBILE (<640px): Compact Vertical Alternating Zigzag */}
        <div className="sm:hidden relative mt-10 max-w-sm mx-auto">
          <div className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[3px] bg-slate-200 rounded-full" />
          <motion.div
            className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[3px] bg-electric-500 origin-top rounded-full"
            initial={reduce ? { scaleY: 1 } : { scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
          />

          <div className="space-y-7 relative">
            {POINTS.map((point, idx) => {
              const Icon = point.icon;
              const isLeft = idx % 2 === 0;
              const isActive = !reduce && activeIdx === idx;

              return (
                <motion.div
                  key={point.id}
                  className={`flex items-center gap-3.5 ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}
                  initial={reduce ? { opacity: 1, x: 0 } : { opacity: 0, x: isLeft ? -20 : 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ delay: idx * 0.08, duration: 0.35 }}
                >
                  <div className={`flex-1 flex flex-col ${isLeft ? 'items-end text-right' : 'items-start text-left'}`}>
                    <span className="text-[10px] font-bold text-slate-400">STEP {point.id}</span>
                    <span className="text-xs font-display font-semibold text-navy-900 leading-snug mt-0.5">
                      {point.title}
                    </span>
                  </div>

                  <div
                    className={`relative z-10 h-12 w-12 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm ${
                      isActive
                        ? 'bg-electric-500 border-electric-500 text-white scale-110'
                        : 'bg-white border-electric-500 text-electric-500'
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
