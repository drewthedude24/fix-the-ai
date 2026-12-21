import { makeRandom } from '../../ml/rng'
import {
  type Car,
  EXAM_SEED,
  EXAM_STARTS,
  isParked,
  LAYER_SIZES,
  newCar,
  newLot,
} from '../../sim/parkingLot'
import { drive } from '../drive'
import type { World } from '../types'

/**
 * A fresh start in a new lot: the lot first, then the car.
 * Practising in one lot only, Spinny learns that lot by heart (decision 007).
 */
function newStart(random: () => number): Car {
  const lot = newLot(random)
  return newCar(random, lot)
}

/** Spinny's parking lot. Mirrors new_start, play and exam_starts in reference/parking_lot.py. */
export const world: World<Car> = {
  layerSizes: LAYER_SIZES,
  newStart,
  play: (weights, start, settings) => {
    const car = { ...start }
    const score = drive(weights, car, settings)
    return { score, success: isParked(car) }
  },
  // Each start of the Test is in a lot of its own, made from a seed practice never uses.
  examStarts: () => {
    const random = makeRandom(EXAM_SEED)
    return Array.from({ length: EXAM_STARTS }, () => newStart(random))
  },
  winAt: 0.8,
}
