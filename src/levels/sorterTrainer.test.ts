import { expect, test } from 'vitest'
import golden from '../../reference/golden/sorter.json'
import { trainSorter } from './sorterTrainer'
import type { Progress } from './types'

golden.trainer.forEach((c, i) => {
  test(`sorter trainer ${i} matches Python`, () => {
    const reports: Progress[] = []
    const weights = trainSorter(c.settings, c.seed, c.rounds, (progress) =>
      reports.push(progress),
    )

    expect(reports.length).toBe(c.reports.length)
    c.reports.forEach((expected, r) => {
      expect(reports[r].round).toBe(expected.round)
      expect(reports[r].score).toBeCloseTo(expected.score, 9)
      expect(reports[r].success).toBeCloseTo(expected.success, 9)
    })
    expect(weights.length).toBe(c.weights.length)
    c.weights.forEach((expected, w) => {
      expect(weights[w]).toBeCloseTo(expected, 9)
    })
  })
})
