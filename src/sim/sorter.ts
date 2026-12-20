import { forward } from '../ml/network'
import { makeRandom, normal, type Random } from '../ml/rng'

/**
 * The picture sorter: Professor Woof learns to tell tiny dog pictures from tiny cat pictures.
 * A picture is 5 by 5 pixels, read row by row, from 0 (blank) to 1 (ink). Mirrors reference/sorter.py.
 */

export const SIZE = 5
// prettier-ignore
const CAT = [
  1, 0, 0, 0, 1,
  1, 1, 1, 1, 1,
  1, 0, 1, 0, 1,
  1, 1, 1, 1, 1,
  0, 1, 1, 1, 0,
]
// prettier-ignore
const DOG = [
  0, 1, 1, 1, 0,
  1, 1, 1, 1, 1,
  1, 0, 1, 0, 1,
  1, 1, 1, 1, 1,
  1, 0, 1, 0, 1,
]

export const LAYER_SIZES = [SIZE * SIZE, 6, 1]
const NOISE = 0.25 // spread of the random speckle on every pixel
const EXAM_SEED = 2026 // the exam never changes
const EXAM_EACH = 10 // exam pictures of each animal

/** One picture: the animal's outline, drawn a random darkness, with speckle on every pixel. */
export function newPicture(isCat: boolean, random: Random): number[] {
  const outline = isCat ? CAT : DOG
  const ink = 0.6 + 0.4 * random() // how dark this drawing is
  return outline.map((value) => {
    const pixel = value * ink + NOISE * normal(random)
    return Math.min(1, Math.max(0, pixel)) // keep it between blank and full ink
  })
}

/** The number of cats in a pile, rounded half up like Python's sorter.py. */
export function catCount(size: number, catPercent: number): number {
  return Math.floor((size * catPercent) / 100 + 0.5)
}

/** The pictures Woof practises on, cats first. */
export function practicePile(
  size: number,
  catPercent: number,
  random: Random,
): { pictures: number[][]; isCat: boolean[] } {
  const cats = catCount(size, catPercent)
  const isCat = Array.from({ length: size }, (_, i) => i < cats)
  const pictures = isCat.map((cat) => newPicture(cat, random))
  return { pictures, isCat }
}

/** The fixed exam: as many cats as dogs, taking turns, always the same pictures. */
export function exam(): { pictures: number[][]; isCat: boolean[] } {
  const random = makeRandom(EXAM_SEED)
  const isCat = Array.from({ length: 2 * EXAM_EACH }, (_, i) => i % 2 === 1)
  const pictures = isCat.map((cat) => newPicture(cat, random))
  return { pictures, isCat }
}

/** Woof's answer: true for cat, false for dog. */
export function saysCat(weights: Float64Array, picture: number[]): boolean {
  return forward(weights, LAYER_SIZES, picture)[0] > 0
}

/** Share of the pictures Woof sorts correctly. */
export function shareRight(
  weights: Float64Array,
  pictures: number[][],
  isCat: boolean[],
): number {
  let right = 0
  pictures.forEach((picture, i) => {
    if (saysCat(weights, picture) === isCat[i]) right++
  })
  return right / pictures.length
}
