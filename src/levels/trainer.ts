import { newAdam, practiceRound } from '../ml/es'
import { weightCount } from '../ml/network'
import { makeRandom, normal } from '../ml/rng'
import { type Car, isParked, LAYER_SIZES, newCar } from '../sim/parkingLot'
import { drive } from './drive'
import type { Progress } from './types'

/** Trains one brain. Mirrors reference/trainer.py. */

const STARTS_PER_TRY = 6
const TEST_STARTS = 60
const TEST_EVERY = 5
export const WIN_PARKED = 0.95
const MIN_ROUNDS = 20
const START_WEIGHT_SPREAD = 0.3

/** The most practice rounds the game trains for. */
export const MAX_ROUNDS = 200

/** Drives the brain from every test start. Returns the numbers shown each report. */
export function testBrain(
  weights: Float64Array,
  rewards: Record<string, number>,
  testStarts: Car[],
): { score: number; success: number } {
  let totalScore = 0
  let parked = 0
  for (const start of testStarts) {
    const car = { ...start }
    totalScore += drive(weights, car, rewards)
    parked += isParked(car) ? 1 : 0
  }
  const n = testStarts.length
  return { score: totalScore / n, success: parked / n }
}

/** Trains one brain. Calls report each time it tests. Returns the final weights. */
export function train(
  rewards: Record<string, number>,
  seed: number,
  rounds: number,
  report: (progress: Progress) => void,
): Float64Array {
  const random = makeRandom(seed)
  const count = weightCount(LAYER_SIZES)
  let weights: Float64Array = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    weights[i] = normal(random) * START_WEIGHT_SPREAD
  }
  const adam = newAdam(count)
  const testStarts: Car[] = []
  for (let i = 0; i < TEST_STARTS; i++) {
    testStarts.push(newCar(random))
  }

  for (let round = 0; round <= rounds; round++) {
    if (round % TEST_EVERY === 0) {
      const { score, success } = testBrain(weights, rewards, testStarts)
      report({ round, score, success, weights: weights.slice() })
      if (success >= WIN_PARKED && round >= MIN_ROUNDS) {
        break
      }
    }
    if (round === rounds) {
      break
    }

    // One practice round. Every try drives from the same 6 fresh starts.
    const starts: Car[] = []
    for (let i = 0; i < STARTS_PER_TRY; i++) {
      starts.push(newCar(random))
    }
    const scoreOf = (tryWeights: Float64Array) => {
      let total = 0
      for (const start of starts) {
        total += drive(tryWeights, { ...start }, rewards)
      }
      return total
    }
    weights = practiceRound(weights, scoreOf, random, adam)
  }

  return weights
}
