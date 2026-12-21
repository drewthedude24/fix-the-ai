import { expect, test } from 'vitest'
import golden from '../../reference/golden/trainer.json'
import type { Progress } from './types'
import { exam, train } from './trainer'
import { world } from './worlds/parking'

golden.cases.forEach((c, i) => {
  test(`trainer ${i} matches Python`, () => {
    const reports: Progress[] = []
    const weights = train(world, c.rewards, c.seed, c.rounds, (progress) =>
      reports.push(progress),
    )

    expect(reports.length).toBe(c.reports.length)
    c.reports.forEach((expected, r) => {
      expect(reports[r].round).toBe(expected.round)
      expect(reports[r].score).toBeCloseTo(expected.score, 9)
      expect(reports[r].success).toBeCloseTo(expected.parked, 9)
    })
    expect(weights.length).toBe(c.weights.length)
    c.weights.forEach((expected, w) => {
      expect(weights[w]).toBeCloseTo(expected, 9)
    })
  })
})

test('exam gives one result per exam start', () => {
  const weights = new Float64Array(golden.cases[0].weights)
  const results = exam(world, weights, golden.cases[0].rewards)
  expect(results).toHaveLength(world.examStarts({}).length)
})
