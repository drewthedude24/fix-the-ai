import type { ReactNode } from 'react'

// The drawings for the playing it safe lesson, by the `picture` names in learn/playing-it-safe.json.
// Every name starts with hoops-, because all lessons share one list of names.

// The gym: wall, its stripe, the floor, and the hoop on the right.
const gym = (
  <>
    <rect width="200" height="110" fill="#2b5c67" />
    <rect y="58" width="200" height="22" fill="#1f444e" />
    <rect y="57" width="200" height="2" fill="#f1dca0" opacity=".7" />
    <rect y="80" width="200" height="30" fill="#d9a85f" />
    <rect y="80" width="200" height="2" fill="#5c3a17" opacity=".3" />
    <path d="M188 106V40h-8" fill="none" stroke="#c9d1d4" strokeWidth="4" />
    <rect x="174" y="18" width="5" height="32" rx="1" fill="#f4f6f6" />
    <path
      d="M154 42l3 11h12l3-11"
      fill="none"
      stroke="#fff"
      strokeWidth="1"
      opacity=".85"
    />
    <path d="M153 42h21" stroke="#e5533d" strokeWidth="2.5" />
  </>
)

const ball = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="4.5" fill="#e9763a" stroke="#7d3512" strokeWidth="1" />
    <path d="M-4.5 0H4.5M0-4.5V4.5" stroke="#7d3512" strokeWidth="0.8" />
  </g>
)

// A dotted arc. Red for a brick, green for a basket, pale for an airball.
const arc = (d: string, colour = '#fff6e0', opacity = 0.85) => (
  <path
    d={d}
    fill="none"
    stroke={colour}
    strokeWidth="1.6"
    strokeDasharray="2 4"
    strokeLinecap="round"
    opacity={opacity}
  />
)

const word = (x: number, y: number, text: string, colour = '#fff6e0') => (
  <text
    x={x}
    y={y}
    fontSize="10"
    fontWeight="700"
    fill={colour}
    textAnchor="middle"
  >
    {text}
  </text>
)

// A points badge: green for plus, red for minus, grey for nothing.
const points = (x: number, y: number, text: string) => (
  <g>
    <rect
      x={x}
      y={y}
      width="34"
      height="17"
      rx="8.5"
      fill={
        text === '0' ? '#9ca3af' : text.startsWith('-') ? '#f08a7a' : '#5dcaa5'
      }
    />
    <text
      x={x + 17}
      y={y + 12.5}
      textAnchor="middle"
      fontSize="10"
      fontWeight="700"
      fill="#0b2e25"
    >
      {text}
    </text>
  </g>
)

type Face = 'calm' | 'wince' | 'nervous' | 'happy'

// Brick: a small cream robot in a red number 0 jersey, sweatband and sneakers, feet at (x, 100).
const brick = (x: number, face: Face) => (
  <g transform={`translate(${x} 0)`}>
    <ellipse cx="0" cy="101" rx="14" ry="2.5" fill="#5c3a17" opacity=".3" />
    <rect x="-8" y="95" width="7" height="5" rx="2" fill="#e5533d" />
    <rect x="2" y="95" width="7" height="5" rx="2" fill="#e5533d" />
    <path
      d={
        face === 'happy' ? 'M-10 77l-8-14M10 77l8-14' : 'M-10 77l-7 6M10 77l7-8'
      }
      stroke="#9aa4a8"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <rect x="-10" y="73" width="21" height="23" rx="4" fill="#e5533d" />
    <text
      x="0.5"
      y="90"
      textAnchor="middle"
      fontSize="11"
      fontWeight="800"
      fill="#fff"
    >
      0
    </text>
    <rect x="-13" y="50" width="27" height="23" rx="7" fill="#f3ead8" />
    <rect x="-13" y="52" width="27" height="4" fill="#e5533d" />
    <rect x="-10" y="58" width="21" height="11" rx="4" fill="#1d2a30" />
    <path
      d={
        face === 'happy'
          ? 'M-6 63q2-3 4 0M3 63q2-3 4 0M-3 66q3.5 2.5 7 0'
          : face === 'wince'
            ? 'M-6 61l3 2l-3 2M7 61l-3 2l3 2M-3 67l1.5-1l1.5 1l1.5-1l1.5 1l1.5-1'
            : face === 'nervous'
              ? 'M-5 62h2M4 62h2M-3 67q1.5-1.5 3 0t3 0'
              : 'M-5 62h2M4 62h2M-2 66h5'
      }
      fill="none"
      stroke="#7fe0d0"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {face === 'nervous' && (
      <path d="M17 56q2.5 3.5 0 5q-2.5-1.5 0-5z" fill="#9fd8f0" />
    )}
    <path d="M0.5 50v-4" stroke="#9aa4a8" strokeWidth="1.5" />
    <circle cx="0.5" cy="45" r="2" fill="#ffc24a" />
  </g>
)

export const pictures: Record<string, ReactNode> = {
  // What each kind of shot is worth at the start.
  'hoops-points': (
    <>
      {gym}
      {brick(26, 'calm')}
      {arc('M40 66Q100 0 160 44', '#5dcaa5')}
      {points(84, 8, '+10')}
      {arc('M40 66Q110 10 176 34', '#e8705f', 0.7)}
      {points(132, 60, '0')}
      {arc('M40 66Q80 30 112 82', '#fff6e0', 0.7)}
      {points(98, 84, '-10')}
    </>
  ),

  // He throws hard at the backboard, every time. Clank.
  'hoops-brick': (
    <>
      {gym}
      {brick(26, 'wince')}
      {arc('M40 64Q110 18 173 30', '#e8705f')}
      {arc('M173 30Q160 50 120 82', '#e8705f', 0.6)}
      {ball(124, 80)}
      {word(150, 18, 'Clank!', '#ffd8cf')}
      {points(132, 60, '0')}
    </>
  ),

  // The penalty hangs over him: nervous, all his throws pile up off the board.
  'hoops-stuck': (
    <>
      {gym}
      {brick(26, 'nervous')}
      {arc('M40 64Q110 18 173 30', '#e8705f', 0.35)}
      {arc('M40 64Q110 22 173 34', '#e8705f', 0.5)}
      {arc('M40 64Q110 14 173 26', '#e8705f', 0.7)}
      {word(98, 28, 'Never try. Never lose.', '#fff6e0')}
    </>
  ),

  // Points for close, a tiny penalty: he aims for the ring and it drops in.
  'hoops-fixed': (
    <>
      {gym}
      {brick(26, 'happy')}
      {arc('M40 62Q105 -6 163 44', '#5dcaa5')}
      {ball(163, 49)}
      {word(160, 72, 'Swish!', '#bff0dc')}
      {points(86, 6, '+10')}
    </>
  ),
}
