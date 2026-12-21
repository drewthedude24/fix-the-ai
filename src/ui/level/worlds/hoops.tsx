import { makeRandom } from '../../../ml/rng'
import {
  LAYER_SIZES,
  MADE_TO_PASS,
  newSpot,
  shootAttempt,
} from '../../../sim/hoops'
import type { WorldView } from '../views'
import Gym from './hoops/Gym'

/**
 * What a brain mostly does, in one word, so Airball's line can match it, from 6 practice spots:
 * "sinking" (most spots pass), "close" (coming down near the ring but rarely in),
 * "short" (most shots fall well short) or "guessing" (landing all over).
 */
function behaviour(weights: Float64Array): string {
  const SPOTS = 6
  let passes = 0
  let near = 0
  let short = 0
  let count = 0
  for (let seed = 1; seed <= SPOTS; seed++) {
    const shots = shootAttempt(weights, newSpot(makeRandom(seed)))
    passes += shots.filter((s) => s.made).length >= MADE_TO_PASS ? 1 : 0
    for (const s of shots) {
      count++
      if (s.made || Math.abs(s.miss) < 0.6) near++
      if (s.miss < -1.5) short++
    }
  }
  if (passes > SPOTS / 2) return 'sinking'
  if (near > count / 2) return 'close'
  if (short > count / 2) return 'short'
  return 'guessing'
}

export const view: WorldView = {
  View: Gym,
  behaviour,
  brain: () => ({
    layerSizes: LAYER_SIZES,
    inputNames: ['distance to hoop'],
    outputNames: ['angle', 'power'],
  }),
}
