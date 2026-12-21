import { forward } from '../ml/network'
import { makeRandom } from '../ml/rng'
import {
  isParked,
  LAYER_SIZES,
  newCar,
  newLot,
  senses,
  step,
  STEPS_PER_ATTEMPT,
  TIME_STEP,
} from '../sim/parkingLot'

const DRIVES = 6

/**
 * What a brain mostly does, in one word, so the character's line can match it:
 * "parking", "spinning", "still", "crashing" or "lost" (driving around without parking).
 */
export function parkingBehaviour(weights: Float64Array): string {
  let loops = 0
  let distance = 0
  let crashes = 0
  let parks = 0
  for (let seed = 1; seed <= DRIVES; seed++) {
    const random = makeRandom(seed)
    const car = newCar(random, newLot(random)) // a practice lot, as in worlds/parking.ts
    for (let tick = 0; tick < STEPS_PER_ATTEMPT && !car.crashed; tick++) {
      const [steering, gas] = forward(weights, LAYER_SIZES, senses(car))
      step(car, steering, gas)
      distance += Math.abs(car.speed) * TIME_STEP
    }
    loops += car.turned / (2 * Math.PI)
    crashes += car.crashed ? 1 : 0
    parks += isParked(car) ? 1 : 0
  }
  if (parks > DRIVES / 2) return 'parking'
  if (crashes > DRIVES / 2) return 'crashing'
  if (distance / DRIVES < 2) return 'still'
  if (loops / DRIVES > 1.5) return 'spinning'
  return 'lost'
}
