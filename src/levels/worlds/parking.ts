import { makeRandom } from '../../ml/rng'
import {
  type Car,
  EXAM_SEED,
  EXAM_STARTS,
  isParked,
  LAYER_SIZES,
  newCar,
} from '../../sim/parkingLot'
import { drive } from '../drive'
import type { World } from '../types'

/** Spinny's parking lot. Mirrors new_start, play and exam_starts in reference/parking_lot.py. */
export const world: World<Car> = {
  layerSizes: LAYER_SIZES,
  // The lot never changes, so a start is just a car.
  newStart: (random) => newCar(random),
  play: (weights, start, settings) => {
    const car = { ...start }
    const score = drive(weights, car, settings)
    return { score, success: isParked(car) }
  },
  // For now the Test uses new starts on the same lot. Moving the cones and the bay is a later piece.
  examStarts: () => {
    const random = makeRandom(EXAM_SEED)
    return Array.from({ length: EXAM_STARTS }, () => newCar(random))
  },
  winAt: 0.8,
}
