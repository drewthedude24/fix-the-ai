/**
 * The kitchen Cheddar the mouse runs in.
 *
 * Plain numbers only, so this ports from Python number for number.
 * The floor is seen from above. x runs left to right and y runs top to bottom.
 * Cheddar starts at his mouse hole in the left wall. A piece of cheese sits at one of 8 marked spots.
 */

import { forward } from '../ml/network'

export const LAYER_SIZES = [7, 10, 10, 2]

export const FLOOR_WIDTH = 30
export const FLOOR_HEIGHT = 16
export const HOLE_X = 1.2 // where Cheddar starts, just out of his hole
export const HOLE_Y = 8

// Furniture he cannot run through. Circles: centre x, centre y, radius.
export const TABLE = [14.5, 8.3, 3.2]
export const CHAIRS = [
  [9.6, 8.8, 1.3],
  [18.8, 12.4, 1.3],
]
export const COUNTER = [19.5, 0, 30, 3] // the stove and sink: left, top, right, bottom

// The 8 marked spots where the cheese can be. Practice uses the first `spots` of them.
export const CHEESE_SPOTS = [
  [28.3, 13.6], // the far corner
  [23.5, 8.5],
  [8.8, 2.0],
  [12.0, 14.0],
  [16.5, 1.8],
  [5.0, 13.2],
  [28.0, 5.5],
  [22.0, 14.0],
]

export const SMELL_RANGE = 3 // the smell fades with distance: this far away it is about a third as strong
export const WHISKER_ANGLES = [-0.7, 0, 0.7] // relative to where Cheddar faces
export const WHISKER_REACH = 5
export const BODY_RADIUS = 0.5
export const CATCH_DISTANCE = 1 // this close to the cheese counts as finding it

export const MAX_SPEED = 0.35 // floor units per tick
export const MAX_TURN = 0.25 // radians per tick
export const STEPS_PER_ATTEMPT = 150
export const START_TURN = 0.6 // each attempt he leaves the hole facing up to half this either side of straight

export const EXAM_SEED = 2026 // every player's Test uses the same starts

export interface Mouse {
  x: number
  y: number
  angle: number // direction Cheddar faces, in radians
  cheeseX: number
  cheeseY: number
  found: boolean
  closest: number // nearest he has been to the cheese
  bumps: number
  ticks: number
}

/** Cheddar just out of his hole, facing roughly into the room. */
export function mouseAtHole(
  random: () => number,
  cheeseX: number,
  cheeseY: number,
): Mouse {
  const angle = (random() - 0.5) * START_TURN
  return {
    x: HOLE_X,
    y: HOLE_Y,
    angle,
    cheeseX,
    cheeseY,
    found: false,
    closest: 99,
    bumps: 0,
    ticks: 0,
  }
}

const CIRCLES = [TABLE, ...CHAIRS]

/** How far a whisker from (x, y) reaches before touching a wall or furniture. Never more than WHISKER_REACH. */
export function whiskerDistance(x: number, y: number, angle: number): number {
  // Direction of the whisker. A tiny number instead of 0 avoids dividing by zero.
  const dx = Math.cos(angle) || 1e-9
  const dy = Math.sin(angle) || 1e-9
  let nearest = WHISKER_REACH

  // Walls.
  const toXWall = dx > 0 ? (FLOOR_WIDTH - x) / dx : -x / dx
  const toYWall = dy > 0 ? (FLOOR_HEIGHT - y) / dy : -y / dy
  nearest = Math.min(nearest, toXWall, toYWall)

  // The counter: a box. Find when the whisker is inside the box's x range and y range.
  const [left, top, right, bottom] = COUNTER
  const xA = (left - x) / dx
  const xB = (right - x) / dx
  const yA = (top - y) / dy
  const yB = (bottom - y) / dy
  const enters = Math.max(Math.min(xA, xB), Math.min(yA, yB), 0)
  const leaves = Math.min(Math.max(xA, xB), Math.max(yA, yB))
  if (enters <= leaves && enters < nearest) {
    nearest = enters
  }

  // Table and chairs: circles. Solve for where the whisker first touches each one.
  for (const [cx, cy, radius] of CIRCLES) {
    const toX = cx - x
    const toY = cy - y
    const along = toX * dx + toY * dy // how far along the whisker the circle's centre is
    const gap = along * along - (toX ** 2 + toY ** 2 - radius ** 2)
    if (gap >= 0) {
      const touch = along - Math.sqrt(gap)
      if (0 < touch && touch < nearest) {
        nearest = touch
      }
    }
  }

  return nearest
}

/** True if a mouse centred at (x, y) would overlap a wall or furniture. */
export function blocked(x: number, y: number): boolean {
  if (x < BODY_RADIUS || x > FLOOR_WIDTH - BODY_RADIUS) return true
  if (y < BODY_RADIUS || y > FLOOR_HEIGHT - BODY_RADIUS) return true
  const [left, top, right, bottom] = COUNTER
  const gapX = Math.max(left, Math.min(x, right)) - x
  const gapY = Math.max(top, Math.min(y, bottom)) - y
  if (gapX ** 2 + gapY ** 2 < BODY_RADIUS ** 2) return true
  for (const [cx, cy, radius] of CIRCLES) {
    if ((cx - x) ** 2 + (cy - y) ** 2 < (radius + BODY_RADIUS) ** 2) {
      return true
    }
  }
  return false
}

export function distanceToCheese(mouse: Mouse): number {
  return Math.hypot(mouse.cheeseX - mouse.x, mouse.cheeseY - mouse.y)
}

/** The 7 numbers Cheddar's brain sees: 3 whiskers, the smell of the cheese, and where he is. */
export function senses(mouse: Mouse): number[] {
  const numbers = WHISKER_ANGLES.map(
    (a) => whiskerDistance(mouse.x, mouse.y, mouse.angle + a) / WHISKER_REACH,
  )

  // Smell: which way the cheese is, relative to where he faces. Strong up close, faint far away.
  const cos = Math.cos(mouse.angle)
  const sin = Math.sin(mouse.angle)
  const toX = mouse.cheeseX - mouse.x
  const toY = mouse.cheeseY - mouse.y
  const distance = Math.hypot(toX, toY) || 1e-9
  const strength = Math.exp(-distance / SMELL_RANGE) / distance // divided by distance to make a direction
  numbers.push((toX * cos + toY * sin) * strength) // cheese ahead
  numbers.push((toY * cos - toX * sin) * strength) // cheese to the side

  // Where he is on the floor, from -1 to 1 each way.
  numbers.push((mouse.x / FLOOR_WIDTH) * 2 - 1)
  numbers.push((mouse.y / FLOOR_HEIGHT) * 2 - 1)
  return numbers
}

/** Moves Cheddar one tick. Furniture and walls stop him where he is. */
export function step(mouse: Mouse, turn: number, run: number): void {
  mouse.angle += turn * MAX_TURN
  const speed = ((run + 1) / 2) * MAX_SPEED // run -1 stands still, run 1 is full speed
  const x = mouse.x + speed * Math.cos(mouse.angle)
  const y = mouse.y + speed * Math.sin(mouse.angle)
  if (blocked(x, y)) {
    mouse.bumps += 1
  } else {
    mouse.x = x
    mouse.y = y
  }
  mouse.ticks += 1
  const distance = distanceToCheese(mouse)
  mouse.closest = Math.min(mouse.closest, distance)
  if (distance < CATCH_DISTANCE) {
    mouse.found = true
  }
}

/** One tick of the brain: what it sees, what it decides, then the move. */
export function think(weights: Float64Array, mouse: Mouse): void {
  const [turn, run] = forward(weights, LAYER_SIZES, senses(mouse))
  step(mouse, turn, run)
}

/** One attempt, played in place until he finds the cheese or time runs out. */
export function runAttempt(weights: Float64Array, mouse: Mouse): void {
  while (mouse.ticks < STEPS_PER_ATTEMPT && !mouse.found) {
    think(weights, mouse)
  }
}

/**
 * What the attempt earns per point of `found`.
 *
 * 1 for finding the cheese, plus up to 1 more for finding it quickly.
 * Without the cheese, up to 0.5 for how close he got, so practice has something to climb.
 */
export function foundAmount(mouse: Mouse): number {
  if (mouse.found) {
    return 1 + (1 - mouse.ticks / STEPS_PER_ATTEMPT)
  }
  return 0.5 * Math.max(0, 1 - mouse.closest / 20)
}
