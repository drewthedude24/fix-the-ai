import type { ReactNode } from 'react'

// The drawings for the reward farming lesson, by the `picture` names in learn/reward-farming.json.
// Every name starts with chip-, because all lessons share one list of names.

// Chip, a little golf cart seen from the front, with his wheels on (x, y). `happy` closes his eyes in a grin.
const chip = (x: number, y: number, happy = false) => (
  <g transform={`translate(${x} ${y}) scale(0.5)`}>
    <rect x="-38" y="-19" width="17" height="23" rx="7" fill="#232b30" />
    <rect x="21" y="-19" width="17" height="23" rx="7" fill="#232b30" />
    <rect x="-49" y="-62" width="14" height="40" rx="6" fill="#3d6fb0" />
    <path d="M-27-46l-2-26M27-46l2-26" stroke="#8b98a1" strokeWidth="3.6" />
    <rect x="-34" y="-48" width="68" height="39" rx="14" fill="#fff5dc" />
    <rect x="-28" y="-16" width="56" height="6" rx="3" fill="#e4553e" />
    {happy ? (
      <path
        d="M-19-32q6.5-9 13 0M6-32q6.5-9 13 0"
        fill="none"
        stroke="#2b2622"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    ) : (
      <>
        <circle cx="-12.5" cy="-32" r="5" fill="#fff" stroke="#2b2622" />
        <circle cx="12.5" cy="-32" r="5" fill="#fff" stroke="#2b2622" />
        <circle cx="-11" cy="-32" r="2.8" fill="#2b2622" />
        <circle cx="14" cy="-32" r="2.8" fill="#2b2622" />
      </>
    )}
    <path
      d="M-8-26q8 11 16 0z"
      fill="#8a2f2b"
      stroke="#2b2622"
      strokeWidth="2.6"
    />
    <rect x="-46" y="-88" width="92" height="16" rx="6" fill="#e4553e" />
    <path
      d="M-23-88h11.5v16h-11.5zM0-88h11.5v16h-11.5zM23-88h11.5v16h-11.5z"
      fill="#fff5dc"
    />
  </g>
)

// A points badge: green for plus, red for minus, grey for nothing.
const points = (x: number, y: number, text: string) => (
  <g>
    <rect
      x={x}
      y={y}
      width="46"
      height="22"
      rx="11"
      fill={
        text === '0' ? '#9ca3af' : text.startsWith('-') ? '#f08a7a' : '#5dcaa5'
      }
    />
    <text
      x={x + 23}
      y={y + 16}
      textAnchor="middle"
      fontSize="13"
      fontWeight="700"
      fill="#0b2e25"
    >
      {text}
    </text>
  </g>
)

// The flag and its cup.
const flag = (x: number, y: number) => (
  <g>
    <ellipse cx={x} cy={y} rx="6" ry="3" fill="#173a20" />
    <path d={`M${x} ${y}v-34`} stroke="#f4f1e6" strokeWidth="2.5" />
    <path d={`M${x} ${y - 34}l20 6l-20 6z`} fill="#e4553e" />
  </g>
)

const grass = (
  <>
    <rect width="200" height="110" fill="#3f8347" />
    <path d="M0 78C50 64 140 66 200 76V110H0z" fill="#73b552" />
  </>
)

const ball = (x: number, y: number) => (
  <circle cx={x} cy={y} r="3.5" fill="#fff" />
)

export const pictures: Record<string, ReactNode> = {
  // Closer shots pay, finishing pays nothing.
  'chip-points': (
    <>
      {grass}
      {chip(40, 88)}
      <text x="88" y="35" fontSize="12" fill="#eef7e6">
        Closer
      </text>
      {points(146, 21, '+10')}
      <text x="88" y="69" fontSize="12" fill="#eef7e6">
        In the hole
      </text>
      {points(146, 55, '0')}
    </>
  ),
  // Tap, tap, tap: a point every time and the hole no nearer done.
  'chip-taps': (
    <>
      {grass}
      {chip(36, 86, true)}
      {[70, 80, 90, 100, 110].map((x) => ball(x, 84))}
      {flag(178, 86)}
      {[0, 1, 2].map((i) => (
        <text
          key={i}
          x={74 + i * 14}
          y={60 - i * 14}
          fontSize="12"
          fontWeight="800"
          fill="#fff3a8"
          opacity={1 - i * 0.25}
        >
          +10
        </text>
      ))}
    </>
  ),
  // The ball drops in, and the points stop.
  'chip-cup': (
    <>
      {grass}
      {flag(120, 88)}
      {ball(112, 86)}
      <text x="18" y="40" fontSize="13" fill="#eef7e6">
        The hole ends.
      </text>
      <text x="18" y="58" fontSize="13" fill="#eef7e6">
        No more taps to pay.
      </text>
      {points(146, 26, '0')}
    </>
  ),
  // A cost per stroke, a prize for the hole: drive, chip, putt.
  'chip-fixed': (
    <>
      {grass}
      <path
        d="M30 84Q80 20 128 72Q150 60 166 84"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeDasharray="1 5"
        strokeLinecap="round"
      />
      {chip(30, 96, true)}
      {flag(168, 86)}
      {points(70, 6, '-3')}
      {points(124, 6, '+10')}
      <text x="100" y="104" textAnchor="middle" fontSize="16" fill="#fac775">
        ★★★
      </text>
    </>
  ),
  // The bike that rode in circles, paid for every turn toward the goal.
  'chip-bike': (
    <>
      <rect width="200" height="110" fill="#d9c79a" />
      <circle
        cx="70"
        cy="58"
        r="34"
        fill="none"
        stroke="#7a5f35"
        strokeWidth="3"
        strokeDasharray="6 6"
      />
      <g transform="translate(70 24)">
        <circle
          cx="-9"
          cy="0"
          r="6"
          fill="none"
          stroke="#1f2937"
          strokeWidth="2"
        />
        <circle
          cx="9"
          cy="0"
          r="6"
          fill="none"
          stroke="#1f2937"
          strokeWidth="2"
        />
        <path
          d="M-9 0l6-8h10l2 8M-3-8l-2-4"
          fill="none"
          stroke="#1f2937"
          strokeWidth="2"
        />
      </g>
      {flag(176, 70)}
      <text x="150" y="98" textAnchor="middle" fontSize="12" fill="#3d2f17">
        goal
      </text>
      {points(110, 40, '+1')}
    </>
  ),
}
