import { expect, test } from 'vitest'
import golden from '../../reference/golden/curve.json'
import { examPoints, practicePoints } from '../sim/curve'
import { trainCurve } from './curveTrainer'
import type { Progress } from './types'

test('exam points match Python', () => {
  const exam = examPoints()
  golden.examXs.forEach((x, i) => expect(exam.xs[i]).toBeCloseTo(x, 9))
  golden.examYs.forEach((y, i) => expect(exam.ys[i]).toBeCloseTo(y, 9))
})

golden.cases.forEach((c, i) => {
  test(`curve practice points ${i} match Python`, () => {
    const practice = practicePoints(c.settings.points, c.settings.noise)
    expect(practice.xs.length).toBe(c.practiceXs.length)
    c.practiceXs.forEach((x, p) => expect(practice.xs[p]).toBeCloseTo(x, 9))
    c.practiceYs.forEach((y, p) => expect(practice.ys[p]).toBeCloseTo(y, 9))
  })

  test(`curve trainer ${i} matches Python`, () => {
    const reports: Progress[] = []
    const weights = trainCurve(c.settings, c.seed, c.rounds, (progress) =>
      reports.push(progress),
    )

    expect(reports.length).toBe(c.reports.length)
    c.reports.forEach((expected, r) => {
      expect(reports[r].round).toBe(expected.round)
      expect(reports[r].score).toBeCloseTo(100 * expected.practice, 9)
      expect(reports[r].success).toBeCloseTo(expected.exam, 9)
    })
    expect(weights.length).toBe(c.weights.length)
    c.weights.forEach((expected, w) => {
      expect(weights[w]).toBeCloseTo(expected, 9)
    })
  })
})
