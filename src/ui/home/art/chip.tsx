// Chip tapping his ball along the fairway, a point a tap, the flag far away.

const tree = (x: number, y: number, r: number) => (
  <g>
    <ellipse
      cx={x + 3}
      cy={y + r}
      rx={r * 1.2}
      ry={r * 0.4}
      fill="#12301c"
      opacity=".3"
    />
    <circle cx={x} cy={y} r={r} fill="#255532" />
    <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.55} fill="#2f6b3d" />
  </g>
)

const art = (
  <>
    <rect width="200" height="110" fill="#3f8347" />
    <path
      d="M-10 92C40 70 80 86 120 66S180 28 214 36V62C180 56 150 80 120 92S40 104-10 112z"
      fill="#57a04d"
    />
    <path
      d="M-10 96C40 76 80 90 120 70S180 34 214 42V56C180 52 150 76 120 86S40 98-10 106z"
      fill="#73b552"
    />
    <ellipse cx="172" cy="42" rx="24" ry="15" fill="#8ccb62" />
    <ellipse cx="172" cy="42" rx="19" ry="11" fill="#a9db78" />
    <ellipse cx="174" cy="43" rx="3" ry="1.8" fill="#173a20" />
    <path d="M174 43V18" stroke="#f4f1e6" strokeWidth="1.6" />
    <path d="M174 18c5-2 8 3 13 1v8c-5 2-8-3-13-1z" fill="#e4553e" />
    <path
      d="M128 78c2-9 18-12 26-6 6 5 2 13-8 14-9 1-19-1-18-8z"
      fill="#4fa6d6"
    />
    <path
      d="M136 76q5-2 10 0"
      stroke="#fff"
      strokeWidth="1.2"
      fill="none"
      opacity=".6"
      strokeLinecap="round"
    />
    {tree(18, 22, 11)}
    {tree(40, 14, 8)}
    {tree(104, 22, 10)}
    {tree(126, 12, 7)}
    {tree(190, 92, 10)}
    {/* Tap marks: the ball has crept a few steps from the tee. */}
    {[62, 70, 78, 86].map((x, i) => (
      <circle
        key={x}
        cx={x}
        cy={88 - i * 1.6}
        r="1.4"
        fill="#fff"
        opacity=".6"
      />
    ))}
    <circle cx="94" cy="81" r="3" fill="#fff" />
    {/* Chip: awning, body, a big happy face, wheels and his golf bag. */}
    <g transform="translate(52 92) scale(0.52)">
      <ellipse cx="2" cy="3" rx="44" ry="8" fill="#12301c" opacity=".35" />
      <rect x="-49" y="-62" width="14" height="40" rx="6" fill="#3d6fb0" />
      <rect x="-38" y="-19" width="17" height="23" rx="7" fill="#232b30" />
      <rect x="21" y="-19" width="17" height="23" rx="7" fill="#232b30" />
      <path d="M-27-46l-2-26M27-46l2-26" stroke="#8b98a1" strokeWidth="3.6" />
      <rect x="-34" y="-48" width="68" height="39" rx="14" fill="#fff5dc" />
      <rect x="-28" y="-16" width="56" height="6" rx="3" fill="#e4553e" />
      <circle cx="-23" cy="-25" r="5.5" fill="#f6a79a" opacity=".75" />
      <circle cx="23" cy="-25" r="5.5" fill="#f6a79a" opacity=".75" />
      <path
        d="M-19-32q6.5-9 13 0M6-32q6.5-9 13 0"
        fill="none"
        stroke="#2b2622"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M-8-26q8 11 16 0z"
        fill="#8a2f2b"
        stroke="#2b2622"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <rect x="-46" y="-88" width="92" height="16" rx="6" fill="#fff5dc" />
      <path
        d="M-46-82a6 6 0 0 1 6-6h5.5v16h-11.5zM-23-88h11.5v16h-11.5zM0-88h11.5v16h-11.5zM23-88h11.5v16h-11.5z"
        fill="#e4553e"
      />
      <path d="M20-88v-15" stroke="#8b98a1" strokeWidth="2" />
      <path d="M20-103l13 4.5-13 4.5z" fill="#fac775" />
      <path
        d="M33-31q10-3 15 5"
        fill="none"
        stroke="#8b98a1"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M49-25L76-12"
        stroke="#e6eaee"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </g>
    {/* A point for every tap. */}
    <g
      fontSize="11"
      fontWeight="800"
      fill="#fff3a8"
      stroke="#235a2c"
      strokeWidth="3"
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      <text x="98" y="70">
        +10
      </text>
      <text x="108" y="56" opacity=".7" fontSize="10">
        +10
      </text>
      <text x="116" y="43" opacity=".4" fontSize="9">
        +10
      </text>
    </g>
  </>
)

export default art
