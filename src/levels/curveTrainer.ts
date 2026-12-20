import { weightCount } from '../ml/network'
import { makeRandom, normal } from '../ml/rng'
import { trainingStep } from '../ml/sgd'
import {
  examPoints,
  layerSizes,
  practicePoints,
  shareRight,
} from '../sim/curve'
import type { Progress } from './types'

/** Trains one brain in the curve world. Mirrors train in reference/curve.py. */

// Odd on purpose: a curve that flips back and forth every step then shows its other side at each report.
const STEPS_PER_ROUND = 25
const TEST_EVERY = 5
export const WIN_EXAM = 0.9
const MIN_ROUNDS = 20
const START_WEIGHT_SPREAD = 0.5

/** Each cup of coffee doubles the learning rate. 7 cups is a rate of 1. */
export function learningRate(coffee: number): number {
  return 2 ** (coffee - 7)
}

/**
 * Trains one brain. Each time it tests, reports the share of exam points right as
 * success, and the share of practice points right, times 100, as score.
 * Returns the final weights.
 */
export function trainCurve(
  settings: Record<string, number>,
  seed: number,
  rounds: number,
  report: (progress: Progress) => void,
): Float64Array {
  const sizes = layerSizes(settings.neurons)
  const rate = learningRate(settings.coffee)
  const practice = practicePoints(settings.points, settings.noise)
  const exam = examPoints()

  // Start from small random weights. The seed only changes this starting brain.
  const random = makeRandom(seed)
  const count = weightCount(sizes)
  let weights: Float64Array = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    weights[i] = normal(random) * START_WEIGHT_SPREAD
  }

  // trainingStep wants every input and every target as a list.
  const examples = practice.xs.map((x) => [x])
  const targets = practice.ys.map((y) => [y])

  for (let round = 0; round <= rounds; round++) {
    if (round % TEST_EVERY === 0) {
      const score = 100 * shareRight(weights, sizes, practice.xs, practice.ys)
      const success = shareRight(weights, sizes, exam.xs, exam.ys)
      report({ round, score, success, weights: weights.slice() })
      if (success >= WIN_EXAM && round >= MIN_ROUNDS) {
        break
      }
    }
    if (round === rounds) {
      break
    }

    // One practice round: a few steps of plain gradient descent on all the practice points at once.
    for (let step = 0; step < STEPS_PER_ROUND; step++) {
      weights = trainingStep(weights, sizes, examples, targets, rate).weights
    }
  }

  return weights
}
