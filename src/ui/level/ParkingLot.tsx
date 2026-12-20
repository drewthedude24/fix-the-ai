import { useEffect, useRef } from 'react'
import { forward } from '../../ml/network'
import { makeRandom } from '../../ml/rng'
import {
  BODY_RADIUS,
  CIRCLE_GAP,
  CONE_RADIUS,
  CONES,
  LAYER_SIZES,
  LOT_HEIGHT,
  LOT_WIDTH,
  newCar,
  PARKED_CAR,
  senses,
  SPOT_HALF_LENGTH,
  SPOT_HALF_WIDTH,
  SPOT_X,
  SPOT_Y,
  STEPS_PER_ATTEMPT,
  step,
  type Car,
} from '../../sim/parkingLot'
import styles from './ParkingLot.module.css'

const PIXELS_PER_UNIT = 20
const PAUSE_MS = 500

function draw(ctx: CanvasRenderingContext2D, car: Car) {
  ctx.setTransform(PIXELS_PER_UNIT, 0, 0, PIXELS_PER_UNIT, 0, 0) // draw in world units
  ctx.fillStyle = '#3a3a3a'
  ctx.fillRect(0, 0, LOT_WIDTH, LOT_HEIGHT)

  ctx.strokeStyle = '#eee'
  ctx.lineWidth = 0.15
  ctx.beginPath()
  for (const y of [SPOT_Y - SPOT_HALF_WIDTH, SPOT_Y + SPOT_HALF_WIDTH]) {
    ctx.moveTo(SPOT_X - SPOT_HALF_LENGTH, y)
    ctx.lineTo(SPOT_X + SPOT_HALF_LENGTH, y)
  }
  ctx.stroke()

  const [left, top, right, bottom] = PARKED_CAR
  ctx.fillStyle = '#4a7fd4'
  ctx.beginPath()
  ctx.roundRect(left, top, right - left, bottom - top, 0.6)
  ctx.fill()

  ctx.fillStyle = '#f08a24'
  for (const [x, y] of CONES) {
    ctx.beginPath()
    ctx.arc(x, y, CONE_RADIUS, 0, 2 * Math.PI)
    ctx.fill()
  }

  // Spinny: one rounded shape around the 3 circles, drawn pointing right, then turned.
  const half = CIRCLE_GAP + BODY_RADIUS
  ctx.translate(car.x, car.y)
  ctx.rotate(car.angle)
  ctx.fillStyle = car.crashed ? '#e05555' : '#fac775'
  ctx.beginPath()
  ctx.roundRect(-half, -BODY_RADIUS, 2 * half, 2 * BODY_RADIUS, BODY_RADIUS)
  ctx.fill()
  ctx.fillStyle = '#191919'
  for (const side of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(half - 0.7, side * 0.55, 0.22, 0, 2 * Math.PI)
    ctx.fill()
  }
}

/**
 * The lot, with Spinny driving the given brain over and over. With no brain, Spinny just sits at a start.
 * A new brain takes over at the start of the next attempt, so training never cuts a drive short.
 */
export default function ParkingLot({
  weights,
}: {
  weights: Float64Array | null
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(weights)
  useEffect(() => {
    latest.current = weights
  }, [weights])

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    let seed = 1
    let car = newCar(makeRandom(seed))
    let brain = latest.current
    let ticks = 0
    let pauseUntil = 0
    let frame = 0

    function animate(now: number) {
      const over = car.crashed || ticks >= STEPS_PER_ATTEMPT
      if (!brain || (over && now >= pauseUntil)) {
        brain = latest.current
      }
      if (brain && now >= pauseUntil) {
        if (over) {
          car = newCar(makeRandom(++seed))
          ticks = 0
        } else {
          const [steering, gas] = forward(brain, LAYER_SIZES, senses(car))
          step(car, steering, gas)
          ticks++
          if (car.crashed || ticks >= STEPS_PER_ATTEMPT) {
            pauseUntil = now + PAUSE_MS
          }
        }
      }
      draw(ctx, car)
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <canvas
      ref={canvas}
      className={styles.canvas}
      width={LOT_WIDTH * PIXELS_PER_UNIT}
      height={LOT_HEIGHT * PIXELS_PER_UNIT}
      aria-label="Spinny driving in the parking lot"
    />
  )
}
