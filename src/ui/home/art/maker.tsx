// An empty, dashed stage with a plus sign: build your own level.
const art = (
  <>
    <rect width="200" height="110" fill="#2a2a2a" />
    <rect
      x="14"
      y="12"
      width="172"
      height="86"
      rx="10"
      fill="none"
      stroke="#777"
      strokeWidth="3"
      strokeDasharray="10 8"
    />
    <path
      d="M100 37V73M82 55H118"
      stroke="#aaa"
      strokeWidth="7"
      strokeLinecap="round"
    />
  </>
)

export default art
