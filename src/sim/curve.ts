/**
 * The curve world: a network learns to draw a hidden curve from a few dots.
 * Mirrors the data and the exam in reference/curve.py.
 *
 * x runs from -1 to 1. The practice points sit on the hidden curve, maybe shaken
 * by noise. The exam points sit exactly on it and are never practiced on.
 */
import { forward } from '../ml/network'
import { makeRandom, normal } from '../ml/rng'

const DATA_SEED = 7 // the practice points depend only on the settings, never on the brain's seed
export const EXAM_POINTS = 41
export const TOLERANCE = 0.1 // an answer this close to the right y counts as right

/** The hidden answer. Stays inside -0.8 to 0.8, where tanh can reach. */
export function trueCurve(x: number): number {
  return 0.6 * Math.sin(3 * x) + 0.2 * x
}

/** One input (x), one hidden layer, one output (y). */
export function layerSizes(neurons: number): number[] {
  return [1, neurons, 1]
}

/** count points spread evenly over -1 to 1, each shaken off the curve by noise. */
export function practicePoints(
  count: number,
  noise: number,
): { xs: number[]; ys: number[] } {
  const random = makeRandom(DATA_SEED)
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < count; i++) {
    const x = -1 + (2 * (i + 0.5)) / count
    xs.push(x)
    ys.push(trueCurve(x) + noise * normal(random))
  }
  return { xs, ys }
}

/** The exam: points exactly on the true curve, evenly spread from -1 to 1. */
export function examPoints(): { xs: number[]; ys: number[] } {
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < EXAM_POINTS; i++) {
    const x = -1 + (2 * i) / (EXAM_POINTS - 1)
    xs.push(x)
    ys.push(trueCurve(x))
  }
  return { xs, ys }
}

/** The share of points where the network's answer is within TOLERANCE of y. */
export function shareRight(
  weights: Float64Array,
  sizes: number[],
  xs: number[],
  ys: number[],
): number {
  let right = 0
  for (let i = 0; i < xs.length; i++) {
    const answer = forward(weights, sizes, [xs[i]])[0]
    if (Math.abs(answer - ys[i]) < TOLERANCE) right++
  }
  return right / xs.length
}
