import { expect, test } from 'vitest'
import golden from '../../../reference/golden/kitchen.json'
import { makeRandom } from '../../ml/rng'
import { blocked, type Mouse, senses, whiskerDistance } from '../../sim/kitchen'
import type { Progress } from '../types'
import { train } from '../trainer'
import { world } from './kitchen'

function expectSameMouse(mouse: Mouse, expected: Mouse) {
  for (const [key, value] of Object.entries(expected)) {
    expect(mouse[key as keyof Mouse]).toBeCloseTo(Number(value), 9)
  }
}

golden.starts.forEach((c, i) => {
  test(`practice starts ${i} match Python`, () => {
    const random = makeRandom(3)
    c.starts.forEach((expected) => {
      expectSameMouse(world.newStart(random, c.settings), expected)
    })
  })
})

golden.whiskers.forEach((c, i) => {
  test(`whisker ${i} matches Python`, () => {
    expect(whiskerDistance(c.x, c.y, c.angle)).toBeCloseTo(c.distance, 9)
    expect(blocked(c.x, c.y)).toBe(c.blocked)
  })
})

golden.senses.forEach((c, i) => {
  test(`senses ${i} match Python`, () => {
    senses(c.mouse).forEach((n, k) => expect(n).toBeCloseTo(c.senses[k], 9))
  })
})

golden.plays.forEach((c, i) => {
  test(`play ${i} matches Python`, () => {
    const { score, success } = world.play(
      new Float64Array(c.weights),
      c.start,
      c.settings,
    )
    expect(score).toBeCloseTo(c.score, 9)
    expect(success).toBe(c.found)
  })
})

golden.training.forEach((c, i) => {
  test(`training ${i} matches Python`, () => {
    const reports: Progress[] = []
    const weights = train(world, c.settings, c.seed, c.rounds, (progress) =>
      reports.push(progress),
    )
    expect(reports.length).toBe(c.reports.length)
    c.reports.forEach((expected, r) => {
      expect(reports[r].round).toBe(expected.round)
      expect(reports[r].score).toBeCloseTo(expected.score, 9)
      expect(reports[r].success).toBeCloseTo(expected.success, 9)
    })
    c.weights.forEach((expected, w) => {
      expect(weights[w]).toBeCloseTo(expected, 9)
    })
  })
})

test('exam starts match Python', () => {
  const starts = world.examStarts({})
  expect(starts).toHaveLength(golden.exam.length)
  starts.forEach((start, i) => expectSameMouse(start, golden.exam[i]))
})
