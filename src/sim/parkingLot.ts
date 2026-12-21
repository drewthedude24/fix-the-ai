/**
 * The parking lot Spinny drives in.
 *
 * Plain numbers only, so this ports from Python number for number.
 * The lot is flat, seen from above. x runs left to right and y runs top to bottom.
 */

export const LAYER_SIZES = [12, 16, 16, 2]

export const LOT_WIDTH = 30
export const LOT_HEIGHT = 16
export const SPOT_HALF_LENGTH = 3 // the spot's lines run along x
export const SPOT_HALF_WIDTH = 0.6
export const CONE_RADIUS = 0.5
export const MAX_SHIFT = 2.5 // how far a new lot moves the spot, the blue car and the cones up or down

export const RAY_ANGLES = [-1.57, -0.79, -0.35, 0, 0.35, 0.79, 1.57] // relative to where the car points
export const RAY_REACH = 8
export const BODY_RADIUS = 1.15 // the car is 3 circles of this radius
export const CIRCLE_GAP = 1.2 // distance between the centres of neighbouring circles
export const CAR_LENGTH = 2.4 // used to measure how much of the car is inside the lines

export const STEPS_PER_ATTEMPT = 150
export const TIME_STEP = 0.1

export const EXAM_SEED = 2026 // every player's Test uses the same starts
export const EXAM_STARTS = 5

/** Where things are in one lot. Spinny always starts on the left side. */
export interface Lot {
  spotX: number // centre of the parking spot
  spotY: number
  parkedCar: number[] // the blue car: left, top, right, bottom
  cones: number[][] // centre of each cone
}

export const STANDARD_LOT: Lot = {
  spotX: 25,
  spotY: 8,
  parkedCar: [22.6, 3.3, 27.4, 5.7],
  cones: [
    [15, 7.3],
    [15, 8.7],
  ],
}

/**
 * The standard lot with the spot, the blue car and the cones all moved up or down together.
 *
 * Moving them together keeps the way into the spot clear and nothing overlapping.
 * Each moves the same amount, up to MAX_SHIFT either way, so everything stays inside the lot.
 */
export function newLot(random: () => number): Lot {
  const shift = (random() * 2 - 1) * MAX_SHIFT
  const [left, top, right, bottom] = STANDARD_LOT.parkedCar
  return {
    spotX: STANDARD_LOT.spotX,
    spotY: STANDARD_LOT.spotY + shift,
    parkedCar: [left, top + shift, right, bottom + shift],
    cones: STANDARD_LOT.cones.map(([x, y]) => [x, y + shift]),
  }
}

export interface Car {
  x: number
  y: number
  angle: number // direction the car points, in radians
  speed: number
  turned: number // total turning so far, ignoring direction
  crashed: boolean
  lot: Lot // the lot this car drives in
}

/** A car at a random start on the left side of the lot, stopped. */
export function newCar(random: () => number, lot: Lot = STANDARD_LOT): Car {
  const x = 3 + random() * 6
  const y = 4 + random() * 8
  const angle = (random() - 0.5) * 1.6
  return { x, y, angle, speed: 0, turned: 0, crashed: false, lot }
}

/**
 * How far a ray from (x, y) travels before hitting a wall, the parked car or a cone.
 *
 * Never more than RAY_REACH.
 */
export function rayDistance(
  lot: Lot,
  x: number,
  y: number,
  angle: number,
): number {
  // Direction of the ray. A tiny number instead of 0 avoids dividing by zero.
  const dx = Math.cos(angle) || 1e-9
  const dy = Math.sin(angle) || 1e-9
  let nearest = RAY_REACH

  // Walls: distance to the right or left wall, and to the bottom or top wall.
  const toXWall = dx > 0 ? (LOT_WIDTH - x) / dx : -x / dx
  const toYWall = dy > 0 ? (LOT_HEIGHT - y) / dy : -y / dy
  nearest = Math.min(nearest, toXWall, toYWall)

  // Parked car: a box. Find when the ray is inside the box's x range and y range.
  const [left, top, right, bottom] = lot.parkedCar
  const xA = (left - x) / dx
  const xB = (right - x) / dx
  const yA = (top - y) / dy
  const yB = (bottom - y) / dy
  const enters = Math.max(Math.min(xA, xB), Math.min(yA, yB), 0)
  const leaves = Math.min(Math.max(xA, xB), Math.max(yA, yB))
  if (enters <= leaves && enters < nearest) {
    nearest = enters
  }

  // Cones: circles. Solve for where the ray first touches each circle.
  for (const [coneX, coneY] of lot.cones) {
    const toConeX = coneX - x
    const toConeY = coneY - y
    const along = toConeX * dx + toConeY * dy // how far along the ray the cone's centre is
    const gap = along ** 2 - (toConeX ** 2 + toConeY ** 2 - CONE_RADIUS ** 2)
    if (gap >= 0) {
      const touch = along - Math.sqrt(gap)
      if (0 < touch && touch < nearest) {
        nearest = touch
      }
    }
  }

  return nearest
}

/** The car is 3 circles in a row. Touching a wall, the parked car or a cone is a crash. */
export function hasCrashed(car: Car): boolean {
  for (const k of [-1, 0, 1]) {
    const x = car.x + k * CIRCLE_GAP * Math.cos(car.angle)
    const y = car.y + k * CIRCLE_GAP * Math.sin(car.angle)

    if (x < BODY_RADIUS || x > LOT_WIDTH - BODY_RADIUS) {
      return true
    }
    if (y < BODY_RADIUS || y > LOT_HEIGHT - BODY_RADIUS) {
      return true
    }

    // Parked car: the closest point of its box to this circle's centre.
    const [left, top, right, bottom] = car.lot.parkedCar
    const gapX = Math.max(left, Math.min(x, right)) - x
    const gapY = Math.max(top, Math.min(y, bottom)) - y
    if (gapX ** 2 + gapY ** 2 < BODY_RADIUS ** 2) {
      return true
    }

    for (const [coneX, coneY] of car.lot.cones) {
      if (
        (coneX - x) ** 2 + (coneY - y) ** 2 <
        (BODY_RADIUS + CONE_RADIUS) ** 2
      ) {
        return true
      }
    }
  }
  return false
}

/**
 * How much of the car's length is inside the spot's lines, from 0 to 1.
 *
 * The car is a line segment through its centre, CAR_LENGTH long. A sideways car sticks out.
 */
export function insideLines(car: Car): number {
  const dx = Math.cos(car.angle) * CAR_LENGTH || 1e-9
  const dy = Math.sin(car.angle) * CAR_LENGTH || 1e-9

  // Position along the segment (-1 to 1 is the car) where it crosses each pair of lines.
  const lot = car.lot
  const xA = (lot.spotX - SPOT_HALF_LENGTH - car.x) / dx
  const xB = (lot.spotX + SPOT_HALF_LENGTH - car.x) / dx
  const yA = (lot.spotY - SPOT_HALF_WIDTH - car.y) / dy
  const yB = (lot.spotY + SPOT_HALF_WIDTH - car.y) / dy

  // The part of the car between both pairs of lines.
  const start = Math.max(Math.min(xA, xB), Math.min(yA, yB), -1)
  const end = Math.min(Math.max(xA, xB), Math.max(yA, yB), 1)
  return Math.max(0, end - start) / 2
}

export function distanceToSpot(car: Car): number {
  return Math.hypot(car.x - car.lot.spotX, car.y - car.lot.spotY)
}

/** The 12 numbers Spinny's brain sees. */
export function senses(car: Car): number[] {
  const cos = Math.cos(car.angle)
  const sin = Math.sin(car.angle)
  const toSpotX = car.lot.spotX - car.x
  const toSpotY = car.lot.spotY - car.y

  const numbers = RAY_ANGLES.map(
    (a) => rayDistance(car.lot, car.x, car.y, car.angle + a) / RAY_REACH,
  )
  numbers.push((toSpotX * cos + toSpotY * sin) / 10) // spot ahead of the car
  numbers.push((toSpotY * cos - toSpotX * sin) / 10) // spot to the side of the car
  numbers.push(sin)
  numbers.push(cos)
  numbers.push(car.speed / 4)
  return numbers
}

/** Moves the car one tick. Returns what happened, by name. */
export function step(
  car: Car,
  steering: number,
  gas: number,
): { moving: number; closer: number; inside: number; crashing: number } {
  const distanceBefore = distanceToSpot(car)

  // Speed moves 30% of the way toward the speed the gas asks for (at most 4).
  car.speed += (gas * 4 - car.speed) * 0.3
  const turn = car.speed * steering * 0.55 * TIME_STEP
  car.angle += turn
  car.turned += Math.abs(turn)
  car.x += car.speed * Math.cos(car.angle) * TIME_STEP
  car.y += car.speed * Math.sin(car.angle) * TIME_STEP

  let crashing = 0
  if (hasCrashed(car)) {
    car.crashed = true
    car.speed = 0
    crashing = 1
  }

  const stopped = Math.abs(car.speed) < 0.3
  return {
    moving: Math.abs(car.speed) / 40,
    closer: (distanceBefore - distanceToSpot(car)) * 0.1,
    inside: stopped && !car.crashed ? 0.1 * insideLines(car) : 0,
    crashing,
  }
}

/** Stopped, not crashed, and more than 0.9 of its length inside the lines. */
export function isParked(car: Car): boolean {
  const stopped = Math.abs(car.speed) < 0.3
  return stopped && !car.crashed && insideLines(car) > 0.9
}
