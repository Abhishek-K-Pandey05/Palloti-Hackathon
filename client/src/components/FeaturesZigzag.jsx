import React, { useEffect, useState, useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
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
// viewBox: 900 x 680, horizontal bars from x=140 to x=760, arc radius R=80, row spacing = 160
const VIEW_W = 900;
const VIEW_H = 680;
const R = 80;
const DRAW_DURATION = 3.2; // seconds for full progressive line reveal

// Total arc length: 4*620 + 3*(PI*80) = 2480 + 753.98 = 3233.98
const TOTAL_LEN = 4 * 620 + 3 * Math.PI * R;
const frac = (dist) => (dist / TOTAL_LEN) * DRAW_DURATION;

const POINTS = [
  // Row 1 (left → right)
  { id: '01', icon: Truck, title: 'Smart Vehicle Allocation', x: 300, y: 80, delay: frac(160) },
  { id: '02', icon: Route, title: 'Intelligent Route Optimization', x: 600, y: 80, delay: frac(460) },
  // Row 2 (right → left)
  { id: '03', icon: MapPin, title: 'Real-Time Vehicle Tracking', x: 600, y: 240, delay: frac(620 + Math.PI * R + 160) },
  { id: '04', icon: BatteryCharging, title: 'Battery Health Monitoring', x: 300, y: 240, delay: frac(620 + Math.PI * R + 460) },
  // Row 3 (left → right)
  { id: '05', icon: Zap, title: 'Smart Charging Station Management', x: 300, y: 400, delay: frac(2 * 620 + 2 * Math.PI * R + 160) },
  { id: '06', icon: BarChart3, title: 'Fleet Energy Analytics', x: 600, y: 400, delay: frac(2 * 620 + 2 * Math.PI * R + 460) },
  // Row 4 (right → left)
  { id: '07', icon: PackageCheck, title: 'Delivery Management', x: 600, y: 560, delay: frac(3 * 620 + 3 * Math.PI * R + 160) },
  { id: '08', icon: BellRing, title: 'Automated Alerts and Notifications', x: 300, y: 560, delay: frac(3 * 620 + 3 * Math.PI * R + 460) },
];

const SERPENTINE_PATH = [
  'M 140 80',
  'L 760 80',
  `A ${R} ${R} 0 0 1 760 240`,
  'L 140 240',
  `A ${R} ${R} 0 0 0 140 400`,
  'L 760 400',
  `A ${R} ${R} 0 0 1 760 560`,
  'L 140 560',
].join(' ');

export default function FeaturesZigzag() {
  const reduce = useReducedMotion();
  const containerRef = useRef(null);
  const inView = useInView(containerRef, { once: true, amount: 0.15 });
  const [activeIdx, setActiveIdx] = useState(0);
  const [cycleStarted, setCycleStarted] = useState(false);

  // Start gentle sequential spotlight cycle after the initial line-draw reveal finishes
  useEffect(() => {
    if (reduce) return;
    if (!inView) return;
    const startTimer = setTimeout(() => {
      setCycleStarted(true);
    }, (DRAW_DURATION + 0.6) * 1000);
    return () => clearTimeout(startTimer);
  }, [inView, reduce]);

  useEffect(() => {
    if (reduce || !cycleStarted) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % POINTS.length);
    }, 950);
    return () => clearInterval(timer);
  }, [cycleStarted, reduce]);

  return (
    <section
      ref={containerRef}
      className="py-16 sm:py-20 pb-24 bg-white border-b border-slate-200/70 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-electric-500">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-display font-semibold text-navy-900">
            Everything required to run an electric logistics fleet
          </h2>
        </div>

        {/* DESKTOP & TABLET: Serpentine Roadmap with Circles Mathematically Centered on the Line */}
        <div className="hidden sm:block relative mt-14 mx-auto max-w-[900px]">
          <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
            {/* Progressive Navy-Blue Roadmap Line (sits centered behind every circle) */}
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-0"
              fill="none"
              aria-hidden="true"
            >
              {/* Faint base track */}
              <path
                d={SERPENTINE_PATH}
                stroke="#E2E8F0"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Self-drawing navy-blue roadmap path (linear timing matches milestone delays) */}
              <motion.path
                d={SERPENTINE_PATH}
                stroke="#0F213D"
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                animate={inView || reduce ? { pathLength: 1 } : { pathLength: 0 }}
                transition={{ duration: DRAW_DURATION, ease: 'linear' }}
              />

              {/* Subtle emerald traveling dot along the exact path once line reveal completes */}
              {!reduce && cycleStarted && (
                <>
                  <circle r="11" fill="#10B981" opacity="0.24">
                    <animateMotion dur="7.6s" repeatCount="indefinite" path={SERPENTINE_PATH} />
                  </circle>
                  <circle r="5.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2">
                    <animateMotion dur="7.6s" repeatCount="indefinite" path={SERPENTINE_PATH} />
                  </circle>
                </>
              )}
            </svg>

            {/* Circular Milestone Nodes — Static outer wrapper locks exact center onto the SVG line! */}
            {POINTS.map((point, idx) => {
              const Icon = point.icon;
              const isActive = !reduce && cycleStarted && activeIdx === idx;
              const leftPct = (point.x / VIEW_W) * 100;
              const topPct = (point.y / VIEW_H) * 100;
              const d = reduce ? 0 : point.delay;

              return (
                <div
                  key={point.id}
                  className="absolute z-10 pointer-events-auto"
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {/* Animated Circle (centered strictly inside the static wrapper) */}
                  <motion.div
                    initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                    animate={inView || reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                    transition={{
                      delay: d,
                      duration: 0.42,
                      type: 'spring',
                      stiffness: 240,
                      damping: 20,
                    }}
                    className="relative group"
                  >
                    {/* Subtle emerald glowing ring when active */}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 rounded-full bg-emerald-500/15 ring-2 ring-emerald-500/45 transition-all duration-500 pointer-events-none"
                      />
                    )}

                    {/* Consistent 72px circle with perfectly centered vector icon */}
                    <div
                      className={`relative h-[68px] w-[68px] md:h-[74px] md:w-[74px] rounded-full border-[3px] flex items-center justify-center transition-all duration-300 cursor-default ${
                        isActive
                          ? 'bg-electric-500 border-electric-500 text-white shadow-lg shadow-emerald-500/20'
                          : 'bg-white border-electric-500 text-electric-500 shadow-sm group-hover:bg-electric-500 group-hover:text-white'
                      }`}
                    >
                      {/* Icon fades in right after circle appears */}
                      <motion.div
                        initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
                        animate={
                          inView || reduce
                            ? { opacity: 1, scale: 1 }
                            : { opacity: 0, scale: 0.8 }
                        }
                        transition={{ delay: d + 0.16, duration: 0.3 }}
                        className="flex items-center justify-center"
                      >
                        <Icon className="h-6 w-6 md:h-7 md:w-7" strokeWidth={1.9} />
                      </motion.div>
                    </div>

                    {/* Milestone Number Badge — pops in subtly */}
                    <motion.span
                      initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                      animate={
                        inView || reduce
                          ? { opacity: 1, scale: 1 }
                          : { opacity: 0, scale: 0 }
                      }
                      transition={{
                        delay: d + 0.24,
                        duration: 0.28,
                        type: 'spring',
                        stiffness: 320,
                        damping: 18,
                      }}
                      className={`absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm transition-colors duration-300 ${
                        isActive ? 'bg-emerald-500 text-white' : 'bg-electric-500 text-white'
                      }`}
                    >
                      {point.id}
                    </motion.span>
                  </motion.div>

                  {/* Milestone Title — static wrapper keeps label dead-centered under circle */}
                  <div
                    className="absolute left-1/2 top-full mt-3 w-44 md:w-52 text-center pointer-events-none"
                    style={{ transform: 'translateX(-50%)' }}
                  >
                    <motion.span
                      initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                      animate={
                        inView || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }
                      }
                      transition={{ delay: d + 0.3, duration: 0.35 }}
                      className={`block text-xs md:text-[13px] font-display font-semibold leading-snug transition-colors duration-300 ${
                        isActive ? 'text-electric-500' : 'text-navy-900'
                      }`}
                    >
                      {point.title}
                    </motion.span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* MOBILE (<640px): Clean Vertical Centered Roadmap */}
        <div className="sm:hidden relative mt-10 max-w-sm mx-auto">
          <div className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[3px] bg-slate-200 rounded-full" />
          <motion.div
            className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[3px] bg-electric-500 origin-top rounded-full"
            initial={reduce ? { scaleY: 1 } : { scaleY: 0 }}
            animate={inView || reduce ? { scaleY: 1 } : { scaleY: 0 }}
            transition={{ duration: 1.8, ease: 'linear' }}
          />

          <div className="space-y-8 relative">
            {POINTS.map((point, idx) => {
              const Icon = point.icon;
              const isLeft = idx % 2 === 0;
              const isActive = !reduce && cycleStarted && activeIdx === idx;
              const d = reduce ? 0 : idx * 0.2;

              return (
                <div
                  key={point.id}
                  className={`flex items-center gap-3.5 ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}
                >
                  <motion.div
                    initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={inView || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                    transition={{ delay: d + 0.18, duration: 0.3 }}
                    className={`flex-1 flex flex-col ${isLeft ? 'items-end text-right' : 'items-start text-left'}`}
                  >
                    <span className="text-[10px] font-bold text-emerald-600">{point.id}</span>
                    <span className="text-xs font-display font-semibold text-navy-900 leading-snug">
                      {point.title}
                    </span>
                  </motion.div>

                  <motion.div
                    initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                    animate={inView || reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                    transition={{ delay: d, duration: 0.35, type: 'spring', stiffness: 220, damping: 18 }}
                    className={`relative z-10 h-14 w-14 rounded-full border-[2.5px] flex items-center justify-center shrink-0 transition-all duration-300 ${
                      isActive
                        ? 'bg-electric-500 border-electric-500 text-white shadow-md ring-4 ring-emerald-500/20'
                        : 'bg-white border-electric-500 text-electric-500 shadow-sm'
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </motion.div>

                  <div className="flex-1" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
