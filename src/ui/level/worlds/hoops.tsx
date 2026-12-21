import { makeRandom } from '../../../ml/rng'
import {
  LAYER_SIZES,
  MADE_TO_PASS,
  newSpot,
  shootAttempt,
} from '../../../sim/hoops'
import type { WorldView } from '../views'
import Gym from '../Gym'

/**
 * What a brain mostly does, in one word, so Brick's line can match it, from 10 practice spots:
 * "sinking" (most spots have a basket), "bricking" (2 of 3 shots or more hit the rim or board
 * and stay out), "airballing" (2 of 3 or more touch nothing) or "guessing" (a mix of all three).
 */
function behaviour(weights: Float64Array): string {
  const SPOTS = 10
  let passes = 0
  let bricks = 0
  let airballs = 0
  let count = 0
  for (let seed = 1; seed <= SPOTS; seed++) {
    const shots = shootAttempt(weights, newSpot(makeRandom(seed)))
    passes += shots.filter((s) => s.made).length >= MADE_TO_PASS ? 1 : 0
    for (const s of shots) {
      count++
      if (!s.made && s.touched) bricks++
      if (!s.made && !s.touched) airballs++
    }
  }
  if (passes > SPOTS / 2) return 'sinking'
  if (bricks >= (count * 2) / 3) return 'bricking'
  if (airballs >= (count * 2) / 3) return 'airballing'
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
