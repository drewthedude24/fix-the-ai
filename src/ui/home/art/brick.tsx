// Brick in his gym, wincing as his hard throw clanks off the backboard. Again.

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

    {/* Three hard throws at the backboard, the newest brightest, and the ball bouncing back off it */}
    <path
      d="M52 52Q110 4 169 26"
      fill="none"
      stroke="#e8705f"
      strokeWidth="1.5"
      strokeDasharray="2 4"
      strokeLinecap="round"
      opacity=".3"
    />
    <path
      d="M52 52Q110 10 169 32"
      fill="none"
      stroke="#e8705f"
      strokeWidth="1.5"
      strokeDasharray="2 4"
      strokeLinecap="round"
      opacity=".5"
    />
    <path
      d="M52 52Q110 0 169 29Q150 46 128 72"
      fill="none"
      stroke="#e8705f"
      strokeWidth="1.6"
      strokeDasharray="2 4"
      strokeLinecap="round"
    />
    {ball(129, 70, 5)}
    <path
      d="M163 22l-5-5M163 31h-7M163 38l-5 4"
      stroke="#ffd8cf"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <text
      x="136"
      y="16"
      fontSize="11"
      fontWeight="800"
      fill="#ffd8cf"
      transform="rotate(-8 136 16)"
    >
      CLANK
    </text>

    {/* Brick: red number 0 jersey, sweatband, visor face wincing, hands up, a bead of sweat */}
    <ellipse cx="44" cy="100" rx="16" ry="3" fill="#5c3a17" opacity=".3" />
    <rect x="36" y="94" width="7" height="5" rx="2" fill="#e5533d" />
    <rect x="46" y="94" width="7" height="5" rx="2" fill="#e5533d" />
    <path
      d="M34 76l-6-10M55 76l6-10"
      stroke="#9aa4a8"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="27" cy="65" r="3" fill="#f3ead8" />
    <circle cx="62" cy="65" r="3" fill="#f3ead8" />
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
      d="M37 60l4 2.5l-4 2.5M52 60l-4 2.5l4 2.5M40 67l1.5-1.2l1.5 1.2l1.5-1.2l1.5 1.2l1.5-1.2l1.5 1.2"
      fill="none"
      stroke="#7fe0d0"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <path d="M61 52q3 4 0 6q-3-2 0-6z" fill="#9fd8f0" />
    <path d="M44.5 49v-4" stroke="#9aa4a8" strokeWidth="1.5" />
    <circle cx="44.5" cy="44" r="2" fill="#ffc24a" />
  </>
)

export default art
