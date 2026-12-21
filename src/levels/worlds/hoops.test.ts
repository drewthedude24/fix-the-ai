import { expect, test } from 'vitest'
import golden from '../../../reference/golden/hoops.json'
import { makeRandom } from '../../ml/rng'
import { aim, newSpot, shoot, type Spot } from '../../sim/hoops'
import type { Progress } from '../types'
import { train } from '../trainer'
import { world } from './hoops'

function expectSpot(
  spot: Spot,
  expected: { distance: number; wobbles: number[] },
) {
  expect(spot.distance).toBeCloseTo(expected.distance, 9)
  spot.wobbles.forEach((w, i) => expect(w).toBeCloseTo(expected.wobbles[i], 9))
}

golden.spots.forEach((c) => {
  test(`spot for seed ${c.seed} matches Python`, () => {
    expectSpot(newSpot(makeRandom(c.seed)), c)
  })
})

golden.shots.forEach((c, i) => {
  test(`shot ${i} matches Python`, () => {
    const shot = shoot(c.distance, c.angle, c.speed)
    expect(shot.path).toHaveLength(c.ticks)
    expect(shot.path.at(-1)![0]).toBeCloseTo(c.end[0], 9)
    expect(shot.path.at(-1)![1]).toBeCloseTo(c.end[1], 9)
    expect(shot.made).toBe(c.made)
    expect(shot.miss).toBeCloseTo(c.miss, 9)
    expect(shot.touched).toBe(c.touched)
  })
})

golden.plays.forEach((c, i) => {
  test(`play ${i} matches Python`, () => {
    const weights = new Float64Array(c.weights)
    const [angle, speed] = aim(weights, c.spot.distance)
    expect(angle).toBeCloseTo(c.angle, 9)
    expect(speed).toBeCloseTo(c.speed, 9)
    const { score, success } = world.play(weights, c.spot, c.settings)
    expect(score).toBeCloseTo(c.score, 9)
    expect(success).toBe(c.success)
  })
})

golden.trainer.forEach((c, i) => {
  test(`training run ${i} matches Python`, () => {
    const reports: Progress[] = []
    const weights = train(world, c.settings, c.seed, c.rounds, (p) =>
      reports.push(p),
    )
    expect(reports).toHaveLength(c.reports.length)
    c.reports.forEach((expected, r) => {
      expect(reports[r].round).toBe(expected.round)
      expect(reports[r].score).toBeCloseTo(expected.score, 9)
      expect(reports[r].success).toBeCloseTo(expected.success, 9)
    })
    c.weights.forEach((expected, w) =>
      expect(weights[w]).toBeCloseTo(expected, 9),
    )
  })
})

test('exam spots match Python', () => {
  const spots = world.examStarts({})
  expect(spots).toHaveLength(golden.exam.length)
  spots.forEach((spot, i) => expectSpot(spot, golden.exam[i]))
})
