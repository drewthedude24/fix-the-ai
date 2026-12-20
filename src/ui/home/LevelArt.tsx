/** The small picture on a home page card, by level id. Unknown ids get a plain plus sign. */
export default function LevelArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 200 110" aria-hidden="true">
      {ART[id] ?? ART.maker}
    </svg>
  )
}

const eye = (x: number, y: number, size = 6) => (
  <>
    <circle cx={x} cy={y} r={size} fill="#fff" />
    <circle cx={x + size / 3} cy={y} r={size / 2} fill="#111827" />
  </>
)

const ART: Record<string, React.ReactNode> = {
  // Spinny going round and round.
  spinny: (
    <>
      <rect width="200" height="110" fill="#4b5563" />
      <ellipse
        cx="100"
        cy="60"
        rx="66"
        ry="34"
        fill="none"
        stroke="#1f2937"
        strokeWidth="6"
      />
      <rect x="66" y="14" width="68" height="36" rx="12" fill="#fac775" />
      {eye(108, 27)}
      {eye(123, 27)}
      <path
        d="M107 39Q116 45 124 38"
        fill="none"
        stroke="#412402"
        strokeWidth="2"
      />
    </>
  ),
  // Professor Woof holding up a sign that says Dog.
  woof: (
    <>
      <rect width="200" height="110" fill="#b5d4f4" />
      <rect y="86" width="200" height="24" fill="#6ba368" />
      <ellipse cx="96" cy="72" rx="34" ry="17" fill="#d85a30" />
      <circle cx="130" cy="58" r="15" fill="#d85a30" />
      <path d="M120 48L122 34L131 45ZM134 45L143 34L143 50Z" fill="#993c1d" />
      <path
        d="M62 70Q38 60 46 42"
        fill="none"
        stroke="#d85a30"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="126" cy="57" r="2.5" fill="#111827" />
      <circle cx="136" cy="57" r="2.5" fill="#111827" />
      <rect x="146" y="14" width="44" height="22" rx="5" fill="#fff" />
      <text x="168" y="30" textAnchor="middle" fontSize="13" fill="#1f2937">
        Dog
      </text>
    </>
  ),
  // Espresso bouncing all over the place.
  espresso: (
    <>
      <rect width="200" height="110" fill="#26215c" />
      <path
        d="M10 74L34 20L54 96L78 12L100 92L124 22L146 98L168 14L190 70"
        fill="none"
        stroke="#f0997b"
        strokeWidth="4"
      />
      <circle cx="168" cy="22" r="15" fill="#fac775" />
      {eye(163, 19, 4)}
      {eye(174, 19, 4)}
      <circle cx="168" cy="30" r="3.5" fill="#412402" />
    </>
  ),
  // Crammer, proud of a perfect practice mark.
  crammer: (
    <>
      <rect width="200" height="110" fill="#9fe1cb" />
      <rect x="70" y="26" width="60" height="64" rx="12" fill="#d4537e" />
      <rect x="78" y="40" width="18" height="12" rx="3" fill="#fff" />
      <rect x="104" y="40" width="18" height="12" rx="3" fill="#fff" />
      <path d="M96 46H104" stroke="#fff" strokeWidth="3" />
      <path
        d="M90 70Q100 77 110 70"
        fill="none"
        stroke="#4b1528"
        strokeWidth="3"
      />
      <rect x="138" y="40" width="46" height="50" rx="4" fill="#fff" />
      <text
        x="161"
        y="71"
        textAnchor="middle"
        fontSize="15"
        fontWeight="600"
        fill="#0f6e56"
      >
        100%
      </text>
    </>
  ),
  maker: (
    <>
      <rect width="200" height="110" fill="#d1d1d1" />
      <circle cx="100" cy="55" r="28" fill="#878787" />
      <path
        d="M100 41V69M86 55H114"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
}
