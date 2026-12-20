import { useEffect, useMemo, useRef } from 'react'
import { WIN_EXAM } from '../../levels/curveTrainer'
import { forward } from '../../ml/network'
import {
  examPoints,
  layerSizes,
  practicePoints,
  shareRight,
  TOLERANCE,
  trueCurve,
} from '../../sim/curve'
import styles from './CurveView.module.css'

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches

// The canvas in board units: the graph on the left, the character on the right.
const WIDTH = 32
const HEIGHT = 18
const PLOT_LEFT = 1.2
const PLOT_WIDTH = 21.6 // x from -1 to 1
const PLOT_MIDDLE = 9 // y = 0
const Y_SCALE = 7.4 // board units per 1 of y
const CHARACTER_X = 27.4

// The network's curve is drawn through this many points.
const SAMPLE_XS = Array.from({ length: 121 }, (_, i) => -1 + i / 60)
const TRAIL = 6 // how many earlier curves stay on the board, fading
const BOUNCY = 0.1 // curves jumping more than this between pictures count as bouncing
const TWEEN_MS = 120

const CHALK = '#f3f1e7'
const AI = '#fac775' // the AI's curve, in the main accent colour
const GOOD = '#5dcaa5'
const BAD = '#f08a7a'
const INK = '#1f2937'

const boardX = (x: number) => PLOT_LEFT + ((x + 1) / 2) * PLOT_WIDTH
const boardY = (y: number) => PLOT_MIDDLE - y * Y_SCALE

type Mood =
  | 'waiting'
  | 'wired'
  | 'sleepy'
  | 'happy'
  | 'trying'
  | 'smug'
  | 'crushed'
  | 'proud'

/** The network's answer at every SAMPLE_XS. */
function curveOf(weights: Float64Array, sizes: number[]): number[] {
  return SAMPLE_XS.map((x) => forward(weights, sizes, [x])[0])
}

/** How far the curve moved, on average, between the last few pictures. */
function bounceOf(trail: { ys: number[] }[]): number {
  let total = 0
  let pairs = 0
  for (let i = Math.max(1, trail.length - 3); i < trail.length; i++) {
    const before = trail[i - 1].ys
    trail[i].ys.forEach(
      (y, j) => (total += Math.abs(y - before[j]) / before.length),
    )
    pairs++
  }
  return pairs ? total / pairs : 0
}

function line(ctx: CanvasRenderingContext2D, ys: number[]) {
  ctx.beginPath()
  ys.forEach((y, i) => {
    const x = boardX(SAMPLE_XS[i])
    // Keep wild curves on the board.
    const by = boardY(Math.max(-1.15, Math.min(1.15, y)))
    if (i) ctx.lineTo(x, by)
    else ctx.moveTo(x, by)
  })
  ctx.stroke()
}

function drawBoard(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#1e2b27' // chalkboard
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  ctx.fillStyle = 'rgb(255 255 255 / 3%)' // a lighter patch where the graph is
  ctx.beginPath()
  ctx.roundRect(0.4, 0.4, PLOT_WIDTH + 1.6, HEIGHT - 0.8, 0.5)
  ctx.fill()

  // Faint grid, and the x axis a little brighter.
  ctx.lineWidth = 0.04
  ctx.strokeStyle = 'rgb(255 255 255 / 7%)'
  ctx.beginPath()
  for (let x = -1; x <= 1.001; x += 0.25) {
    ctx.moveTo(boardX(x), boardY(1.1))
    ctx.lineTo(boardX(x), boardY(-1.1))
  }
  for (let y = -1; y <= 1.001; y += 0.5) {
    ctx.moveTo(boardX(-1), boardY(y))
    ctx.lineTo(boardX(1), boardY(y))
  }
  ctx.stroke()
  ctx.strokeStyle = 'rgb(255 255 255 / 18%)'
  ctx.beginPath()
  ctx.moveTo(boardX(-1), boardY(0))
  ctx.lineTo(boardX(1), boardY(0))
  ctx.stroke()

  // Chalk tray along the bottom.
  ctx.fillStyle = '#6b5236'
  ctx.fillRect(0, HEIGHT - 0.35, WIDTH, 0.35)
}

/** The exam: the band that counts as right around the true curve, and its points, green if right. */
function drawExam(ctx: CanvasRenderingContext2D, aiAt: number[] | null) {
  const xs = SAMPLE_XS
  ctx.fillStyle = 'rgb(126 200 227 / 10%)'
  ctx.beginPath()
  xs.forEach((x, i) => {
    const y = boardY(trueCurve(x) + TOLERANCE)
    if (i) ctx.lineTo(boardX(x), y)
    else ctx.moveTo(boardX(x), y)
  })
  for (let i = xs.length - 1; i >= 0; i--) {
    ctx.lineTo(boardX(xs[i]), boardY(trueCurve(xs[i]) - TOLERANCE))
  }
  ctx.fill()

  const exam = examPoints()
  exam.xs.forEach((x, i) => {
    const right = aiAt && Math.abs(aiAt[i] - exam.ys[i]) < TOLERANCE
    ctx.fillStyle = aiAt === null ? '#7ec8e3' : right ? GOOD : BAD
    ctx.beginPath()
    ctx.arc(boardX(x), boardY(exam.ys[i]), 0.2, 0, 2 * Math.PI)
    ctx.fill()
  })
}

/** Practice points as chalk dots. With noise, a thin line shows how far each one is off the true curve. */
function drawPractice(
  ctx: CanvasRenderingContext2D,
  xs: number[],
  ys: number[],
) {
  ctx.strokeStyle = 'rgb(243 241 231 / 40%)'
  ctx.lineWidth = 0.06
  ctx.setLineDash([0.12, 0.12])
  ctx.beginPath()
  xs.forEach((x, i) => {
    ctx.moveTo(boardX(x), boardY(ys[i]))
    ctx.lineTo(boardX(x), boardY(trueCurve(x)))
  })
  ctx.stroke()
  ctx.setLineDash([])
  xs.forEach((x, i) => {
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.arc(boardX(x), boardY(ys[i]), 0.36, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = CHALK
    ctx.beginPath()
    ctx.arc(boardX(x), boardY(ys[i]), 0.27, 0, 2 * Math.PI)
    ctx.fill()
  })
}

/** A short word over the character's head. */
function drawShout(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  colour: string,
) {
  ctx.font = '800 0.95px ui-rounded, system-ui, sans-serif'
  const width = ctx.measureText(text).width + 1.1
  const x = Math.min(WIDTH - width - 0.3, CHARACTER_X - width / 2)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(x, y, width, 1.5, 0.5)
  ctx.fill()
  ctx.fillStyle = colour
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x + width / 2, y + 0.8)
}

/** Two eyes at (±gap, y) around x, drawn for the mood. */
function drawEyes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  gap: number,
  mood: Mood,
  now: number,
) {
  ctx.lineCap = 'round'
  ctx.lineWidth = 0.15
  ctx.strokeStyle = INK
  for (const side of [-1, 1]) {
    const ex = x + side * gap
    ctx.beginPath()
    if (mood === 'happy' || mood === 'proud') {
      ctx.arc(ex, y + 0.15, 0.32, Math.PI * 1.15, Math.PI * 1.85) // ^ ^
      ctx.stroke()
    } else if (mood === 'sleepy') {
      ctx.moveTo(ex - 0.3, y + 0.05) // shut, drooping
      ctx.quadraticCurveTo(ex, y + 0.3, ex + 0.3, y + 0.05)
      ctx.stroke()
    } else if (mood === 'wired' || mood === 'crushed') {
      // Wide white eyes, tiny pupils. Wired pupils dart about.
      ctx.fillStyle = '#fff'
      ctx.arc(ex, y, 0.44, 0, 2 * Math.PI)
      ctx.fill()
      ctx.stroke()
      const dart = mood === 'wired' && !CALM ? 0.14 : 0
      ctx.fillStyle = INK
      ctx.beginPath()
      ctx.arc(
        ex + dart * Math.sin(now / 37 + side),
        y + dart * Math.cos(now / 53),
        0.11,
        0,
        2 * Math.PI,
      )
      ctx.fill()
    } else if (mood === 'smug') {
      // Half-shut, looking down at the practice sheet.
      ctx.fillStyle = INK
      ctx.arc(ex - 0.1, y + 0.08, 0.2, 0, 2 * Math.PI)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(ex - 0.38, y - 0.08)
      ctx.lineTo(ex + 0.38, y - 0.08)
      ctx.stroke()
    } else {
      // Ordinary eyes, looking left at the board.
      ctx.fillStyle = INK
      ctx.arc(ex - 0.08, y, 0.22, 0, 2 * Math.PI)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(ex - 0.14, y - 0.08, 0.07, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
}

/** A mouth at (x, y) for the mood. */
function drawMouth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mood: Mood,
) {
  ctx.strokeStyle = INK
  ctx.lineWidth = 0.15
  ctx.lineCap = 'round'
  ctx.beginPath()
  if (mood === 'wired' || mood === 'crushed') {
    // A wobbly line.
    ctx.moveTo(x - 0.6, y)
    for (let i = 1; i <= 6; i++) {
      ctx.lineTo(x - 0.6 + i * 0.2, y + (i % 2 ? -0.13 : 0.13))
    }
  } else if (mood === 'smug') {
    ctx.moveTo(x - 0.45, y + 0.05) // a lopsided smirk
    ctx.quadraticCurveTo(x + 0.1, y + 0.25, x + 0.5, y - 0.2)
  } else if (mood === 'sleepy') {
    ctx.arc(x, y + 0.05, 0.15, 0, 2 * Math.PI) // a small yawn
  } else {
    const big = mood === 'happy' || mood === 'proud' ? 0.5 : 0.3
    ctx.arc(x, y - big * 0.4, big, 0.35, Math.PI - 0.35)
  }
  ctx.stroke()
}

/** Espresso: a cup of coffee with a face. The more cups it drank, the more steam. */
function drawEspresso(
  ctx: CanvasRenderingContext2D,
  mood: Mood,
  coffee: number,
  now: number,
) {
  const shake = mood === 'wired' && !CALM
  const x = CHARACTER_X + (shake ? 0.18 * Math.sin(now / 23) : 0)
  const y = shake ? 0.1 * Math.cos(now / 31) : 0

  // Steam: one wisp for every few cups, wild when wired.
  ctx.strokeStyle = 'rgb(255 255 255 / 35%)'
  ctx.lineWidth = 0.2
  ctx.lineCap = 'round'
  const wisps = Math.max(1, Math.round(coffee / 2.5))
  for (let i = 0; i < wisps; i++) {
    const wx = x - 1.2 + (2.4 * (i + 0.5)) / wisps
    const swing = mood === 'wired' ? 0.6 : 0.3
    const phase = CALM ? i : now / 300 + i
    ctx.beginPath()
    for (let s = 0; s <= 8; s++) {
      const sy = y + 9.2 - s * 0.45
      const sx = wx + swing * Math.sin(phase + s * 0.9)
      if (s) ctx.lineTo(sx, sy)
      else ctx.moveTo(sx, sy)
    }
    ctx.stroke()
  }

  // Saucer, then the cup and its handle.
  ctx.fillStyle = 'rgb(0 0 0 / 30%)'
  ctx.beginPath()
  ctx.ellipse(CHARACTER_X + 0.2, 16.3, 3.4, 0.6, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#d9d4c7'
  ctx.beginPath()
  ctx.ellipse(CHARACTER_X, 15.9, 3.3, 0.65, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#efe9dc'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.arc(x + 2.35, y + 12.4, 0.95, -Math.PI / 2, Math.PI / 2)
  ctx.stroke()
  ctx.fillStyle = '#efe9dc'
  ctx.beginPath()
  ctx.moveTo(x - 2.5, y + 10.2)
  ctx.lineTo(x + 2.5, y + 10.2)
  ctx.lineTo(x + 1.9, y + 15.1)
  ctx.quadraticCurveTo(x, y + 16, x - 1.9, y + 15.1)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#5b3418' // coffee, with a paler crema ring
  ctx.beginPath()
  ctx.ellipse(x, y + 10.2, 2.5, 0.55, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#a5703f'
  ctx.lineWidth = 0.12
  ctx.beginPath()
  ctx.ellipse(x, y + 10.2, 1.9, 0.35, 0, 0, 2 * Math.PI)
  ctx.stroke()

  drawEyes(ctx, x, y + 12.1, 0.85, mood, now)
  drawMouth(ctx, x, y + 13.5, mood)
  if (mood === 'happy') {
    ctx.fillStyle = 'rgb(240 138 122 / 45%)' // blush
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(x + side * 1.45, y + 13, 0.35, 0.2, 0, 0, 2 * Math.PI)
      ctx.fill()
    }
  }

  if (mood === 'wired') drawShout(ctx, 'Bzzzt!', 4.6, BAD)
  else if (mood === 'sleepy') drawShout(ctx, 'zzz...', 4.6, '#6b7280')
  else if (mood === 'happy') drawShout(ctx, 'Smooth!', 4.6, '#15803d')
}

/** Crammer: a round student in big glasses and a graduation cap. */
function drawCrammer(ctx: CanvasRenderingContext2D, mood: Mood, now: number) {
  const x = CHARACTER_X
  const bob =
    mood === 'proud' && !CALM ? 0.25 * Math.abs(Math.sin(now / 200)) : 0
  const y = -bob

  ctx.fillStyle = 'rgb(0 0 0 / 30%)'
  ctx.beginPath()
  ctx.ellipse(x + 0.2, 16.3, 2.8, 0.5, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#a9b8f0' // body
  ctx.beginPath()
  ctx.ellipse(x, y + 13.2, 2.7, 2.9, 0, 0, 2 * Math.PI)
  ctx.fill()

  // Graduation cap: a flat board on a band, with a tassel.
  ctx.fillStyle = '#2b2d42'
  ctx.beginPath()
  ctx.roundRect(x - 1.4, y + 9.6, 2.8, 0.9, 0.2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x - 2.8, y + 9.6)
  ctx.lineTo(x, y + 8.5)
  ctx.lineTo(x + 2.8, y + 9.6)
  ctx.lineTo(x, y + 10.4)
  ctx.closePath()
  ctx.fill()
  const swing = CALM ? 0 : 0.2 * Math.sin(now / 400)
  ctx.strokeStyle = '#fac775'
  ctx.lineWidth = 0.12
  ctx.beginPath()
  ctx.moveTo(x, y + 9.4)
  ctx.lineTo(x + 2 + swing, y + 9.8)
  ctx.lineTo(x + 2.1 + swing, y + 11)
  ctx.stroke()

  // Big round glasses, then the eyes behind them.
  drawEyes(ctx, x, y + 12.5, 0.95, mood, now)
  ctx.strokeStyle = '#2b2d42'
  ctx.lineWidth = 0.14
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(x + side * 0.95, y + 12.5, 0.75, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(x - 0.2, y + 12.4)
  ctx.lineTo(x + 0.2, y + 12.4)
  ctx.stroke()
  drawMouth(ctx, x, y + 14.4, mood)

  if (mood === 'crushed') {
    ctx.fillStyle = '#7ec8e3' // a drop of sweat
    ctx.beginPath()
    ctx.moveTo(x + 2.3, y + 10.9)
    ctx.quadraticCurveTo(x + 2.75, y + 11.7, x + 2.3, y + 11.9)
    ctx.quadraticCurveTo(x + 1.85, y + 11.7, x + 2.3, y + 10.9)
    ctx.fill()
  }
}

/** What the character feels, from what the board shows. */
function moodOf(
  crammer: boolean,
  hasBrain: boolean,
  practice: number,
  exam: number,
  bounce: number,
  coffee: number,
  now: number,
): Mood {
  if (!hasBrain) return 'waiting'
  if (crammer) {
    if (exam >= WIN_EXAM) return 'proud'
    if (practice < 1) return 'trying'
    // Practice is perfect and the exam is not: brag, then see the exam. Over and over.
    if (CALM) return 'crushed'
    return Math.floor(now / 1800) % 2 ? 'crushed' : 'smug'
  }
  if (exam >= WIN_EXAM) return 'happy'
  if (bounce > BOUNCY) return 'wired'
  if (coffee <= 1) return 'sleepy'
  return 'trying'
}

/**
 * The curve world: practice dots, the exam, and the AI's curve on a chalkboard, with the
 * level's character beside it. Earlier curves stay on the board, fading, so a curve
 * that never settles shows up as a scribble and a steady one as a single line.
 */
export default function CurveView({
  weights,
  settings,
}: {
  weights: Float64Array | null
  settings: Record<string, number>
}) {
  // The curve world has two characters. Crammer is the one with noisy practice points.
  const crammer = settings.noise > 0
  const sizes = useMemo(() => layerSizes(settings.neurons), [settings.neurons])
  const practice = useMemo(
    () => practicePoints(settings.points, settings.noise),
    [settings.points, settings.noise],
  )
  const exam = useMemo(() => examPoints(), [])
  const practiceRight = weights
    ? shareRight(weights, sizes, practice.xs, practice.ys)
    : 0
  const examRight = weights ? shareRight(weights, sizes, exam.xs, exam.ys) : 0

  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef({
    // Each curve drawn so far: its brain, its y at SAMPLE_XS, and its answers to the exam.
    trail: [] as { weights: Float64Array; ys: number[]; examAt: number[] }[],
    from: null as number[] | null, // the curve the tween starts from
    since: 0,
    settings,
    practice,
    practiceRight,
    examRight,
    hasBrain: false,
  })

  useEffect(() => {
    const s = scene.current
    s.settings = settings
    s.practice = practice
    s.practiceRight = practiceRight
    s.examRight = examRight
    s.hasBrain = weights !== null
    if (weights === null) {
      s.trail = []
      return
    }
    // The best brain shown after training is one already on the board: just bring it forward.
    const known = s.trail.find((curve) => curve.weights === weights)
    const curve = known ?? {
      weights,
      ys: curveOf(weights, sizes),
      examAt: exam.xs.map((x) => forward(weights, sizes, [x])[0]),
    }
    s.from = s.trail.at(-1)?.ys ?? null
    s.since = performance.now()
    s.trail = [...s.trail.filter((c) => c !== known), curve].slice(-TRAIL)
  }, [weights, settings, sizes, practice, exam, practiceRight, examRight])

  useEffect(() => {
    const element = canvas.current!
    const ctx = element.getContext('2d')!
    let frame = 0

    function animate(now: number) {
      const s = scene.current
      // Match the canvas to its size on screen, so it stays crisp on high-DPI screens.
      const width = Math.round(element.clientWidth * devicePixelRatio)
      if (element.width !== width) {
        element.width = width
        element.height = Math.round((width * HEIGHT) / WIDTH)
      }
      ctx.setTransform(width / WIDTH, 0, 0, width / WIDTH, 0, 0)
      drawBoard(ctx)

      const shown = s.trail.at(-1)
      drawExam(ctx, shown?.examAt ?? null)

      // Earlier curves, fading. Then the newest, sliding in from the one before.
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      s.trail.slice(0, -1).forEach((curve, i, all) => {
        ctx.strokeStyle = `rgb(250 199 117 / ${(0.12 + (0.35 * (i + 1)) / all.length).toFixed(2)})`
        ctx.lineWidth = 0.1
        line(ctx, curve.ys)
      })
      let bounce = 0
      if (shown) {
        const t = CALM ? 1 : Math.min(1, (now - s.since) / TWEEN_MS)
        const ys = s.from
          ? shown.ys.map((y, i) => s.from![i] + t * (y - s.from![i]))
          : shown.ys
        ctx.strokeStyle = INK
        ctx.lineWidth = 0.42
        line(ctx, ys)
        ctx.strokeStyle = AI
        ctx.lineWidth = 0.24
        line(ctx, ys)
        bounce = bounceOf(s.trail)
      }
      drawPractice(ctx, s.practice.xs, s.practice.ys) // on top, so the curve never hides them

      const mood = moodOf(
        crammer,
        s.hasBrain,
        s.practiceRight,
        s.examRight,
        bounce,
        s.settings.coffee,
        now,
      )
      if (crammer) {
        drawCrammer(ctx, mood, now)
        if (mood === 'smug') drawShout(ctx, 'Practice: 100%!', 4.6, '#15803d')
        if (mood === 'crushed') {
          drawShout(
            ctx,
            `Exam: ${Math.round(s.examRight * 100)}%?!`,
            4.6,
            '#b91c1c',
          )
        }
        if (mood === 'proud') drawShout(ctx, 'Exam passed!', 4.6, '#15803d')
      } else {
        drawEspresso(ctx, mood, s.settings.coffee, now)
      }
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [crammer])

  const practiceCount = practice.xs.length
  return (
    <div>
      <canvas
        ref={canvas}
        className={styles.canvas}
        role="img"
        aria-label={`A chalkboard with ${practiceCount} practice dots, the exam points on the true curve, and the AI's curve. ${crammer ? 'Crammer' : 'Espresso'} stands beside it.`}
      />
      <div className={styles.legend}>
        <span>
          <i className={styles.practiceKey} /> Practice dots
        </span>
        <span>
          <i className={styles.examKey} /> Exam: the real test
        </span>
        <span>
          <i className={styles.aiKey} /> AI's curve
        </span>
      </div>
      <div className={styles.scores}>
        <span>
          Practice{' '}
          <b>
            {weights ? Math.round(practiceRight * practiceCount) : '–'}/
            {practiceCount}
          </b>
        </span>
        <span>
          Exam{' '}
          <b
            className={
              weights && examRight >= WIN_EXAM ? styles.good : styles.bad
            }
          >
            {weights ? Math.round(examRight * exam.xs.length) : '–'}/
            {exam.xs.length}
          </b>
          <span className={styles.passMark}>
            {Math.ceil(WIN_EXAM * exam.xs.length)} to pass
          </span>
        </span>
      </div>
    </div>
  )
}
