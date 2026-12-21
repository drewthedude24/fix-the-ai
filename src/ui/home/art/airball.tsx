// Airball in his gym, shrugging at a shot that fell short of the hoop.

const ball = (x: number, y: number, r: number) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="#e9763a" stroke="#7d3512" strokeWidth="1" />
    <path d={`M${-r} 0H${r}M0 ${-r}V${r}`} stroke="#7d3512" strokeWidth="0.8" />
  </g>
)

const art = (
  <>
    {/* Wall, its stripe, and a high window with its light */}
    <rect width="200" height="110" fill="#2b5c67" />
    <rect y="56" width="200" height="22" fill="#1f444e" />
    <rect y="55" width="200" height="2" fill="#f1dca0" opacity=".7" />
    <rect x="70" y="8" width="30" height="20" rx="2" fill="#16323a" />
    <rect x="72" y="10" width="12" height="16" fill="#bfe3df" opacity=".5" />
    <rect x="86" y="10" width="12" height="16" fill="#bfe3df" opacity=".5" />
    <path d="M72 28h26l-18 60h-26z" fill="#fff6d6" opacity=".07" />

    {/* Scoreboard: 0 made of 200 */}
    <rect x="8" y="7" width="48" height="24" rx="4" fill="#10191c" />
    <text
      x="20"
      y="25"
      textAnchor="middle"
      fontSize="13"
      fontWeight="800"
      fill="#ff6b57"
    >
      0
    </text>
    <text
      x="43"
      y="25"
      textAnchor="middle"
      fontSize="11"
      fontWeight="800"
      fill="#ffc24a"
    >
      200
    </text>

    {/* Floor */}
    <rect y="78" width="200" height="32" fill="#d9a85f" />
    <rect y="78" width="200" height="2" fill="#5c3a17" opacity=".3" />
    <path
      d="M30 80v8M90 88v10M150 80v8M60 98v12M130 98v12"
      stroke="#b9813f"
      opacity=".6"
    />

    {/* Hoop: pole, board, ring and net */}
    <path d="M186 104V40h-10" fill="none" stroke="#c9d1d4" strokeWidth="4" />
    <rect x="170" y="20" width="5" height="30" rx="1" fill="#f4f6f6" />
    <path
      d="M151 42l3 11h12l3-11"
      fill="none"
      stroke="#fff"
      strokeWidth="1"
      opacity=".85"
    />
    <path d="M150 42h20" stroke="#e5533d" strokeWidth="2.5" />

    {/* The shot that fell short, and where it landed */}
    <path
      d="M50 50Q95 6 132 78"
      fill="none"
      stroke="#fff6e0"
      strokeWidth="1.5"
      strokeDasharray="2 4"
      strokeLinecap="round"
      opacity=".8"
    />
    {ball(133, 82, 5)}
    <text
      x="112"
      y="70"
      fontSize="10"
      fill="#fff6e0"
      transform="rotate(-6 112 70)"
    >
      whiff
    </text>

    {/* Airball: red number 0 jersey, sweatband, visor face, arms up in a shrug */}
    <ellipse cx="44" cy="100" rx="16" ry="3" fill="#5c3a17" opacity=".3" />
    <rect x="36" y="94" width="7" height="5" rx="2" fill="#e5533d" />
    <rect x="46" y="94" width="7" height="5" rx="2" fill="#e5533d" />
    <path
      d="M33 76l-9-8M55 76l9-8"
      stroke="#9aa4a8"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="23" cy="67" r="3" fill="#f3ead8" />
    <circle cx="65" cy="67" r="3" fill="#f3ead8" />
    <rect x="34" y="72" width="21" height="23" rx="4" fill="#e5533d" />
    <text
      x="44.5"
      y="89"
      textAnchor="middle"
      fontSize="11"
      fontWeight="800"
      fill="#fff"
    >
      0
    </text>
    <rect x="31" y="49" width="27" height="23" rx="7" fill="#f3ead8" />
    <rect x="31" y="51" width="27" height="4" fill="#e5533d" />
    <rect x="34" y="57" width="21" height="11" rx="4" fill="#1d2a30" />
    <path
      d="M38 61l3 2M51 61l-3 2M41 66q3-2 6 0"
      fill="none"
      stroke="#7fe0d0"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <path d="M44.5 49v-4" stroke="#9aa4a8" strokeWidth="1.5" />
    <circle cx="44.5" cy="44" r="2" fill="#ffc24a" />
  </>
)

export default art
