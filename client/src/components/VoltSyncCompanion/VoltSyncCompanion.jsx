import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import TruckSVG from './TruckSVG';
import { useMediaTier } from './useMediaTier';
import './companion.css';

/* Per-device behaviour. width = truck width in px, range = share of the lane the truck travels. */
const TIERS = {
  desktop: { width: 96, range: 1.0, cursor: true, bob: 1.2, simplified: false, laneH: 64 },
  tablet: { width: 72, range: 0.8, cursor: true, bob: 0.9, simplified: false, laneH: 54 },
  mobile: { width: 46, range: 0.9, cursor: false, bob: 0.5, simplified: true, laneH: 44 },
};

const WHEEL_R = 13; // wheel radius in SVG units (see TruckSVG)

export default function VoltSyncCompanion({ zIndex = 40, bottomOffset = 0 }) {
  const tier = useMediaTier();
  const cfg = TIERS[tier];
  const reduce = useReducedMotion();

  /* ---- lane width (the only thing we measure) ---- */
  const laneRef = useRef(null);
  const [laneW, setLaneW] = useState(0);
  useEffect(() => {
    const el = laneRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setLaneW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const truckW = cfg.width;
  const scale = truckW / 200;
  const travel = Math.max(0, (laneW - truckW) * cfg.range);
  const startX = Math.max(0, (laneW - truckW - travel) / 2);

  /* ---- scroll → position (eased, no jumps) ---- */
  const { scrollYProgress } = useScroll();
  const eased = useSpring(scrollYProgress, { stiffness: 55, damping: 22, mass: 0.9, restDelta: 0.0004 });
  const p = reduce ? scrollYProgress : eased;

  const x = useTransform(p, (v) => startX + v * travel);
  const routeScale = useTransform(x, (v) => (laneW ? Math.min(1, (v + truckW * 0.35) / laneW) : 0));

  /* ---- speed (0..1) drives bob; it decays to 0 when scrolling stops ---- */
  const velocity = useVelocity(p);
  const speedRaw = useTransform(velocity, (v) => Math.min(Math.abs(v) / 1.5, 1));
  const speed = useSpring(speedRaw, { stiffness: 120, damping: 30 });

  /* ---- wheels roll exactly as far as the truck travels ---- */
  const wheelDeg = useTransform(p, (v) => ((v * travel) / (WHEEL_R * scale)) * (180 / Math.PI));

  /* ---- suspension bob ---- */
  const bob = useTransform([p, speed], ([pv, sp]) => Math.sin(pv * 900) * sp * cfg.bob);

  /* ---- cursor: small, eased, secondary ---- */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 45, damping: 18 });
  const smy = useSpring(my, { stiffness: 45, damping: 18 });
  const tilt = useTransform(smx, [-1, 1], [-2.5, 2.5]);
  const lean = useTransform(smy, [-1, 1], [-1.8, 1.8]);
  const y = useTransform([bob, lean], ([b, l]) => b + l);

  useEffect(() => {
    if (!cfg.cursor || reduce) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e) => {
      mx.set((e.clientX / window.innerWidth) * 2 - 1);
      my.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [cfg.cursor, reduce, mx, my]);

  return (
    <div
      className="vs-companion"
      aria-hidden="true"
      style={{
        '--vs-h': `${cfg.laneH}px`,
        '--vs-z': zIndex,
        '--vs-bottom': `${bottomOffset}px`,
      }}
    >
      <div className="vs-lane" ref={laneRef}>
        <div className="vs-track" />
        <motion.div className="vs-route" style={{ scaleX: routeScale }} />
        <motion.div
          className="vs-truck"
          style={{
            width: truckW,
            height: truckW * 0.51,
            x,
            y: reduce ? 0 : y,
            rotate: reduce ? 0 : tilt,
          }}
        >
          <TruckSVG wheelRotate={reduce ? undefined : wheelDeg} simplified={cfg.simplified} />
        </motion.div>
      </div>
    </div>
  );
}
