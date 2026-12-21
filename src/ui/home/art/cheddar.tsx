// Cheddar on the kitchen floor, sure the cheese is in his usual corner. It is not.

const tiles = Array.from({ length: 10 }, (_, col) =>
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
)

const art = (
  <>
    <rect width="200" height="110" fill="#f5ecdb" />
    {tiles}
    <rect
      x="2"
      y="2"
      width="196"
      height="106"
      fill="none"
      stroke="#7a5236"
      strokeWidth="4"
    />
    <path d="M0 40a14 14 0 0 1 0 28z" fill="#2a1c14" />

    {/* The cheese, smelling lovely, far from where he looks. */}
    <circle cx="44" cy="84" r="20" fill="rgb(246 196 69 / 28%)" />
    <path d="M34 88L54 88L54 74Z" fill="#f8cd4f" />
    <rect x="34" y="88" width="20" height="4" fill="#d9952a" />
    <circle cx="49" cy="83" r="2" fill="#e3a730" />

    {/* His usual corner, empty, and the paw prints that lead there. */}
    <circle
      cx="172"
      cy="86"
      r="12"
      fill="rgb(246 196 69 / 20%)"
      stroke="#b07a1e"
      strokeWidth="1.6"
      strokeDasharray="4 4"
    />
    <path
      d="M14 54C40 24 110 18 150 64"
      fill="none"
      stroke="#5b4636"
      strokeWidth="3"
      strokeDasharray="1 7"
      strokeLinecap="round"
      opacity="0.5"
    />

    {/* Cheddar, big head and ears, worried. */}
    <g transform="translate(150 72) rotate(40)">
      <path
        d="M-13 0C-21 2 -24 -8 -31 -4"
        fill="none"
        stroke="#e8a59c"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <ellipse cx="-5" cy="0" rx="12" ry="8.5" fill="#8f7a69" />
      <circle cx="3" cy="-9.5" r="6.6" fill="#7f6b5b" />
      <circle cx="3" cy="9.5" r="6.6" fill="#7f6b5b" />
      <circle cx="3.5" cy="-9.5" r="4.6" fill="#f2b8ae" />
      <circle cx="3.5" cy="9.5" r="4.6" fill="#f2b8ae" />
      <ellipse cx="8" cy="0" rx="9.5" ry="8" fill="#9b8674" />
      <path d="M11 -5Q20 -1.5 21 0Q20 1.5 11 5Z" fill="#9b8674" />
      <circle cx="21" cy="0" r="1.8" fill="#e77f86" />
      <circle cx="12" cy="-4" r="3" fill="#fff" />
      <circle cx="12" cy="4" r="3" fill="#fff" />
      <circle cx="12" cy="-4" r="1.3" fill="#2b2622" />
      <circle cx="12" cy="4" r="1.3" fill="#2b2622" />
    </g>
    <text
      x="124"
      y="58"
      fontSize="24"
      fill="#4a3324"
      stroke="#fbf6e6"
      strokeWidth="4"
      paintOrder="stroke"
      fontFamily="'Patrick Hand', ui-rounded, system-ui"
    >
      ?
    </text>
    <path
      d="M170 52q-3 5-3 7a3 3 0 0 0 6 0q0-2-3-7z"
      fill="#8fd0ee"
      stroke="#fff"
    />
  </>
)

export default art
