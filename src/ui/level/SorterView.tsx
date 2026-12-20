import { useEffect, useRef } from 'react'
import { catCount, exam, saysCat, SIZE } from '../../sim/sorter'
import styles from './SorterView.module.css'

const GRADE_MS = 110 // time between two stamped exam cards
const POP_MS = 180 // how long a stamp takes to land
const PAUSE_MS = 900 // rest after the last card, before a newer brain may take the exam
const NARROW = 520 // below this many CSS pixels wide, stack Woof above the board
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches

// The exam, shown dogs first then cats, so a whole row of mistakes stands out.
const EXAM = exam()
const DOGS = EXAM.pictures.filter((_, i) => !EXAM.isCat[i])
const CATS = EXAM.pictures.filter((_, i) => EXAM.isCat[i])
const CARDS = [...DOGS, ...CATS]
const CARD_IS_CAT = CARDS.map((_, i) => i >= DOGS.length)

const PAPER_RGB = [244, 236, 216]
const PAPER = `rgb(${PAPER_RGB.join(' ')})`
const INK_RGB = [58, 42, 32] // dark brown, mixed with the paper by each pixel's value
const RIGHT = '#2f8f6b'
const WRONG = '#c8453a'
const DOG_COAT = '#b08560'
const CAT_COAT = '#f2a65a'
const CHALK = 'rgb(255 255 255 / 88%)'
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif'

// Sizes in world units. The exam board is 5 cards across and 4 down, with a heading over each animal.
const CARD_W = 3.5
const CARD_H = 3.9
const GAP = 0.3
const COLUMNS = 5
const BOARD_W = COLUMNS * CARD_W + (COLUMNS - 1) * GAP + 1.4
const BOARD_H = 20.3
const SIDE = 10.5 // width of Woof's corner in the wide layout, height of it in the narrow one

type Mood = 'waiting' | 'grading' | 'smug' | 'unsure' | 'proud'

interface Layout {
  width: number
  height: number
  board: [number, number]
  woof: [number, number, number] // centre x, centre y, scale
  pile: [number, number, number] // left, top, width
}

function layoutFor(narrow: boolean): Layout {
  if (narrow) {
    return {
      width: BOARD_W + 1,
      height: SIDE + BOARD_H + 1,
      board: [0.5, SIDE + 0.5],
      woof: [5.2, 4.3, 0.8],
      pile: [10.8, 2, 9.6],
    }
  }
  return {
    width: SIDE + BOARD_W + 1,
    height: BOARD_H + 1,
    board: [SIDE + 0.5, 0.5],
    woof: [5.25, 6.1, 1.05],
    pile: [0.6, 14.9, 9.4],
  }
}

function text(
  ctx: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  size: number,
  colour: string,
  align: CanvasTextAlign = 'left',
) {
  ctx.font = `700 ${size}px ${FONT}`
  ctx.fillStyle = colour
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(words, x, y)
}

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  colour: string,
  rotation = 0,
) {
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rotation, 0, 2 * Math.PI)
  ctx.fill()
}

/** Professor Woof behind his lectern, centred on his face. */
function drawWoof(ctx: CanvasRenderingContext2D, mood: Mood, now: number) {
  const t = CALM ? 0 : now / 1000
  const happy = mood === 'proud'
  const bob = Math.sin(t * (happy ? 9 : 2)) * (happy ? 0.18 : 0.06)

  // His tail, wagging behind the lectern when he is proud.
  if (happy) {
    ctx.save()
    ctx.translate(2.4, 5)
    ctx.rotate(-0.6 + Math.sin(t * 14) * 0.5)
    ctx.strokeStyle = DOG_COAT
    ctx.lineWidth = 0.55
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(1.4, -0.2, 1.8, -1.6)
    ctx.stroke()
    ctx.restore()
  }

  ctx.save()
  ctx.translate(0, bob)
  // Tweed jacket and a red bow tie.
  ctx.fillStyle = '#5b6b8c'
  ctx.beginPath()
  ctx.roundRect(-2.5, 1.8, 5, 3.4, 1.2)
  ctx.fill()
  ctx.fillStyle = '#fff4e0'
  ctx.beginPath()
  ctx.moveTo(-0.8, 1.9)
  ctx.lineTo(0.8, 1.9)
  ctx.lineTo(0, 3.4)
  ctx.fill()
  ctx.fillStyle = WRONG
  ctx.beginPath()
  ctx.moveTo(0, 2.35)
  ctx.lineTo(-0.7, 1.95)
  ctx.lineTo(-0.7, 2.75)
  ctx.lineTo(0.7, 1.95)
  ctx.lineTo(0.7, 2.75)
  ctx.fill()

  // Smug dogs lift their nose; everyone else looks at the board.
  ctx.rotate(mood === 'smug' ? -0.08 : mood === 'unsure' ? 0.06 : 0)

  // Long floppy ears, swinging a little.
  const swing = Math.sin(t * 2.3) * 0.08 + (happy ? Math.sin(t * 9) * 0.15 : 0)
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 2.45, 0.7, 0.95, 2.1, '#7a4a2a', side * (0.18 + swing))
  }
  ellipse(ctx, 0, 0, 2.5, 2.3, '#d9a86c') // head
  ellipse(ctx, 0, 1.05, 1.45, 1.05, '#fff4e0') // muzzle

  // Eyes.
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#2b1d14'
  ctx.lineWidth = 0.16
  const look = mood === 'grading' ? 0.12 : 0
  for (const side of [-1, 1]) {
    const x = side * 0.95
    const y = -0.45
    if (happy) {
      ctx.beginPath()
      ctx.arc(x, y + 0.15, 0.32, Math.PI + 0.3, -0.3) // closed, smiling eyes
      ctx.stroke()
      continue
    }
    ellipse(ctx, x, y, 0.38, 0.42, '#fff')
    ellipse(ctx, x + look + 0.05, y + 0.05, 0.2, 0.22, '#2b1d14')
    if (mood === 'smug') {
      // Heavy lids: the top half of each eye covered by fur.
      ellipse(ctx, x, y - 0.22, 0.46, 0.3, '#d9a86c')
      ctx.beginPath()
      ctx.moveTo(x - 0.4, y - 0.02)
      ctx.lineTo(x + 0.4, y - 0.02)
      ctx.stroke()
    }
  }
  // Eyebrows: one raised when smug, both worried when unsure.
  ctx.lineWidth = 0.14
  ctx.strokeStyle = '#7a4a2a'
  if (mood === 'smug') {
    ctx.beginPath()
    ctx.moveTo(0.6, -1.35)
    ctx.quadraticCurveTo(1, -1.6, 1.4, -1.35)
    ctx.stroke()
  } else if (mood === 'unsure') {
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(side * 0.55, -1.1)
      ctx.lineTo(side * 1.35, -1.3)
      ctx.stroke()
    }
  }

  // A gold monocle on his right eye, on a chain.
  ctx.strokeStyle = '#e0b04a'
  ctx.lineWidth = 0.1
  ctx.beginPath()
  ctx.arc(0.95, -0.45, 0.55, 0, 2 * Math.PI)
  ctx.moveTo(1.4, -0.15)
  ctx.quadraticCurveTo(2, 1, 1.6, 2)
  ctx.stroke()

  // Nose and mouth.
  ellipse(ctx, 0, 0.55, 0.45, 0.3, '#2b1d14')
  ellipse(ctx, -0.12, 0.47, 0.13, 0.07, 'rgb(255 255 255 / 60%)')
  ctx.strokeStyle = '#2b1d14'
  ctx.lineWidth = 0.12
  ctx.beginPath()
  if (happy) {
    ctx.moveTo(-0.7, 1.15)
    ctx.quadraticCurveTo(0, 2.3, 0.7, 1.15)
    ctx.closePath()
    ctx.fillStyle = '#6b2a2a'
    ctx.fill()
    ctx.stroke()
    ellipse(ctx, 0, 1.75, 0.3, 0.22, '#f08a9a') // tongue
  } else if (mood === 'smug') {
    ctx.moveTo(-0.45, 1.3)
    ctx.quadraticCurveTo(0.2, 1.55, 0.75, 1.05) // smirk
    ctx.stroke()
  } else if (mood === 'unsure') {
    ctx.moveTo(-0.5, 1.4)
    ctx.quadraticCurveTo(-0.25, 1.2, 0, 1.4)
    ctx.quadraticCurveTo(0.25, 1.6, 0.5, 1.4)
    ctx.stroke()
    ellipse(ctx, -2, -1, 0.16, 0.26, '#85b7eb') // a drop of sweat
  } else {
    ctx.moveTo(-0.35, 1.3)
    ctx.quadraticCurveTo(0, 1.5, 0.35, 1.3)
    ctx.stroke()
  }

  // Mortarboard, with a tassel that sways.
  ctx.fillStyle = '#22252c'
  ctx.beginPath()
  ctx.roundRect(-1.4, -2.55, 2.8, 0.8, 0.2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-2.7, -2.55)
  ctx.lineTo(0, -3.35)
  ctx.lineTo(2.7, -2.55)
  ctx.lineTo(0, -1.85)
  ctx.closePath()
  ctx.fill()
  const sway = Math.sin(t * 1.7) * 0.15
  ctx.strokeStyle = '#fac775'
  ctx.lineWidth = 0.1
  ctx.beginPath()
  ctx.moveTo(0, -2.6)
  ctx.lineTo(2.1, -2.3)
  ctx.lineTo(2.1 + sway, -1.3)
  ctx.stroke()
  ellipse(ctx, 2.1 + sway, -1.15, 0.14, 0.3, '#fac775')
  ctx.restore()

  // The lectern, with his paws on top and his name on a brass plate.
  ctx.fillStyle = '#8b5a34'
  ctx.beginPath()
  ctx.moveTo(-3.3, 4.3)
  ctx.lineTo(3.3, 4.3)
  ctx.lineTo(2.7, 8)
  ctx.lineTo(-2.7, 8)
  ctx.fill()
  ctx.fillStyle = '#a8713f'
  ctx.beginPath()
  ctx.roundRect(-3.5, 3.9, 7, 0.6, 0.2)
  ctx.fill()
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 1.5, 3.85 + bob, 0.6, 0.35, '#d9a86c')
  }
  ctx.fillStyle = '#e0b04a'
  ctx.beginPath()
  ctx.roundRect(-2, 5.4, 4, 1.1, 0.2)
  ctx.fill()
  text(ctx, 'Prof. Woof', 0, 5.97, 0.62, '#5a3a1a', 'center')
}

/** A small word over Woof's head. */
function drawShout(ctx: CanvasRenderingContext2D, words: string, y: number) {
  ctx.font = `800 0.9px ${FONT}`
  const width = ctx.measureText(words).width + 1.2
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(-width / 2, y - 0.75, width, 1.5, 0.6)
  ctx.fill()
  text(ctx, words, 0, y + 0.03, 0.9, '#1f2937', 'center')
}

/** One exam picture on a pinned card, with Woof's answer stamped under it once graded. */
function drawCard(
  ctx: CanvasRenderingContext2D,
  index: number,
  answer: boolean | null,
  pop: number,
) {
  const pixels = CARDS[index]
  const isCat = CARD_IS_CAT[index]
  ctx.save()
  ctx.rotate(((index * 37) % 7) * 0.01 - 0.03) // pinned up slightly crooked

  ctx.fillStyle = 'rgb(0 0 0 / 30%)'
  ctx.beginPath()
  ctx.roundRect(0.12, 0.18, CARD_W, CARD_H, 0.2)
  ctx.fill()
  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.roundRect(0, 0, CARD_W, CARD_H, 0.2)
  ctx.fill()

  // The picture: each pixel mixes paper and ink by its value.
  const pixel = (CARD_W - 0.6) / SIZE
  pixels.forEach((value, i) => {
    const [r, g, b] = PAPER_RGB.map((paper, c) =>
      Math.round(paper + (INK_RGB[c] - paper) * value),
    )
    ctx.fillStyle = `rgb(${r} ${g} ${b})`
    const x = 0.3 + (i % SIZE) * pixel
    const y = 0.3 + Math.floor(i / SIZE) * pixel
    ctx.fillRect(x, y, pixel + 0.02, pixel + 0.02) // a hair wider, so no seams show
  })

  ellipse(ctx, CARD_W / 2, 0.12, 0.16, 0.16, WRONG) // pin

  const footY = CARD_H - 0.42
  if (answer === null) {
    text(ctx, '?', CARD_W / 2, footY, 0.6, '#b8ad95', 'center')
  } else {
    const right = answer === isCat
    const colour = right ? RIGHT : WRONG
    ctx.save()
    ctx.translate(CARD_W / 2, footY)
    ctx.scale(pop, pop)
    ctx.rotate(-0.08)
    ctx.strokeStyle = colour
    ctx.lineWidth = 0.08
    ctx.beginPath()
    ctx.roundRect(-1.05, -0.36, 2.1, 0.72, 0.15)
    ctx.stroke()
    text(ctx, answer ? 'Cat' : 'Dog', 0, 0.02, 0.56, colour, 'center')
    ctx.restore()
    // A tick or cross badge in the corner.
    ellipse(ctx, CARD_W - 0.15, 0.15, 0.42, 0.42, colour)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 0.12
    ctx.lineCap = 'round'
    ctx.beginPath()
    if (right) {
      ctx.moveTo(CARD_W - 0.35, 0.17)
      ctx.lineTo(CARD_W - 0.2, 0.32)
      ctx.lineTo(CARD_W + 0.05, -0.02)
    } else {
      ctx.moveTo(CARD_W - 0.33, -0.03)
      ctx.lineTo(CARD_W + 0.03, 0.33)
      ctx.moveTo(CARD_W + 0.03, -0.03)
      ctx.lineTo(CARD_W - 0.33, 0.33)
    }
    ctx.stroke()
  }
  ctx.restore()
}

/** The chalkboard with the exam: a heading and two rows of cards for each animal. */
function drawBoard(
  ctx: CanvasRenderingContext2D,
  answers: (boolean | null)[],
  stampedAt: number[],
  now: number,
) {
  ctx.fillStyle = '#7a5232'
  ctx.beginPath()
  ctx.roundRect(0, 0, BOARD_W, BOARD_H, 0.5)
  ctx.fill()
  ctx.fillStyle = '#2c4a3e'
  ctx.beginPath()
  ctx.roundRect(0.3, 0.3, BOARD_W - 0.6, BOARD_H - 0.6, 0.3)
  ctx.fill()

  const groups = [
    { name: 'Dogs', first: 0, count: DOGS.length, isCat: false },
    { name: 'Cats', first: DOGS.length, count: CATS.length, isCat: true },
  ]
  let y = 0.6
  for (const group of groups) {
    let graded = 0
    let right = 0
    for (let i = group.first; i < group.first + group.count; i++) {
      if (answers[i] === null) continue
      graded++
      if (answers[i] === group.isCat) right++
    }
    text(ctx, `${group.name} on the exam`, 0.7, y + 0.6, 0.78, CHALK)
    if (graded > 0) {
      const good = right >= 0.9 * group.count
      text(
        ctx,
        `${right} of ${group.count} right`,
        BOARD_W - 0.7,
        y + 0.6,
        0.78,
        good ? '#9be3c4' : '#ffb3a6',
        'right',
      )
    }
    y += 1.35
    for (let n = 0; n < group.count; n++) {
      const i = group.first + n
      const x = 0.7 + (n % COLUMNS) * (CARD_W + GAP)
      const rowY = y + Math.floor(n / COLUMNS) * (CARD_H + GAP)
      const age = now - stampedAt[i]
      const pop = CALM ? 1 : 1 + 0.7 * Math.max(0, 1 - age / POP_MS)
      ctx.save()
      ctx.translate(x, rowY)
      drawCard(ctx, i, answers[i], pop)
      ctx.restore()
    }
    y += 2 * CARD_H + GAP + 0.5
  }
}

/** Woof's practice pile, drawn as 40 little faces in the same mix of dogs and cats. */
function drawPile(
  ctx: CanvasRenderingContext2D,
  settings: Record<string, number>,
  width: number,
) {
  const cats = catCount(settings.pictures, settings.cats)
  const dogs = settings.pictures - cats
  text(ctx, 'His practice pile', 0, 0.4, 0.72, '#eee')
  text(ctx, `${dogs} dogs, ${cats} cats`, 0, 1.4, 0.62, '#aaa')

  const across = 10
  const cell = width / across
  const catCells = Math.round((40 * cats) / settings.pictures)
  for (let i = 0; i < 40; i++) {
    const isCat = i >= 40 - catCells
    const x = (i % across) * cell + cell / 2
    const y = 2.4 + Math.floor(i / across) * cell + cell / 2
    const r = cell * 0.3
    const coat = isCat ? CAT_COAT : DOG_COAT
    ctx.fillStyle = coat
    ctx.beginPath()
    if (isCat) {
      // Pointy ears up.
      for (const side of [-1, 1]) {
        ctx.moveTo(x + side * r, y - r * 0.2)
        ctx.lineTo(x + side * r * 1.05, y - r * 1.5)
        ctx.lineTo(x + side * r * 0.2, y - r * 0.8)
      }
      ctx.fill()
    } else {
      // Floppy ears down.
      for (const side of [-1, 1]) {
        ellipse(
          ctx,
          x + side * r * 1.05,
          y + r * 0.2,
          r * 0.38,
          r * 0.8,
          '#7a4a2a',
        )
      }
    }
    ellipse(ctx, x, y, r, r, coat)
  }
}

function draw(
  ctx: CanvasRenderingContext2D,
  scale: number,
  layout: Layout,
  settings: Record<string, number>,
  answers: (boolean | null)[],
  stampedAt: number[],
  mood: Mood,
  shout: string,
  now: number,
) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0) // draw in world units
  ctx.fillStyle = '#2e2a24' // classroom wall
  ctx.fillRect(0, 0, layout.width, layout.height)

  ctx.save()
  ctx.translate(...layout.board)
  drawBoard(ctx, answers, stampedAt, now)
  ctx.restore()

  const [left, top, width] = layout.pile
  ctx.save()
  ctx.translate(left, top)
  drawPile(ctx, settings, width)
  ctx.restore()

  const [x, y, size] = layout.woof
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  drawWoof(ctx, mood, now)
  if (shout) drawShout(ctx, shout, -4.4)
  ctx.restore()
}

/** How Woof feels about his finished exam. */
function moodAfter(answers: boolean[]): Mood {
  let dogsRight = 0
  let catsRight = 0
  answers.forEach((answer, i) => {
    if (answer !== CARD_IS_CAT[i]) return
    if (CARD_IS_CAT[i]) catsRight++
    else dogsRight++
  })
  if (dogsRight >= 0.9 * DOGS.length && catsRight >= 0.9 * CATS.length) {
    return 'proud'
  }
  return catsRight <= 0.2 * CATS.length ? 'smug' : 'unsure'
}

const SHOUTS: Record<Mood, string> = {
  waiting: '',
  grading: '',
  smug: 'All dogs. Easy.',
  unsure: 'Hmm...',
  proud: 'Woof!',
}

/**
 * Professor Woof marking the fixed exam with the given brain, one card at a time,
 * next to the practice pile he learned from. A new brain sits the exam once the last one is marked.
 */
export default function SorterView({
  weights,
  settings,
}: {
  weights: Float64Array | null
  settings: Record<string, number>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(weights)
  const pile = useRef(settings)
  useEffect(() => {
    latest.current = weights
    pile.current = settings
  }, [weights, settings])

  useEffect(() => {
    const element = canvas.current!
    const ctx = element.getContext('2d')!
    let brain: Float64Array | null = null
    let answers: boolean[] = []
    let startedAt = 0
    let frame = 0

    function animate(now: number) {
      // Take a newer brain once the last exam is marked and has rested.
      const done =
        brain && now >= startedAt + CARDS.length * GRADE_MS + PAUSE_MS
      if (latest.current !== brain && (!brain || done || CALM)) {
        brain = latest.current
        answers = brain ? CARDS.map((card) => saysCat(brain!, card)) : []
        startedAt = now
      }

      // Cards marked so far, and when each was stamped.
      const marked = CALM
        ? answers.length
        : Math.min(answers.length, Math.floor((now - startedAt) / GRADE_MS))
      const shown = CARDS.map((_, i) => (i < marked ? answers[i] : null))
      const stampedAt = CARDS.map((_, i) => startedAt + (i + 1) * GRADE_MS)

      let mood: Mood = 'waiting'
      let shout = ''
      if (brain && marked < answers.length) {
        mood = 'grading'
        if (marked > 0) shout = answers[marked - 1] ? 'Cat!' : 'Dog!'
      } else if (brain) {
        mood = moodAfter(answers)
        shout = SHOUTS[mood]
      }

      // Match the canvas to its size on screen, so it stays crisp on high-DPI screens.
      const layout = layoutFor(element.clientWidth < NARROW)
      const width = Math.round(element.clientWidth * devicePixelRatio)
      const height = Math.round((width * layout.height) / layout.width)
      if (element.width !== width || element.height !== height) {
        element.width = width
        element.height = height
      }
      draw(
        ctx,
        width / layout.width,
        layout,
        pile.current,
        shown,
        stampedAt,
        mood,
        shout,
        now,
      )
      const label = describe(shown, pile.current)
      if (element.ariaLabel !== label) element.ariaLabel = label
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas ref={canvas} className={styles.canvas} role="img" />
}

/** The picture in words, for screen readers. */
function describe(
  shown: (boolean | null)[],
  settings: Record<string, number>,
): string {
  const cats = catCount(settings.pictures, settings.cats)
  const pile = `His practice pile has ${settings.pictures - cats} dogs and ${cats} cats.`
  const said = (isCat: boolean) =>
    shown.filter((answer, i) => answer !== null && CARD_IS_CAT[i] === isCat)
  const right = (isCat: boolean) =>
    said(isCat).filter((answer) => answer === isCat).length
  if (shown.every((answer) => answer === null)) {
    return `Professor Woof at his lectern beside a board of exam pictures. ${pile}`
  }
  return `Professor Woof marking his exam: ${right(false)} of ${DOGS.length} dogs right, ${right(true)} of ${CATS.length} cats right. ${pile}`
}
