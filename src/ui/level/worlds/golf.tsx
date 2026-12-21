import { forward } from '../../../ml/network'
import { makeRandom } from '../../../ml/rng'
import {
  isOver,
  land,
  landing,
  LAYER_SIZES,
  madePar,
  newHole,
  senses,
  teeUp,
} from '../../../sim/golf'
import type { WorldView } from '../views'
import GolfCourse from '../GolfCourse'

const HOLES = 6

/**
 * What a brain mostly does, in one word, so Chip's line can match it:
 * "par" (makes par on most holes), "slow" (finishes most holes, but not in par),
 * "splashing" (2 or more splashes a hole), "tapping" (tiny shots, mostly never finishing)
 * or "wandering" (bigger shots, mostly never finishing).
 */
function golfBehaviour(weights: Float64Array): string {
  let pars = 0
  let holed = 0
  let splashes = 0
  let shots = 0
  let distance = 0
  for (let seed = 1; seed <= HOLES; seed++) {
    const hole = newHole(makeRandom(seed))
    const ball = teeUp(hole)
    const random = makeRandom(hole.seed)
    while (!isOver(ball)) {
      const [aim, power] = forward(weights, LAYER_SIZES, senses(hole, ball))
      const [x, y] = landing(hole, ball, aim, power, random)
      distance += Math.hypot(x - ball.x, y - ball.y)
      shots++
      splashes += land(hole, ball, x, y).water
    }
    pars += madePar(ball) ? 1 : 0
    holed += ball.holed ? 1 : 0
  }
  if (pars > HOLES / 2) return 'par'
  if (holed > HOLES / 2) return 'slow'
  if (splashes >= 2 * HOLES) return 'splashing'
  if (distance / shots < 2) return 'tapping'
  return 'wandering'
}

export const view: WorldView = {
  View: GolfCourse,
  behaviour: golfBehaviour,
  brain: () => ({
    layerSizes: LAYER_SIZES,
    // Same order as `senses` in sim/golf.ts.
    inputNames: [
      'distance to hole',
      'in sand',
      'water starts',
      'water ends',
      'strokes so far',
    ],
    outputNames: ['aim', 'power'],
  }),
}
