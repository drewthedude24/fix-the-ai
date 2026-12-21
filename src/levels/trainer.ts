import { newAdam, practiceRound } from '../ml/es'
import { weightCount } from '../ml/network'
import { makeRandom, normal } from '../ml/rng'
import type { Progress, World } from './types'

/** Trains one brain in any world. Mirrors reference/trainer.py. */

const STARTS_PER_TRY = 6
const CHECK_STARTS = 60
const CHECK_EVERY = 5
/** Training stops once this share of the practice check starts succeed. */
export const STOP_AT_SUCCESS = 0.95
export const MIN_ROUNDS = 20
const START_WEIGHT_SPREAD = 0.3

/** The most practice rounds the game trains for. */
export const MAX_ROUNDS = 200

/** Plays the brain from every check start. Returns the average score and the share of successes. */
export function checkBrain<Start>(
  world: World<Start>,
  weights: Float64Array,
  settings: Record<string, number>,
  checkStarts: Start[],
): { score: number; success: number } {
  let totalScore = 0
  let successes = 0
  for (const start of checkStarts) {
    const { score, success } = world.play(weights, start, settings)
    totalScore += score
    successes += success ? 1 : 0
  }
  const n = checkStarts.length
  return { score: totalScore / n, success: successes / n }
}

/**
 * Trains one brain on practice starts. Every CHECK_EVERY rounds it reports the average
 * score and share of successes over the same fixed check starts. Returns the final weights.
 */
export function train<Start>(
  world: World<Start>,
  settings: Record<string, number>,
  seed: number,
  rounds: number,
  report: (progress: Progress) => void,
): Float64Array {
  const random = makeRandom(seed)
  const count = weightCount(world.layerSizes)
  let weights: Float64Array = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    weights[i] = normal(random) * START_WEIGHT_SPREAD
  }
  const adam = newAdam(count)
  const checkStarts: Start[] = []
  for (let i = 0; i < CHECK_STARTS; i++) {
    checkStarts.push(world.newStart(random, settings))
  }

  for (let round = 0; round <= rounds; round++) {
    if (round % CHECK_EVERY === 0) {
      const { score, success } = checkBrain(
        world,
        weights,
        settings,
        checkStarts,
      )
      report({ round, score, success, weights: weights.slice() })
      if (success >= STOP_AT_SUCCESS && round >= MIN_ROUNDS) {
        break
      }
    }
    if (round === rounds) {
      break
    }

    // One practice round. Every try plays from the same 6 fresh starts.
    const starts: Start[] = []
    for (let i = 0; i < STARTS_PER_TRY; i++) {
      starts.push(world.newStart(random, settings))
    }
    const scoreOf = (tryWeights: Float64Array) => {
      let total = 0
      for (const start of starts) {
        total += world.play(tryWeights, start, settings).score
      }
      return total
    }
    weights = practiceRound(weights, scoreOf, random, adam)
  }

  return weights
}

/** The Test: plays each exam start once. Returns true or false for each, in order. */
export function exam<Start>(
  world: World<Start>,
  weights: Float64Array,
  settings: Record<string, number>,
): boolean[] {
  return world
    .examStarts(settings)
    .map((start) => world.play(weights, start, settings).success)
}
