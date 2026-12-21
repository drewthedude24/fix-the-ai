/**
 * The golf course Chip plays on.
 *
 * Plain numbers only, so this ports from Python (reference/golf.py) number for number.
 * One hole, seen from above. x runs left to right (tee to green) and y runs top to bottom.
 * Chip hits the ball, it lands, and only where it lands matters: nothing rolls or bounces.
 */

export const LAYER_SIZES = [5, 8, 8, 2]

export const COURSE_WIDTH = 40
export const COURSE_HEIGHT = 22
export const PAR = 3
export const MAX_STROKES = 25 // enough strokes for a tapping Chip to show what he does

export const SHORTEST_SHOT = 0.4
export const LONGEST_SHOT = 24
const MOST_AIM = 0.5 // radians either side of the hole
const DISTANCE_WOBBLE = 0.08 // a shot flies up to 8% shorter or longer than meant
const AIM_WOBBLE = 0.04 // and up to this many radians off line
const SAND_SHOT = 0.5 // a shot out of sand flies half as far
export const CUP_RADIUS = 0.7 // a ball stopping this close to the hole drops in
const NO_WATER = 1.5 // what the water senses read when no water lies on the way to the hole

export const EXAM_SEED = 2026 // every player's Test uses the same holes
export const EXAM_HOLES = 5

/** A circle: x, y, radius. */
export type Circle = [number, number, number]

/** One hole made by the map maker. */
export interface Hole {
  teeX: number
  teeY: number
  flagX: number
  flagY: number
  bendX: number // the fairway curves from the tee to the green through this point
  bendY: number
  bunker: Circle
  pond: Circle
  seed: number // seeds the wobble of every shot on this hole, so an attempt can be replayed
}

export interface Ball {
  x: number
  y: number
  strokes: number
  holed: boolean
}

export type Events = Record<'closer' | 'hole' | 'stroke' | 'water', number>

/** The point a share t of the way along the fairway's curve (0 is the tee, 1 the flag). */
export function onFairway(hole: Hole, t: number): [number, number] {
  const x =
    (1 - t) ** 2 * hole.teeX +
    2 * (1 - t) * t * hole.bendX +
    t ** 2 * hole.flagX
  const y =
    (1 - t) ** 2 * hole.teeY +
    2 * (1 - t) * t * hole.bendY +
    t ** 2 * hole.flagY
  return [x, y]
}

/** The map maker: a fresh hole with the tee on the left and the green on the right. */
export function newHole(random: () => number): Hole {
  const teeX = 3 + random() * 2
  const teeY = 6 + random() * 10
  const flagX = 30 + random() * 7
  const flagY = 4 + random() * 14
  const bendX = (teeX + flagX) / 2
  const bendY = 3 + random() * 16
  const hole: Hole = {
    teeX,
    teeY,
    flagX,
    flagY,
    bendX,
    bendY,
    bunker: [0, 0, 0],
    pond: [0, 0, 0],
    seed: 0,
  }

  // The bunker guards the green. The pond sits somewhere on the way there.
  const [bunkerX, bunkerY] = onFairway(hole, 0.75 + random() * 0.15)
  hole.bunker = [bunkerX, bunkerY + (random() - 0.5) * 3, 1.6 + random() * 0.6]
  const [pondX, pondY] = onFairway(hole, 0.35 + random() * 0.3)
  hole.pond = [pondX, pondY + (random() - 0.5) * 4, 2.2 + random() * 1.3]
  hole.seed = Math.floor(random() * 4294967296)
  return hole
}

export function inside(
  x: number,
  y: number,
  [cx, cy, radius]: Circle,
): boolean {
  return (x - cx) ** 2 + (y - cy) ** 2 < radius ** 2
}

export function distanceToHole(hole: Hole, ball: Ball): number {
  return Math.hypot(hole.flagX - ball.x, hole.flagY - ball.y)
}

/** How far along the straight line to the hole the pond starts and ends, or null if it misses. */
export function waterOnTheWay(hole: Hole, ball: Ball): [number, number] | null {
  const toHole = distanceToHole(hole, ball) || 1e-9
  const dx = (hole.flagX - ball.x) / toHole
  const dy = (hole.flagY - ball.y) / toHole
  const [pondX, pondY, radius] = hole.pond
  const along = (pondX - ball.x) * dx + (pondY - ball.y) * dy // how far along the line the pond's centre is
  const beside = (pondY - ball.y) * dx - (pondX - ball.x) * dy // how far off the line it is
  if (along <= 0 || Math.abs(beside) >= radius) {
    return null
  }
  const halfChord = Math.sqrt(radius ** 2 - beside ** 2)
  return [along - halfChord, along + halfChord]
}

/** The 5 numbers Chip's brain sees. */
export function senses(hole: Hole, ball: Ball): number[] {
  const water = waterOnTheWay(hole, ball)
  return [
    distanceToHole(hole, ball) / LONGEST_SHOT,
    inside(ball.x, ball.y, hole.bunker) ? 1 : 0,
    water ? water[0] / LONGEST_SHOT : NO_WATER,
    water ? water[1] / LONGEST_SHOT : NO_WATER,
    ball.strokes / 10,
  ]
}

/** Where a shot lands. aim and power run from -1 to 1. */
export function landing(
  hole: Hole,
  ball: Ball,
  aim: number,
  power: number,
  random: () => number,
): [number, number] {
  // Where Chip means to hit it: power picks the length, aim turns it away from the hole.
  let length =
    SHORTEST_SHOT + ((power + 1) / 2) * (LONGEST_SHOT - SHORTEST_SHOT)
  if (inside(ball.x, ball.y, hole.bunker)) {
    length *= SAND_SHOT
  }
  let angle =
    Math.atan2(hole.flagY - ball.y, hole.flagX - ball.x) + aim * MOST_AIM

  // Nobody hits it perfectly: a little wobble in length and direction.
  length *= 1 + (random() * 2 - 1) * DISTANCE_WOBBLE
  angle += (random() * 2 - 1) * AIM_WOBBLE

  // Kept on the course.
  const x = Math.min(
    COURSE_WIDTH - 0.5,
    Math.max(0.5, ball.x + length * Math.cos(angle)),
  )
  const y = Math.min(
    COURSE_HEIGHT - 0.5,
    Math.max(0.5, ball.y + length * Math.sin(angle)),
  )
  return [x, y]
}

/** The stroke is over and the ball came down at (x, y). Returns what happened, by name. */
export function land(hole: Hole, ball: Ball, x: number, y: number): Events {
  const distanceBefore = distanceToHole(hole, ball)
  ball.strokes += 1

  // In the water: the ball comes back to where it was.
  if (inside(x, y, hole.pond)) {
    return { closer: 0, hole: 0, stroke: 1, water: 1 }
  }

  ball.x = x
  ball.y = y
  const distanceAfter = distanceToHole(hole, ball)
  ball.holed = distanceAfter < CUP_RADIUS
  return {
    closer: distanceAfter < distanceBefore ? 1 : 0,
    hole: ball.holed ? 1 : 0,
    stroke: 1,
    water: 0,
  }
}

/** One stroke: where it lands, then what happens there. */
export function shoot(
  hole: Hole,
  ball: Ball,
  aim: number,
  power: number,
  random: () => number,
): Events {
  const [x, y] = landing(hole, ball, aim, power, random)
  return land(hole, ball, x, y)
}

/** The ball on the hole's tee, before the first stroke. */
export function teeUp(hole: Hole): Ball {
  return { x: hole.teeX, y: hole.teeY, strokes: 0, holed: false }
}

export function isOver(ball: Ball): boolean {
  return ball.holed || ball.strokes >= MAX_STROKES
}

export function madePar(ball: Ball): boolean {
  return ball.holed && ball.strokes <= PAR
}
