import { forward } from '../ml/network'

/**
 * The gym Airball shoots in.
 *
 * Plain numbers only, so this ports from Python number for number.
 * The gym is seen from the side, in metres. x runs left to right, y runs up from the floor.
 * Airball stands on the left and shoots at the hoop on the right.
 */

export const LAYER_SIZES = [1, 8, 2]

export const HOOP_X = 9 // centre of the ring
export const HOOP_Y = 3.05 // height of the ring
export const RING_RADIUS = 0.23
export const BALL_RADIUS = 0.12
export const BOARD_X = HOOP_X + 0.38 // front face of the backboard
export const BOARD_BOTTOM = HOOP_Y - 0.15
export const BOARD_TOP = HOOP_Y + 0.9
export const HAND_HEIGHT = 1.6 // where Airball lets go of the ball
const BOUNCE = 0.6 // share of speed kept after hitting the rim or the board

export const NEAREST = 1.5 // practice spots run from this far from the hoop...
export const FARTHEST = 7.5 // ...to this far
export const SHOTS = 3 // shots in one attempt, all from the same spot
export const MADE_TO_PASS = 1 // an attempt succeeds when at least this many go in

const LOWEST_ANGLE = 0.2 // radians above flat, when the brain's angle output is -1
const ANGLE_RANGE = 1 // how much steeper the angle gets as that output goes from -1 to 1
const SLOWEST = 2 // metres per second, when the brain's power output is -1
const FASTEST = 20 // metres per second, when it is 1
const WOBBLE = 0.02 // no two shots are the same: each one's speed is off by up to this share

export const CLOSE_RANGE = 6 // coming down farther than this from the ring's centre earns no "close" points

const GRAVITY = 9.8
export const TIME_STEP = 0.01
const MAX_STEPS = 400 // 4 seconds, longer than any shot

export const EXAM_SEED = 2026 // every player's Test uses the same spots
export const EXAM_STARTS = 5

export interface Spot {
  distance: number // from the hoop, in metres
  wobbles: number[] // one number from -1 to 1 per shot: how far off its speed comes out
}

export interface Shot {
  path: number[][] // where the ball was each tick, as [x, y]
  made: boolean // went down through the ring
  miss: number // where it first came down past the ring's height, from the ring's centre: below 0 is short
  touched: boolean // hit the rim or the backboard
}

/** Where one attempt shoots from, and how each of its shots will wobble. */
export function newSpot(random: () => number): Spot {
  const distance = NEAREST + random() * (FARTHEST - NEAREST)
  const wobbles: number[] = []
  for (let i = 0; i < SHOTS; i++) wobbles.push(random() * 2 - 1)
  return { distance, wobbles }
}

/** If the ball overlaps a point (a rim edge), push it out and bounce it off. Returns the new state. */
function bounceOffPoint(
  x: number,
  y: number,
  vx: number,
  vy: number,
  pointX: number,
  pointY: number,
): [number, number, number, number, boolean] {
  const awayX = x - pointX
  const awayY = y - pointY
  const gap = Math.sqrt(awayX * awayX + awayY * awayY)
  if (gap >= BALL_RADIUS || gap === 0) return [x, y, vx, vy, false]
  // The direction from the rim edge to the ball's centre.
  const nx = awayX / gap
  const ny = awayY / gap
  // Push the ball out so it just touches.
  x = pointX + nx * BALL_RADIUS
  y = pointY + ny * BALL_RADIUS
  // Flip the part of the velocity that points into the rim, and lose some speed.
  const toward = vx * nx + vy * ny
  if (toward < 0) {
    vx = (vx - 2 * toward * nx) * BOUNCE
    vy = (vy - 2 * toward * ny) * BOUNCE
  }
  return [x, y, vx, vy, true]
}

/** Flies one shot from `distance` metres in front of the hoop. */
export function shoot(distance: number, angle: number, speed: number): Shot {
  let x = HOOP_X - distance
  let y = HAND_HEIGHT
  let vx = speed * Math.cos(angle)
  let vy = speed * Math.sin(angle)
  const path = [[x, y]]
  let miss = -CLOSE_RANGE // a shot that never gets as high as the ring counts as far short
  let cameDown = false
  let touched = false
  let made = false

  for (let step = 0; step < MAX_STEPS; step++) {
    // Gravity slows the rise and speeds the fall, then the ball moves.
    vy -= GRAVITY * TIME_STEP
    const beforeX = x
    const beforeY = y
    x += vx * TIME_STEP
    y += vy * TIME_STEP

    // The two edges of the ring, seen from the side, are two points.
    for (const edgeX of [HOOP_X - RING_RADIUS, HOOP_X + RING_RADIUS]) {
      let hit: boolean
      ;[x, y, vx, vy, hit] = bounceOffPoint(x, y, vx, vy, edgeX, HOOP_Y)
      touched = touched || hit
    }

    // The backboard: a flat wall the ball bounces straight back from, if it reached the front face this tick.
    if (
      beforeX + BALL_RADIUS <= BOARD_X &&
      BOARD_X < x + BALL_RADIUS &&
      BOARD_BOTTOM < y &&
      y < BOARD_TOP
    ) {
      x = BOARD_X - BALL_RADIUS
      vx = -vx * BOUNCE
      touched = true
    }

    // Coming down past the ring's height. Between the ring's two edges, that is a basket.
    if (beforeY >= HOOP_Y && HOOP_Y > y) {
      if (!cameDown) {
        cameDown = true
        miss = Math.max(-CLOSE_RANGE, Math.min(CLOSE_RANGE, x - HOOP_X))
      }
      if (Math.abs(x - HOOP_X) < RING_RADIUS) made = true
    }

    path.push([x, y])
    if (made || y < BALL_RADIUS) break
  }

  return { path, made, miss, touched }
}

/** The brain picks a launch angle and speed from the one thing it senses: how far away the hoop is. */
export function aim(weights: Float64Array, distance: number): [number, number] {
  // The distance, moved and scaled to run from -1 (nearest spot) to 1 (farthest).
  const middle = (NEAREST + FARTHEST) / 2
  const half = (FARTHEST - NEAREST) / 2
  const [angleOut, powerOut] = forward(weights, LAYER_SIZES, [
    (distance - middle) / half,
  ])
  // Each output runs from -1 to 1. Turn them into an angle and a speed.
  const angle = LOWEST_ANGLE + (ANGLE_RANGE * (1 + angleOut)) / 2
  const speed = SLOWEST + ((FASTEST - SLOWEST) * (1 + powerOut)) / 2
  return [angle, speed]
}

/** All the shots of one attempt. The brain aims once, then each shot wobbles a little. */
export function shootAttempt(weights: Float64Array, spot: Spot): Shot[] {
  const [angle, speed] = aim(weights, spot.distance)
  return spot.wobbles.map((wobble) =>
    shoot(spot.distance, angle, speed * (1 + WOBBLE * wobble)),
  )
}

/** What one shot did, by name. The score is these times the player's settings. */
export function amounts(shot: Shot): Record<string, number> {
  return {
    score: shot.made ? 1 : 0,
    close: Math.max(0, 1 - Math.abs(shot.miss) / CLOSE_RANGE),
    airball: shot.made || shot.touched ? 0 : 1,
  }
}
