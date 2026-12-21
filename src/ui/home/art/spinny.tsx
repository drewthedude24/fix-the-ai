// Spinny going round and round.

const eye = (x: number, y: number, size = 6) => (
  <>
    <circle cx={x} cy={y} r={size} fill="#fff" />
    <circle cx={x + size / 3} cy={y} r={size / 2} fill="#111827" />
  </>
)

const art = (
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
)

export default art
