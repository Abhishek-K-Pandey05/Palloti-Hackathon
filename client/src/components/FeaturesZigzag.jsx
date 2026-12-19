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
  {
    id: '01',
    icon: Truck,
    title: 'Smart Vehicle Allocation',
    x: 300,
    y: 80,
    delay: frac(160),
    color: '#2563EB', // Blue
    bgSoft: '#EFF6FF',
    ring: 'rgba(37, 99, 235, 0.25)',
  },
  {
    id: '02',
    icon: Route,
    title: 'Intelligent Route Optimization',
    x: 600,
    y: 80,
    delay: frac(460),
    color: '#7C3AED', // Violet
    bgSoft: '#F5F3FF',
    ring: 'rgba(124, 58, 237, 0.25)',
  },
  // Row 2 (right → left)
  {
    id: '03',
    icon: MapPin,
    title: 'Real-Time Vehicle Tracking',
    x: 600,
    y: 240,
    delay: frac(620 + Math.PI * R + 160),
    color: '#0891B2', // Teal/Cyan
    bgSoft: '#ECFEFF',
    ring: 'rgba(8, 145, 178, 0.25)',
  },
  {
    id: '04',
    icon: BatteryCharging,
    title: 'Battery Health Monitoring',
    x: 300,
    y: 240,
    delay: frac(620 + Math.PI * R + 460),
    color: '#059669', // Emerald
    bgSoft: '#ECFDF5',
    ring: 'rgba(5, 150, 105, 0.25)',
  },
  // Row 3 (left → right)
  {
    id: '05',
    icon: Zap,
    title: 'Smart Charging Station Management',
    x: 300,
    y: 400,
    delay: frac(2 * 620 + 2 * Math.PI * R + 160),
    color: '#D97706', // Amber
    bgSoft: '#FFFBEB',
    ring: 'rgba(217, 119, 6, 0.25)',
  },
  {
    id: '06',
    icon: BarChart3,
    title: 'Fleet Energy Analytics',
    x: 600,
    y: 400,
    delay: frac(2 * 620 + 2 * Math.PI * R + 460),
    color: '#0284C7', // Sky
    bgSoft: '#F0F9FF',
    ring: 'rgba(2, 132, 199, 0.25)',
  },
  // Row 4 (right → left)
  {
    id: '07',
    icon: PackageCheck,
    title: 'Delivery Management',
    x: 600,
    y: 560,
    delay: frac(3 * 620 + 3 * Math.PI * R + 160),
    color: '#E11D48', // Rose
    bgSoft: '#FFF1F2',
    ring: 'rgba(225, 29, 72, 0.25)',
  },
  {
    id: '08',
    icon: BellRing,
    title: 'Automated Alerts and Notifications',
    x: 300,
    y: 560,
    delay: frac(3 * 620 + 3 * Math.PI * R + 460),
    color: '#9333EA', // Purple
    bgSoft: '#FAF5FF',
    ring: 'rgba(147, 51, 234, 0.25)',
  },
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
              {/* Faint slim base track */}
              <path
                d={SERPENTINE_PATH}
                stroke="#E2E8F0"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Self-drawing slim navy-blue roadmap path */}
              <motion.path
                d={SERPENTINE_PATH}
                stroke="#0F213D"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduce ? { pathLength: 1 } : { pathLength: 0 }}
                animate={inView || reduce ? { pathLength: 1 } : { pathLength: 0 }}
                transition={{ duration: DRAW_DURATION, ease: 'linear' }}
              />

              {/* Subtle emerald traveling dot along the exact path once line reveal completes */}
              {!reduce && cycleStarted && (
                <>
                  <circle r="9" fill="#10B981" opacity="0.22">
                    <animateMotion dur="7.6s" repeatCount="indefinite" path={SERPENTINE_PATH} />
                  </circle>
                  <circle r="4.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.8">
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
                    {/* Subtle colored glowing ring when active */}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -inset-2 rounded-full transition-all duration-500 pointer-events-none"
                        style={{
                          backgroundColor: point.ring,
                          boxShadow: `0 0 0 2px ${point.color}55`,
                        }}
                      />
                    )}

                    {/* Consistent circle with vibrant colorful vector icon */}
                    <div
                      className="relative h-[68px] w-[68px] md:h-[74px] md:w-[74px] rounded-full border-2 flex items-center justify-center transition-all duration-300 cursor-default shadow-sm"
                      style={{
                        backgroundColor: isActive ? point.color : point.bgSoft,
                        borderColor: point.color,
                        color: isActive ? '#FFFFFF' : point.color,
                        boxShadow: isActive ? `0 8px 20px -4px ${point.ring}` : undefined,
                      }}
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
                        <Icon className="h-6 w-6 md:h-7 md:w-7" strokeWidth={2} />
                      </motion.div>
                    </div>

                    {/* Milestone Number Badge — colored to match each icon */}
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
                      className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm text-white transition-colors duration-300"
                      style={{ backgroundColor: point.color }}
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
          <div className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[2px] bg-slate-200 rounded-full" />
          <motion.div
            className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-[2px] bg-electric-500 origin-top rounded-full"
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
                    <span className="text-[10px] font-bold" style={{ color: point.color }}>
                      {point.id}
                    </span>
                    <span className="text-xs font-display font-semibold text-navy-900 leading-snug">
                      {point.title}
                    </span>
                  </motion.div>

                  <motion.div
                    initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                    animate={inView || reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
                    transition={{ delay: d, duration: 0.35, type: 'spring', stiffness: 220, damping: 18 }}
                    className="relative z-10 h-14 w-14 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-300 shadow-sm"
                    style={{
                      backgroundColor: isActive ? point.color : point.bgSoft,
                      borderColor: point.color,
                      color: isActive ? '#FFFFFF' : point.color,
                      boxShadow: isActive ? `0 0 0 4px ${point.ring}` : undefined,
                    }}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} />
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
