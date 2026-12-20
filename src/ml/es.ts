import { normal, type Random } from './rng'

/** Evolution strategy: improve a list of numbers by trial and error. Mirrors reference/es.py. */

const NUDGES = 32 // random directions tried each round (each is tried added and subtracted)
const NOISE = 0.1 // how big a nudge is
const STEP_SIZE = 0.1 // how far Adam moves the weights each round
const BETA1 = 0.9
const BETA2 = 0.999
const EPSILON = 1e-8

/** Adam's memory: a running average of the direction, of its square, and a round counter. */
export interface Adam {
  average: Float64Array
  averageSquare: Float64Array
  rounds: number
}

export function newAdam(count: number): Adam {
  return {
    average: new Float64Array(count),
    averageSquare: new Float64Array(count),
    rounds: 0,
  }
}

/** Returns the improved weights. score(weights) must return a number, higher is better. */
export function practiceRound(
  weights: Float64Array,
  score: (weights: Float64Array) => number,
  random: Random,
  adam: Adam,
): Float64Array {
  const count = weights.length

  // Random nudges: one bell-curve number per weight.
  const nudges: Float64Array[] = []
  for (let n = 0; n < NUDGES; n++) {
    const nudge = new Float64Array(count)
    for (let i = 0; i < count; i++) {
      nudge[i] = normal(random)
    }
    nudges.push(nudge)
  }

  // Try every nudge added (+1) and subtracted (-1).
  const signs: number[] = []
  const nudgeOfTry: Float64Array[] = []
  const scores: number[] = []
  for (const nudge of nudges) {
    for (const sign of [1, -1]) {
      const trial = new Float64Array(count)
      for (let i = 0; i < count; i++) {
        trial[i] = weights[i] + sign * NOISE * nudge[i]
      }
      signs.push(sign)
      nudgeOfTry.push(nudge)
      scores.push(score(trial))
    }
  }
  const tries = scores.length

  // Ranks instead of raw scores, so one huge score cannot dominate: worst -0.5, best 0.5.
  // Array sort is stable, so equal scores keep their order.
  const order = scores
    .map((_, index) => index)
    .sort((a, b) => scores[a] - scores[b])
  const ranks = new Float64Array(tries)
  order.forEach((tryIndex, position) => {
    ranks[tryIndex] = position / (tries - 1) - 0.5
  })

  // Move toward the nudges that scored well, away from the ones that scored badly.
  const direction = new Float64Array(count)
  for (let t = 0; t < tries; t++) {
    for (let i = 0; i < count; i++) {
      direction[i] += ranks[t] * signs[t] * nudgeOfTry[t][i]
    }
  }
  for (let i = 0; i < count; i++) {
    direction[i] /= tries * NOISE
  }

  // Adam step.
  adam.rounds += 1
  adam.average = adam.average.map(
    (value, i) => BETA1 * value + (1 - BETA1) * direction[i],
  )
  adam.averageSquare = adam.averageSquare.map(
    (value, i) => BETA2 * value + (1 - BETA2) * direction[i] ** 2,
  )
  const correctionAverage = 1 - BETA1 ** adam.rounds // fix the start-up bias toward 0
  const correctionSquare = 1 - BETA2 ** adam.rounds

  const next = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    const average = adam.average[i] / correctionAverage
    const averageSquare = adam.averageSquare[i] / correctionSquare
    next[i] =
      weights[i] + (STEP_SIZE * average) / (Math.sqrt(averageSquare) + EPSILON)
  }
  return next
}
