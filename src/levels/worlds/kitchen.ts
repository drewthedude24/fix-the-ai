import { makeRandom } from '../../ml/rng'
import {
  CHEESE_SPOTS,
  EXAM_SEED,
  foundAmount,
  LAYER_SIZES,
  type Mouse,
  mouseAtHole,
  runAttempt,
} from '../../sim/kitchen'
import type { World } from '../types'

/** Cheddar's kitchen. Mirrors new_start, play and exam_starts in reference/kitchen.py. */
export const world: World<Mouse> = {
  layerSizes: LAYER_SIZES,
  // The cheese at one of the first `spots` marked spots, Cheddar at his hole.
  newStart: (random, settings) => {
    const spot = Math.floor(random() * settings.spots)
    const [cheeseX, cheeseY] = CHEESE_SPOTS[spot]
    return mouseAtHole(random, cheeseX, cheeseY)
  },
  play: (weights, start, settings) => {
    const mouse = { ...start }
    runAttempt(weights, mouse)
    return { score: settings.found * foundAmount(mouse), success: mouse.found }
  },
  // The cheese at each of the 8 spots once, in order.
  examStarts: () => {
    const random = makeRandom(EXAM_SEED)
    return CHEESE_SPOTS.map(([x, y]) => mouseAtHole(random, x, y))
  },
  winAt: 0.75,
}
