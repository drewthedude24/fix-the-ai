import { forward } from '../../ml/network'
import { makeRandom } from '../../ml/rng'
import {
  type Ball,
  EXAM_HOLES,
  EXAM_SEED,
  type Hole,
  isOver,
  land,
  landing,
  LAYER_SIZES,
  madePar,
  newHole,
  senses,
  teeUp,
} from '../../sim/golf'
import type { World } from '../types'

/** Where Chip's next shot lands: his brain picks the aim and power from what he senses. */
export function nextLanding(
  weights: Float64Array,
  hole: Hole,
  ball: Ball,
  random: () => number,
): [number, number] {
  const [aim, power] = forward(weights, LAYER_SIZES, senses(hole, ball))
  return landing(hole, ball, aim, power, random)
}

/**
 * One attempt. Returns the score: each stroke's amounts times the rewards, added up.
 * The ball is played in place, so afterwards it shows where it ended up.
 * The wobble of every shot comes from the hole's own seed, so a replay is the same round.
 */
export function playHole(
  weights: Float64Array,
  hole: Hole,
  ball: Ball,
  rewards: Record<string, number>,
): number {
  const random = makeRandom(hole.seed)
  let score = 0
  while (!isOver(ball)) {
    const [x, y] = nextLanding(weights, hole, ball, random)
    const events = land(hole, ball, x, y)
    for (const [name, amount] of Object.entries(events)) {
      score += rewards[name] * amount
    }
  }
  return score
}

/** Chip's golf course. Mirrors new_start, play and exam_starts in reference/golf.py. */
export const world: World<Hole> = {
  layerSizes: LAYER_SIZES,
  newStart: (random) => newHole(random),
  play: (weights, hole, settings) => {
    const ball = teeUp(hole)
    const score = playHole(weights, hole, ball, settings)
    return { score, success: madePar(ball) }
  },
  // Holes the map maker never showed Chip in practice, the same for every player.
  examStarts: () => {
    const random = makeRandom(EXAM_SEED)
    return Array.from({ length: EXAM_HOLES }, () => newHole(random))
  },
  winAt: 0.8,
}
