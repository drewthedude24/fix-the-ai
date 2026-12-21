import { useEffect, useRef } from 'react'
import { world } from '../../levels/worlds/parking'
import { forward } from '../../ml/network'
import { makeRandom } from '../../ml/rng'
import {
  BODY_RADIUS,
  CIRCLE_GAP,
  CONE_RADIUS,
  isParked,
  LAYER_SIZES,
  LOT_HEIGHT,
  LOT_WIDTH,
  RAY_ANGLES,
  rayDistance,
  senses,
  SPOT_HALF_LENGTH,
  SPOT_HALF_WIDTH,
  STEPS_PER_ATTEMPT,
  step,
  type Car,
} from '../../sim/parkingLot'
import styles from './ParkingLot.module.css'
import type { ViewProps } from './views'

const PAUSE_MS = 700
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches

// The painted bay is wide enough for the whole car body, not just its middle line.
const BAY_HALF_WIDTH = SPOT_HALF_WIDTH + BODY_RADIUS

/** A car seen from above, pointing right (+x), centred on 0, 0. */
function drawCar(
  ctx: CanvasRenderingContext2D,
  half: number,
  halfWidth: number,
  paint: string,
  glass: string,
) {
  ctx.fillStyle = 'rgb(0 0 0 / 30%)' // shadow
  ctx.beginPath()
  ctx.roundRect(-half + 0.15, -halfWidth + 0.3, 2 * half, 2 * halfWidth, 0.8)
  ctx.fill()
  ctx.fillStyle = '#111827' // wheels
  for (const x of [-0.55, 0.55]) {
    for (const y of [-1, 1]) {
      ctx.beginPath()
      ctx.roundRect(x * half - 0.5, y * halfWidth - 0.22, 1, 0.44, 0.15)
      ctx.fill()
    }
  }
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.roundRect(-half, -halfWidth, 2 * half, 2 * halfWidth, 0.8)
  ctx.fill()
  ctx.fillStyle = glass // rear window
  ctx.beginPath()
  ctx.roundRect(
    -half * 0.78,
    -halfWidth * 0.7,
    half * 0.55,
    halfWidth * 1.4,
    0.35,
  )
  ctx.fill()
}

/** Spinny's eyes and mouth on the front of his car. */
function drawFace(ctx: CanvasRenderingContext2D, half: number, mood: string) {
  const eyeX = half * 0.42
  ctx.lineCap = 'round'
  ctx.lineWidth = 0.14
  ctx.strokeStyle = '#111827'
  for (const side of [-1, 1]) {
    const y = side * 0.5
    ctx.beginPath()
    if (mood === 'crashed') {
      // X eyes
      ctx.moveTo(eyeX - 0.22, y - 0.22)
      ctx.lineTo(eyeX + 0.22, y + 0.22)
      ctx.moveTo(eyeX - 0.22, y + 0.22)
      ctx.lineTo(eyeX + 0.22, y - 0.22)
      ctx.stroke()
    } else if (mood === 'parked') {
      // happy closed eyes, curved toward the front
      ctx.arc(eyeX - 0.1, y, 0.28, -1.2, 1.2)
      ctx.stroke()
    } else {
      ctx.fillStyle = '#fff'
      ctx.arc(eyeX, y, 0.4, 0, 2 * Math.PI)
      ctx.fill()
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      ctx.arc(eyeX + 0.16, y, 0.19, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  ctx.beginPath()
  if (mood === 'crashed') {
    ctx.arc(half * 0.8, 0, 0.18, 0, 2 * Math.PI) // "o" mouth
  } else {
    const big = mood === 'parked' ? 0.5 : 0.32
    ctx.arc(half * 0.62, 0, big, -1, 1) // smile
  }
  ctx.stroke()
}

/** A short word over Spinny's head, in world units. */
function drawShout(ctx: CanvasRenderingContext2D, car: Car, text: string) {
  ctx.font = '700 0.9px system-ui, sans-serif'
  const width = ctx.measureText(text).width + 1.2
  const x = Math.min(LOT_WIDTH - width - 0.3, Math.max(0.3, car.x - width / 2))
  const y = car.y > 4.5 ? car.y - 4 : car.y + 2.6
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.roundRect(x, y, width, 1.4, 0.5)
  ctx.fill()
  ctx.fillStyle = '#1f2937'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x + width / 2, y + 0.75)
}

/** The Test's progress in the top left corner: a tick or a cross per start played, a ring per start to come. */
function drawMarks(
  ctx: CanvasRenderingContext2D,
  results: boolean[],
  total: number,
) {
  ctx.fillStyle = 'rgb(17 24 39 / 80%)'
  ctx.beginPath()
  ctx.roundRect(0.8, 0.8, 4.2 + total * 1.5, 2, 1)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '700 0.9px system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('Test', 1.5, 1.85)
  ctx.lineWidth = 0.12
  for (let i = 0; i < total; i++) {
    const x = 4.6 + i * 1.5
    const result = results[i]
    ctx.beginPath()
    ctx.arc(x, 1.8, 0.55, 0, 2 * Math.PI)
    if (result === undefined) {
      ctx.strokeStyle = 'rgb(255 255 255 / 50%)'
      ctx.stroke()
      continue
    }
    ctx.fillStyle = result ? '#5dcaa5' : '#e8705f'
    ctx.fill()
    ctx.strokeStyle = '#111827'
    ctx.beginPath()
    if (result) {
      ctx.moveTo(x - 0.25, 1.8)
      ctx.lineTo(x - 0.05, 2.05)
      ctx.lineTo(x + 0.28, 1.55)
    } else {
      ctx.moveTo(x - 0.22, 1.58)
      ctx.lineTo(x + 0.22, 2.02)
      ctx.moveTo(x - 0.22, 2.02)
      ctx.lineTo(x + 0.22, 1.58)
    }
    ctx.stroke()
  }
}

function draw(
  ctx: CanvasRenderingContext2D,
  scale: number,
  car: Car,
  trail: number[][],
  hasBrain: boolean,
  now: number,
) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0) // draw in world units
  ctx.fillStyle = '#6ba368' // grass verge
  ctx.fillRect(0, 0, LOT_WIDTH, LOT_HEIGHT)
  ctx.fillStyle = '#4b5563' // asphalt
  ctx.beginPath()
  ctx.roundRect(0.35, 0.35, LOT_WIDTH - 0.7, LOT_HEIGHT - 0.7, 0.6)
  ctx.fill()

  // The bay: a soft glowing target, a painted outline open on the left, and a big P.
  const { spotX, spotY, parkedCar, cones } = car.lot
  const bayLeft = spotX - SPOT_HALF_LENGTH
  const bayRight = spotX + SPOT_HALF_LENGTH
  const glow = CALM ? 0.25 : 0.2 + 0.08 * Math.sin(now / 400)
  ctx.fillStyle = `rgb(93 202 165 / ${glow})`
  ctx.fillRect(
    bayLeft,
    spotY - BAY_HALF_WIDTH,
    2 * SPOT_HALF_LENGTH,
    2 * BAY_HALF_WIDTH,
  )
  ctx.strokeStyle = '#f3f4f6'
  ctx.lineWidth = 0.18
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(bayLeft, spotY - BAY_HALF_WIDTH)
  ctx.lineTo(bayRight, spotY - BAY_HALF_WIDTH)
  ctx.lineTo(bayRight, spotY + BAY_HALF_WIDTH)
  ctx.lineTo(bayLeft, spotY + BAY_HALF_WIDTH)
  ctx.stroke()
  ctx.fillStyle = 'rgb(255 255 255 / 55%)'
  ctx.font = '800 2.2px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('P', spotX + 0.8, spotY + 0.1)

  // The blue car's stall, above or below the bay, painted fainter so the bay stands out.
  const [left, top, right, bottom] = parkedCar
  const above = top < spotY
  const stallEdge = above ? top - 0.5 : bottom + 0.5
  ctx.strokeStyle = 'rgb(243 244 246 / 45%)'
  ctx.beginPath()
  ctx.moveTo(bayLeft, stallEdge)
  ctx.lineTo(bayRight, stallEdge)
  ctx.lineTo(bayRight, spotY + (above ? -1 : 1) * BAY_HALF_WIDTH)
  ctx.stroke()

  ctx.save()
  ctx.translate((left + right) / 2, (top + bottom) / 2)
  drawCar(ctx, (right - left) / 2, (bottom - top) / 2, '#85b7eb', '#185fa5')
  ctx.restore()

  for (const [x, y] of cones) {
    ctx.fillStyle = 'rgb(0 0 0 / 30%)'
    ctx.beginPath()
    ctx.arc(x + 0.12, y + 0.2, CONE_RADIUS, 0, 2 * Math.PI)
    ctx.fill()
    for (const [r, colour] of [
      [1, '#d85a30'],
      [0.65, '#fff'],
      [0.35, '#f07a45'],
    ] as const) {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.arc(x, y, CONE_RADIUS * r, 0, 2 * Math.PI)
      ctx.fill()
    }
  }

  // Tyre marks from this drive.
  ctx.strokeStyle = 'rgb(17 24 39 / 45%)'
  ctx.lineWidth = 0.3
  ctx.lineCap = 'round'
  ctx.beginPath()
  trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.stroke()

  // What Spinny's brain sees: 7 distance rays.
  if (hasBrain && !car.crashed) {
    ctx.strokeStyle = 'rgb(255 255 255 / 22%)'
    ctx.fillStyle = 'rgb(255 255 255 / 50%)'
    ctx.lineWidth = 0.06
    for (const a of RAY_ANGLES) {
      const d = rayDistance(car.lot, car.x, car.y, car.angle + a)
      const x = car.x + d * Math.cos(car.angle + a)
      const y = car.y + d * Math.sin(car.angle + a)
      ctx.beginPath()
      ctx.moveTo(car.x, car.y)
      ctx.lineTo(x, y)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, y, 0.12, 0, 2 * Math.PI)
      ctx.fill()
    }
  }

  // Spinny, drawn pointing right, then turned.
  const parked = isParked(car)
  const mood = car.crashed ? 'crashed' : parked ? 'parked' : 'driving'
  const half = CIRCLE_GAP + BODY_RADIUS
  ctx.save()
  ctx.translate(car.x, car.y)
  ctx.rotate(car.angle)
  drawCar(
    ctx,
    half,
    BODY_RADIUS,
    car.crashed ? '#f08a7a' : '#fac775',
    '#854f0b',
  )
  drawFace(ctx, half, mood)
  ctx.restore()

  if (car.crashed) drawShout(ctx, car, 'Ow!')
  else if (parked) drawShout(ctx, car, 'Parked!')
}

/**
 * The lot, with Spinny driving the given brain over and over. With no brain, Spinny just sits at a start.
 * A new brain takes over at the start of the next attempt, so training never cuts a drive short.
 * While `testing`, he drives each exam start once instead, and the result of each is what he
 * actually did there, judged by `isParked` as the trainer's `exam` judges it.
 */
export default function ParkingLot({
  weights,
  settings,
  speed,
  testing,
  onTested,
}: ViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // The animation reads the newest props through these, so it never restarts.
  const latest = useRef({ weights, settings, speed, testing, onTested })
  useEffect(() => {
    latest.current = { weights, settings, speed, testing, onTested }
  }, [weights, settings, speed, testing, onTested])

  useEffect(() => {
    const element = canvas.current!
    const ctx = element.getContext('2d')!
    let seed = 1
    let car = world.newStart(makeRandom(seed), latest.current.settings)
    let trail: number[][] = []
    let brain = latest.current.weights
    let ticks = 0
    let pauseUntil = 0
    let frame = 0
    let testing = false
    let examStarts: Car[] = []
    let results: boolean[] = []
    let reported = false

    function animate(now: number) {
      // Start the Test, or go back to practice, when the screen says so.
      if (latest.current.testing !== testing) {
        testing = latest.current.testing
        examStarts = testing ? world.examStarts(latest.current.settings) : []
        results = []
        reported = false
        brain = latest.current.weights
        car = testing
          ? { ...examStarts[0] }
          : world.newStart(makeRandom(++seed), latest.current.settings)
        trail = []
        ticks = 0
        pauseUntil = 0
      }

      const over = car.crashed || ticks >= STEPS_PER_ATTEMPT
      if (!testing && (!brain || (over && now >= pauseUntil))) {
        brain = latest.current.weights
      }
      if (brain && now >= pauseUntil) {
        if (over && !testing) {
          car = world.newStart(makeRandom(++seed), latest.current.settings)
          trail = []
          ticks = 0
        } else if (over && results.length < examStarts.length) {
          car = { ...examStarts[results.length] }
          trail = []
          ticks = 0
        } else if (over && !reported) {
          // Every exam start is played. Stays put until the screen ends the Test.
          reported = true
          latest.current.onTested(results)
        } else if (!over) {
          // `speed` ticks per frame.
          for (let i = 0; i < latest.current.speed; i++) {
            const [steering, gas] = forward(brain, LAYER_SIZES, senses(car))
            step(car, steering, gas)
            trail.push([car.x, car.y])
            ticks++
            if (car.crashed || ticks >= STEPS_PER_ATTEMPT) {
              pauseUntil = now + PAUSE_MS
              if (testing) results = [...results, isParked(car)]
              break
            }
          }
        }
      }
      // Match the canvas to its size on screen, so it stays crisp on high-DPI screens.
      const width = Math.round(element.clientWidth * devicePixelRatio)
      if (element.width !== width) {
        element.width = width
        element.height = Math.round((width * LOT_HEIGHT) / LOT_WIDTH)
      }
      draw(ctx, width / LOT_WIDTH, car, trail, brain !== null, now)
      if (testing) drawMarks(ctx, results, examStarts.length)
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={canvas}
      className={styles.canvas}
      role="img"
      aria-label="Spinny the car driving in a parking lot with cones, a parked blue car and a painted parking bay"
    />
  )
}
