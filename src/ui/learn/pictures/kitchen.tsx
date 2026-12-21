import type { ReactNode } from 'react'

// The drawings for the overfitting lesson, by the `picture` names in learn/overfitting.json.

// The kitchen floor: checker tiles, a wall all round, and Cheddar's hole on the left.
const floor = (
  <>
    <rect width="200" height="110" fill="#f5ecdb" />
    {Array.from({ length: 10 }, (_, col) =>
      Array.from({ length: 6 }, (_, row) =>
        (col + row) % 2 ? null : (
          <rect
            key={`${col}-${row}`}
            x={col * 20}
            y={row * 20}
            width="20"
            height="20"
            fill="#b9d0d4"
          />
        ),
      ),
    )}
    <rect
      x="2"
      y="2"
      width="196"
      height="106"
      fill="none"
      stroke="#7a5236"
      strokeWidth="4"
    />
    <path d="M0 43a12 12 0 0 1 0 24z" fill="#2a1c14" />
  </>
)

// The table in the middle, on its rug.
const table = (
  <>
    <circle cx="100" cy="55" r="26" fill="#b85f4a" />
    <circle cx="100" cy="55" r="19" fill="#cf9a62" />
    <circle cx="96" cy="52" r="7" fill="#fbf8f1" />
  </>
)

// A marked spot where the cheese can be. Gold if practice uses it.
const spot = (x: number, y: number, practised = false) => (
  <circle
    cx={x}
    cy={y}
    r="7"
    fill={practised ? 'rgb(246 196 69 / 30%)' : 'rgb(255 255 255 / 40%)'}
    stroke={practised ? '#b07a1e' : '#8a6a4a'}
    strokeWidth="1.4"
    strokeDasharray="3 3"
  />
)

// A wedge of cheese centred on (x, y).
const cheese = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-8 3L8 3L8 -7Z" fill="#f8cd4f" />
    <rect x="-8" y="3" width="16" height="3" fill="#d9952a" />
    <circle cx="4" cy="-1" r="1.6" fill="#e3a730" />
  </g>
)

// Cheddar from above, nose pointing along `angle` degrees. `mood` changes his eyes.
const mouse = (
  x: number,
  y: number,
  angle: number,
  mood: 'run' | 'happy' | 'lost' = 'run',
) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <path
      d="M-10 0C-16 1 -18 -6 -23 -3"
      fill="none"
      stroke="#e8a59c"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <ellipse cx="-4" cy="0" rx="9" ry="6.5" fill="#8f7a69" />
    <circle cx="2" cy="-7" r="5" fill="#7f6b5b" />
    <circle cx="2" cy="7" r="5" fill="#7f6b5b" />
    <circle cx="2.4" cy="-7" r="3.4" fill="#f2b8ae" />
    <circle cx="2.4" cy="7" r="3.4" fill="#f2b8ae" />
    <ellipse cx="6" cy="0" rx="7" ry="6" fill="#9b8674" />
    <path d="M8 -4Q15 -1 16 0Q15 1 8 4Z" fill="#9b8674" />
    <circle cx="16" cy="0" r="1.4" fill="#e77f86" />
    {mood === 'happy' ? (
      <path
        d="M8 -4.5a1.6 1.6 0 0 1 0 3M8 1.5a1.6 1.6 0 0 1 0 3"
        fill="none"
        stroke="#2b2622"
        strokeWidth="1"
      />
    ) : (
      <>
        <circle cx="9" cy="-3" r="2.3" fill="#fff" />
        <circle cx="9" cy="3" r="2.3" fill="#fff" />
        <circle cx={mood === 'lost' ? 9 : 9.8} cy="-3" r="1.1" fill="#2b2622" />
        <circle cx={mood === 'lost' ? 9 : 9.8} cy="3" r="1.1" fill="#2b2622" />
      </>
    )}
  </g>
)

// A dotted line of paw prints along a path.
const route = (d: string, colour = '#5b4636') => (
  <path
    d={d}
    fill="none"
    stroke={colour}
    strokeWidth="2.4"
    strokeDasharray="1 5"
    strokeLinecap="round"
    opacity="0.55"
  />
)

const label = (x: number, y: number, text: string, colour = '#4a3324') => (
  <text
    x={x}
    y={y}
    fontSize="13"
    fill={colour}
    stroke="#fbf6e6"
    strokeWidth="3"
    paintOrder="stroke"
    fontFamily="'Patrick Hand', ui-rounded, system-ui"
  >
    {text}
  </text>
)

export const pictures: Record<string, ReactNode> = {
  // Practice on one side, the Test on the other.
  'kitchen-practice': (
    <>
      {floor}
      <line
        x1="100"
        y1="4"
        x2="100"
        y2="106"
        stroke="#7a5236"
        strokeWidth="2"
      />
      {label(30, 20, 'Practice')}
      {label(136, 20, 'Test')}
      {cheese(80, 85)}
      {mouse(55, 70, 30, 'happy')}
      {cheese(160, 60)}
      {mouse(130, 85, -40)}
      <text x="172" y="44" fontSize="20" fill="#4a3324">
        ?
      </text>
    </>
  ),

  // One spot, always the far corner: the same route every time.
  'kitchen-corner': (
    <>
      {floor}
      {table}
      {spot(178, 90, true)}
      {route('M8 55C30 20 140 15 175 85')}
      {route('M8 55C35 25 135 22 172 82')}
      {cheese(178, 90)}
      {mouse(152, 58, 60, 'happy')}
      {label(118, 22, 'always here')}
    </>
  ),

  // Cheese somewhere new. He runs to the empty corner anyway.
  'kitchen-test': (
    <>
      {floor}
      {table}
      {spot(178, 90, true)}
      {cheese(30, 92)}
      {route('M8 55C30 20 140 15 172 84')}
      {mouse(170, 84, 60, 'lost')}
      <text x="150" y="80" fontSize="20" fill="#4a3324">
        ?
      </text>
      {label(48, 100, 'new spot', '#d2452f')}
    </>
  ),

  // Many spots in practice, and he follows his nose to wherever the cheese is.
  'kitchen-fixed': (
    <>
      {floor}
      {table}
      {spot(178, 90, true)}
      {spot(150, 20, true)}
      {spot(40, 14, true)}
      {spot(70, 96, true)}
      {spot(30, 92, true)}
      {cheese(150, 20)}
      <circle cx="150" cy="20" r="22" fill="rgb(246 196 69 / 22%)" />
      {route('M8 55C30 50 40 30 70 25S120 30 134 26', '#3f9a6a')}
      {mouse(136, 25, -10, 'happy')}
    </>
  ),
}
