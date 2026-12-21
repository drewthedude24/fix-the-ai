// Spinny doing donuts in his lot, dizzy and scoring, the empty bay waiting on the right.

/** A dizzy eye: white, with a spiral where the pupil should be. */
const eye = (y: number) => (
  <g transform={`translate(7 ${y})`}>
    <circle r="3.6" fill="#fff" />
    <path
      d="M0 0a.8.8 0 0 1 1.6 0a1.6 1.6 0 0 1-3.2 0a2.4 2.4 0 0 1 4.8 0"
      fill="none"
      stroke="#111827"
      strokeWidth=".8"
      strokeLinecap="round"
    />
  </g>
)

const cone = (y: number) => (
  <g transform={`translate(126 ${y})`}>
    <circle cx=".8" cy="1.4" r="3.4" fill="#000" opacity=".3" />
    <circle r="3.4" fill="#d85a30" />
    <circle r="2.2" fill="#fff" />
    <circle r="1.1" fill="#d85a30" />
  </g>
)

const art = (
  <>
    {/* Grass verge and asphalt */}
    <rect width="200" height="110" fill="#6ba368" />
    <rect x="2.5" y="2.5" width="195" height="105" rx="4" fill="#4b5563" />

    {/* The bay he should be in: glowing, painted, a big P. And the blue car's stall above it. */}
    <rect x="147" y="43" width="40" height="24" fill="#5dcaa5" opacity=".22" />
    <path
      d="M147 43h40v24h-40"
      fill="none"
      stroke="#f3f4f6"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M147 19h40v24"
      fill="none"
      stroke="#f3f4f6"
      strokeWidth="1.4"
      opacity=".45"
    />
    <text
      x="172"
      y="62"
      textAnchor="middle"
      fontSize="16"
      fontWeight="800"
      fill="#fff"
      opacity=".55"
    >
      P
    </text>
    <rect
      x="152"
      y="24"
      width="32"
      height="15"
      rx="5"
      fill="#000"
      opacity=".3"
    />
    <rect x="151" y="22" width="32" height="15" rx="5" fill="#85b7eb" />
    <rect x="154" y="24.5" width="8" height="10" rx="2.5" fill="#185fa5" />
    {cone(50)}
    {cone(60)}

    {/* Round and round: worn tyre loops, newest darkest */}
    <ellipse
      cx="60"
      cy="60"
      rx="48"
      ry="36"
      fill="none"
      stroke="#353c47"
      strokeWidth="4"
      opacity=".45"
    />
    <ellipse
      cx="62"
      cy="58"
      rx="42"
      ry="31"
      fill="none"
      stroke="#353c47"
      strokeWidth="4"
      strokeDasharray="60 10"
    />
    <path
      d="M24 36a42 31 0 0 1 26-9"
      fill="none"
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="0 6"
      opacity=".6"
    />
    <path
      d="M104 66a42 31 0 0 1-30 22"
      fill="none"
      stroke="#fff"
      strokeWidth="1.8"
      strokeLinecap="round"
      opacity=".7"
    />
    <path d="M78 84l-7 5 8 2z" fill="#fff" opacity=".7" />

    {/* Spinny, from above, nose turning into the next lap */}
    <g transform="translate(82 30) rotate(22) scale(1.5)">
      <rect
        x="-15"
        y="-7"
        width="32"
        height="16"
        rx="5"
        fill="#000"
        opacity=".3"
      />
      <rect x="-11" y="-10" width="7" height="3" rx="1.2" fill="#111827" />
      <rect x="5" y="-10" width="7" height="3" rx="1.2" fill="#111827" />
      <rect x="-11" y="7" width="7" height="3" rx="1.2" fill="#111827" />
      <rect x="5" y="7" width="7" height="3" rx="1.2" fill="#111827" />
      <rect x="-16" y="-8" width="32" height="16" rx="5" fill="#fac775" />
      <rect x="-12.5" y="-5.5" width="9" height="11" rx="2.5" fill="#854f0b" />
      {eye(-3.6)}
      {eye(3.6)}
      <path
        d="M12-2.5a3 3 0 0 1 0 5"
        fill="none"
        stroke="#111827"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </g>

    {/* A point for every lap */}
    <g
      fontSize="11"
      fontWeight="800"
      fill="#fff3a8"
      stroke="#2f3640"
      strokeWidth="3"
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      <text x="104" y="22">
        +10
      </text>
      <text x="112" y="96" opacity=".7" fontSize="10">
        +10
      </text>
      <text x="8" y="104" opacity=".45" fontSize="9">
        +10
      </text>
    </g>
  </>
)

export default art
