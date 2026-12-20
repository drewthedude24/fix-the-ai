import { expect, test } from 'vitest'
import golden from '../../reference/golden/es.json'
import { newAdam, practiceRound } from './es'
import { makeRandom, normal } from './rng'

golden.cases.forEach((c) => {
  test(`training for seed ${c.seed} matches Python`, () => {
    const target = c.target
    const score = (weights: Float64Array) =>
      -weights.reduce((sum, w, i) => sum + (w - target[i]) ** 2, 0)

    const random = makeRandom(c.seed)
    let weights: Float64Array = new Float64Array(
      target.map(() => normal(random)),
    )
    c.start.forEach((value, i) => expect(weights[i]).toBeCloseTo(value, 9))
    const adam = newAdam(target.length)

    c.after_rounds.forEach((expected) => {
      weights = practiceRound(weights, score, random, adam)
      expected.forEach((value, i) => expect(weights[i]).toBeCloseTo(value, 9))
    })
  })
})
