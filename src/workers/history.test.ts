import { expect, test } from 'vitest'
import type { Progress } from '../levels/types'
import { addReport, better, bestPerRound, trainedBrain } from './history'

function report(round: number, success: number, score: number): Progress {
  return { round, success, score, weights: new Float64Array(0) }
}

test('better prefers the brain that succeeded more often', () => {
  const a = report(10, 0.8, 1)
  const b = report(10, 0.9, 0)
  expect(better(a, b)).toBe(b)
  expect(better(b, a)).toBe(b)
})

test('better breaks a success tie with the higher score', () => {
  const a = report(10, 0.5, 2)
  const b = report(10, 0.5, 3)
  expect(better(a, b)).toBe(b)
})

test('addReport groups reports by round', () => {
  let rounds = addReport([], report(0, 0, 0))
  rounds = addReport(rounds, report(0, 0, 1))
  rounds = addReport(rounds, report(5, 0.2, 1))
  expect(rounds.map((reports) => reports.length)).toEqual([2, 1])
})

test('addReport does not change the rounds it was given', () => {
  const rounds = addReport([], report(0, 0, 0))
  addReport(rounds, report(0, 0, 1))
  expect(rounds[0]).toHaveLength(1)
})

test('bestPerRound shows a round only once every worker reported it', () => {
  let rounds = addReport([], report(0, 0, 0))
  rounds = addReport(rounds, report(0, 0.1, 0))
  rounds = addReport(rounds, report(5, 0.2, 1))
  const shown = bestPerRound(rounds, 2, false)
  expect(shown.map((p) => p.round)).toEqual([0])
  expect(shown[0].success).toBe(0.1)
})

test('bestPerRound shows unfinished rounds when asked for all', () => {
  let rounds = addReport([], report(0, 0, 0))
  rounds = addReport(rounds, report(0, 0.1, 0))
  rounds = addReport(rounds, report(5, 0.9, 1))
  expect(bestPerRound(rounds, 2, true).map((p) => p.round)).toEqual([0, 5])
})

test('trainedBrain ignores a lucky early brain and takes the last round', () => {
  const lucky = report(15, 1, 5)
  const last = report(200, 0.1, 9)
  expect(trainedBrain([lucky, report(100, 0.2, 7), last])).toBe(last)
})

test('trainedBrain takes the brain that practised well enough to stop', () => {
  const winner = report(35, 0.97, 8)
  const faster = report(45, 0.5, 6)
  expect(trainedBrain([report(0, 0, 0), winner, faster])).toBe(winner)
})
