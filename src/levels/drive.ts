import { forward } from '../ml/network'
import {
  type Car,
  LAYER_SIZES,
  senses,
  STEPS_PER_ATTEMPT,
  step,
} from '../sim/parkingLot'

/**
 * One attempt. Returns the score: each tick's amounts times the rewards, added up.
 *
 * The car is driven in place, so afterwards it shows where Spinny ended up.
 * To reuse a start, pass a copy of it.
 */
export function drive(
  weights: Float64Array,
  car: Car,
  rewards: Record<string, number>,
): number {
  let score = 0
  for (let tick = 0; tick < STEPS_PER_ATTEMPT; tick++) {
    const [steering, gas] = forward(weights, LAYER_SIZES, senses(car))
    const events = step(car, steering, gas)
    for (const [name, amount] of Object.entries(events)) {
      score += rewards[name] * amount
    }
    if (car.crashed) {
      break
    }
  }
  return score
}
