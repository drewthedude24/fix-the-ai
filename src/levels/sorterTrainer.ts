import { weightCount } from '../ml/network'
import { makeRandom, normal } from '../ml/rng'
import { trainingStep } from '../ml/sgd'
import { exam, LAYER_SIZES, practicePile, shareRight } from '../sim/sorter'
import type { Progress } from './types'

/** Trains Professor Woof's brain. Mirrors train in reference/sorter.py. */

const CAT_TARGET = 0.8 // the output for "cat"; above 0 means he says cat
const DOG_TARGET = -0.8 // the output for "dog"
const LEARNING_RATE = 0.01
const START_WEIGHT_SPREAD = 0.1
const TEST_EVERY = 5
export const WIN_SORTED = 0.9
const MIN_ROUNDS = 20

/**
 * Trains one brain. Calls report each time it tests. score is the practice mark in percent.
 * success is the lower of the exam shares of dogs right and cats right, so saying "dog" to
 * everything scores 0. Returns the final weights.
 */
export function trainSorter(
  settings: Record<string, number>,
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
  const { pictures, isCat } = practicePile(
    settings.pictures,
    settings.cats,
    random,
  )
  const targets = isCat.map((cat) => [cat ? CAT_TARGET : DOG_TARGET])
  const test = exam()
  const examDogs = test.pictures.filter((_, i) => !test.isCat[i])
  const examCats = test.pictures.filter((_, i) => test.isCat[i])

  for (let round = 0; round <= rounds; round++) {
    if (round % TEST_EVERY === 0) {
      // Test: the practice mark he sees, and the exam on each animal separately.
      const score = 100 * shareRight(weights, pictures, isCat)
      const dogsRight = shareRight(
        weights,
        examDogs,
        examDogs.map(() => false),
      )
      const catsRight = shareRight(
        weights,
        examCats,
        examCats.map(() => true),
      )
      const success = Math.min(dogsRight, catsRight)
      report({ round, score, success, weights: weights.slice() })
      if (success >= WIN_SORTED && round >= MIN_ROUNDS) {
        break
      }
    }
    if (round === rounds) {
      break
    }

    // One practice round: one step of gradient descent on the whole pile.
    weights = trainingStep(
      weights,
      LAYER_SIZES,
      pictures,
      targets,
      LEARNING_RATE,
    ).weights
  }

  return weights
}
