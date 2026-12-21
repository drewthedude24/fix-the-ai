import { makeRandom } from '../../ml/rng'
import {
  amounts,
  EXAM_SEED,
  EXAM_STARTS,
  LAYER_SIZES,
  MADE_TO_PASS,
  newSpot,
  shootAttempt,
  type Spot,
} from '../../sim/hoops'
import type { World } from '../types'

/** Airball's gym. Mirrors new_start, play and exam_starts in reference/hoops.py. */
export const world: World<Spot> = {
  layerSizes: LAYER_SIZES,
  // A fresh practice start: a spot on the floor.
  newStart: (random) => newSpot(random),
  play: (weights, start, settings) => {
    let score = 0
    let made = 0
    for (const shot of shootAttempt(weights, start)) {
      for (const [name, amount] of Object.entries(amounts(shot))) {
        score += settings[name] * amount
      }
      made += shot.made ? 1 : 0
    }
    return { score, success: made >= MADE_TO_PASS }
  },
  // Spots from a fixed seed, so never the same as a practice spot.
  examStarts: () => {
    const random = makeRandom(EXAM_SEED)
    return Array.from({ length: EXAM_STARTS }, () => newSpot(random))
  },
  winAt: 0.8,
}
