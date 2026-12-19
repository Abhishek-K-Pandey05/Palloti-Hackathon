import { motion } from 'framer-motion';

/**
 * VoltSync delivery mini truck – pure SVG, transparent background.
 * Faces right. Ground line sits at y = 99 (viewBox height 102).
 * `wheelRotate` is an optional Framer Motion value (degrees) that spins both wheels.
 */
const TEAL = '#0FA3A3';
const LIME = '#A3E635';
const INK = '#1C2429';
const EDGE = '#CCD6DB';
const BLUE = '#1E5FA8';

function Wheel({ cx, wheelRotate }) {
  return (
    <g>
      <circle cx={cx} cy={86} r={13} fill={INK} />
      <motion.g
        style={
          wheelRotate
            ? { rotate: wheelRotate, transformBox: 'fill-box', transformOrigin: 'center' }
            : undefined
        }
      >
        {/* rim group: transform-box is fill-box, so it rotates around its own centre */}
        <circle cx={cx} cy={86} r={7.2} fill="#DDE5E9" />
        {[0, 72, 144, 216, 288].map((a) => (
          <line
            key={a}
            x1={cx}
            y1={86}
            x2={cx + 6 * Math.cos((a * Math.PI) / 180)}
            y2={86 + 6 * Math.sin((a * Math.PI) / 180)}
            stroke="#8FA1AA"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        ))}
        <circle cx={cx} cy={86} r={2.4} fill="#5C6E77" />
      </motion.g>
    </g>
  );
}

export default function TruckSVG({ wheelRotate, simplified = false }) {
  return (
    <svg viewBox="0 0 200 102" width="100%" height="100%" aria-hidden="true" focusable="false" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <clipPath id="vs-box-clip">
          <rect x="6" y="10" width="122" height="72" rx="6" />
        </clipPath>
      </defs>

      {/* ground shadow */}
      <ellipse cx="100" cy="99.5" rx="84" ry="2.2" fill="#0B2A33" opacity="0.14" />

      {/* chassis */}
      <rect x="4" y="80" width="190" height="7" rx="3" fill={INK} />

      {/* cargo box */}
      <rect x="6" y="10" width="122" height="72" rx="6" fill="#FFFFFF" stroke={EDGE} strokeWidth="1" />
      <g clipPath="url(#vs-box-clip)">
        <rect x="6" y="50" width="122" height="8" fill={TEAL} />
        <rect x="6" y="60" width="122" height="5" fill={LIME} />
        <rect x="6" y="10" width="122" height="5" fill="#F1F5F7" />
      </g>

      {/* cab */}
      <path
        d="M128 22 L162 22 Q170 22 175 30 L190 54 Q194 60 194 66 L194 82 L128 82 Z"
        fill="#FFFFFF"
        stroke={EDGE}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* side window */}
      <path d="M134 26 L160 26 Q165 26 168 31 L180 52 L134 52 Z" fill="#7CC4F2" stroke="#4A9FD6" strokeWidth="1" />
      <path d="M150 27 L158 27 L166 40 L152 52 Z" fill="#FFFFFF" opacity="0.18" />

      {/* driver – stays perfectly still, parented to the cab */}
      <g>
        <path d="M138 52 Q138 42 148 42 Q158 42 158 52 Z" fill={BLUE} />
        <circle cx="148" cy="36" r="6.4" fill="#F2C9A0" />
        <path d="M141 34 Q141 27 148 27 Q155 27 155 34 Z" fill={BLUE} />
        <path d="M150 33 L160 33 L160 35.2 L150 35.2 Z" fill="#17497F" />
        {!simplified && (
          <>
            <circle cx="150.5" cy="37" r="0.9" fill={INK} />
            <path d="M149.5 40 Q152 41.4 154 40" stroke="#B8774F" strokeWidth="0.9" fill="none" strokeLinecap="round" />
          </>
        )}
      </g>

      {/* door */}
      <rect x="134" y="56" width="40" height="24" rx="3" fill="none" stroke={EDGE} strokeWidth="1" />
      <rect x="166" y="62" width="5" height="2" rx="1" fill="#9FB0B8" />
      <circle cx="150" cy="68" r="7" fill={TEAL} />
      <polygon points="151,62 146.5,69 150,69 149,75 154.5,67 151,67" fill={LIME} />

      {/* lights + bumpers */}
      <rect x="189" y="67" width="5" height="6" rx="2" fill="#FFE9A8" />
      <rect x="186" y="77" width="10" height="5" rx="2" fill={INK} />
      <rect x="2" y="77" width="9" height="5" rx="2" fill={INK} />
      <rect x="2" y="77" width="9" height="2" rx="1" fill="#E5484D" opacity="0.9" />

      <Wheel cx={44} wheelRotate={wheelRotate} />
      <Wheel cx={156} wheelRotate={wheelRotate} />
    </svg>
  );
}
