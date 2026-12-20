import { expect, test } from 'vitest'
import golden from '../../reference/golden/trainer.json'
import type { Progress } from './types'
import { train } from './trainer'

golden.cases.forEach((c, i) => {
  test(`trainer ${i} matches Python`, () => {
    const reports: Progress[] = []
    const weights = train(c.rewards, c.seed, c.rounds, (progress) =>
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
