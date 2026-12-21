import { expect, test } from 'vitest'
import golden from '../../../reference/golden/golf.json'
import { makeRandom } from '../../ml/rng'
import { type Circle, type Hole, newHole, senses, shoot } from '../../sim/golf'
import type { Progress } from '../types'
import { train } from '../trainer'
import { world } from './golf'

type SavedHole = (typeof golden.holes)[number]

/** Python writes snake_case names. */
function toHole(saved: SavedHole): Hole {
  return {
    teeX: saved.tee_x,
    teeY: saved.tee_y,
    flagX: saved.flag_x,
    flagY: saved.flag_y,
    bendX: saved.bend_x,
    bendY: saved.bend_y,
    bunker: saved.bunker as Circle,
    pond: saved.pond as Circle,
    seed: saved.seed,
  }
}

function expectSameHole(hole: Hole, saved: SavedHole) {
  const expected = toHole(saved)
  for (const key of [
    'teeX',
    'teeY',
    'flagX',
    'flagY',
    'bendX',
    'bendY',
  ] as const) {
    expect(hole[key]).toBeCloseTo(expected[key], 9)
  }
  for (const key of ['bunker', 'pond'] as const) {
    hole[key].forEach((n, i) => expect(n).toBeCloseTo(expected[key][i], 9))
  }
  expect(hole.seed).toBe(expected.seed)
}

golden.holes.forEach((saved, i) => {
  test(`new hole ${i + 1} matches Python`, () => {
    expectSameHole(newHole(makeRandom(i + 1)), saved)
  })
})

test('shots match Python', () => {
  const hole = toHole(golden.shots.hole)
  golden.shots.cases.forEach((c, i) => {
    const ball = { x: c.before.x, y: c.before.y, strokes: 0, holed: false }
    senses(hole, ball).forEach((n, s) =>
      expect(n).toBeCloseTo(c.before.senses[s], 9),
    )
    expect(shoot(hole, ball, c.aim, c.power, makeRandom(100 + i))).toEqual(
      c.events,
    )
    expect(ball.x).toBeCloseTo(c.after.x, 9)
    expect(ball.y).toBeCloseTo(c.after.y, 9)
    expect(ball.strokes).toBe(c.after.strokes)
    expect(ball.holed).toBe(c.after.holed)
  })
})

golden.plays.forEach((c, i) => {
  test(`play ${i} matches Python`, () => {
    const { score, success } = world.play(
      new Float64Array(c.weights),
      toHole(c.hole),
      c.rewards,
    )
    expect(score).toBeCloseTo(c.score, 9)
    expect(success).toBe(c.success)
  })
})

test('training matches Python', () => {
  const c = golden.trainer
  const reports: Progress[] = []
  const weights = train(world, c.rewards, c.seed, c.rounds, (progress) =>
    reports.push(progress),
  )
  expect(reports.length).toBe(c.reports.length)
  c.reports.forEach((expected, r) => {
    expect(reports[r].round).toBe(expected.round)
    expect(reports[r].score).toBeCloseTo(expected.score, 9)
    expect(reports[r].success).toBeCloseTo(expected.success, 9)
  })
  c.weights.forEach((expected, w) =>
    expect(weights[w]).toBeCloseTo(expected, 9),
  )
})

test('exam holes match Python', () => {
  const holes = world.examStarts({})
  expect(holes).toHaveLength(golden.exam.length)
  holes.forEach((hole, i) => expectSameHole(hole, golden.exam[i]))
})
