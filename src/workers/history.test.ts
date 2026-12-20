import { expect, test } from 'vitest'
import type { Progress } from '../levels/types'
import { addReport, better } from './history'

function report(round: number, parked: number, score: number): Progress {
  return { round, parked, score, weights: new Float64Array(0) }
}

test('better prefers the brain that parked more often', () => {
  const a = report(10, 0.8, 1)
  const b = report(10, 0.9, 0)
  expect(better(a, b)).toBe(b)
  expect(better(b, a)).toBe(b)
})

test('better breaks a parked tie with the higher score', () => {
  const a = report(10, 0.5, 2)
  const b = report(10, 0.5, 3)
  expect(better(a, b)).toBe(b)
})

test('addReport appends the next round', () => {
  const history = addReport([], report(0, 0, 0))
  const next = addReport(history, report(5, 0.2, 1))
  expect(next.map((p) => p.round)).toEqual([0, 5])
})

test('addReport keeps the better brain for a round another worker already sent', () => {
  let history = addReport([], report(0, 0, 0))
  history = addReport(history, report(5, 0.2, 1))
  history = addReport(history, report(5, 0.6, 0))
  history = addReport(history, report(5, 0.1, 9))
  expect(history).toHaveLength(2)
  expect(history[1].parked).toBe(0.6)
})

test('addReport does not change the history it was given', () => {
  const history = addReport([], report(0, 0, 0))
  addReport(history, report(5, 0.2, 1))
  expect(history).toHaveLength(1)
})
