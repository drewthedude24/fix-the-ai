/** The drawing for one step of a lesson, by the `picture` name in its JSON file. */
export default function Picture({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 200 110" aria-hidden="true">
      {PICTURES[name]}
    </svg>
  )
}

// Spinny, drawn facing right with his nose at (x + 68, y + 18).
const car = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="68" height="36" rx="12" fill="#fac775" />
    <circle cx="42" cy="13" r="6" fill="#fff" />
    <circle cx="57" cy="13" r="6" fill="#fff" />
    <circle cx="44" cy="13" r="3" fill="#111827" />
    <circle cx="59" cy="13" r="3" fill="#111827" />
    <path d="M41 25Q50 31 58 24" fill="none" stroke="#412402" strokeWidth="2" />
  </g>
)

// A points badge, green for plus and grey for nothing.
const points = (x: number, y: number, text: string) => (
  <g>
    <rect
      x={x}
      y={y}
      width="46"
      height="22"
      rx="11"
      fill={text === '0' ? '#9ca3af' : '#5dcaa5'}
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

// The painted parking bay.
const bay = (
  <>
    <rect
      x="118"
      y="30"
      width="72"
      height="50"
      fill="#5b7d73"
      stroke="#fff"
      strokeWidth="3"
    />
    <text
      x="154"
      y="64"
      textAnchor="middle"
      fontSize="26"
      fontWeight="700"
      fill="#e5e7eb"
    >
      P
    </text>
  </>
)

const asphalt = <rect width="200" height="110" fill="#4b5563" />

const PICTURES: Record<string, React.ReactNode> = {
  // Moving pays, parking pays nothing.
  points: (
    <>
      {asphalt}
      {car(14, 37)}
      <text x="92" y="41" fontSize="12" fill="#e5e7eb">
        Moving
      </text>
      {points(146, 25, '+10')}
      <text x="92" y="81" fontSize="12" fill="#e5e7eb">
        Parked
      </text>
      {points(146, 65, '0')}
    </>
  ),
  // Round and round, scoring all the way.
  spin: (
    <>
      {asphalt}
      <ellipse
        cx="80"
        cy="62"
        rx="60"
        ry="32"
        fill="none"
        stroke="#1f2937"
        strokeWidth="6"
      />
      <path d="M134 50l8 12l-14 2z" fill="#1f2937" />
      {car(46, 14)}
      {points(148, 12, '+10')}
      {points(148, 44, '+10')}
      {points(148, 76, '+10')}
    </>
  ),
  // Sitting in the bay and earning nothing.
  parked: (
    <>
      {asphalt}
      {bay}
      {car(120, 37)}
      {points(30, 44, '0')}
    </>
  ),
  // New points, and now parking wins.
  fixed: (
    <>
      {asphalt}
      {bay}
      {car(120, 37)}
      {points(30, 30, '+10')}
      <text x="53" y="78" textAnchor="middle" fontSize="20" fill="#fac775">
        ★★★
      </text>
    </>
  ),
  // The boat that circled a lagoon hitting the same targets.
  boat: (
    <>
      <rect width="200" height="110" fill="#3b82c4" />
      <ellipse
        cx="100"
        cy="58"
        rx="62"
        ry="32"
        fill="none"
        stroke="#bfdbfe"
        strokeWidth="3"
        strokeDasharray="6 6"
      />
      <circle cx="40" cy="58" r="8" fill="#5dcaa5" />
      <circle cx="100" cy="90" r="8" fill="#5dcaa5" />
      <circle cx="160" cy="58" r="8" fill="#5dcaa5" />
      <path d="M78 20h44l-8 14h-28z" fill="#fff" />
      <path d="M100 2v18l14 0z" fill="#f08a7a" />
      <text x="100" y="62" textAnchor="middle" fontSize="12" fill="#eff6ff">
        finish line? no thanks
      </text>
    </>
  ),
}
