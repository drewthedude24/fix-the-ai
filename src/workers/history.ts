import { MIN_ROUNDS, STOP_AT_SUCCESS } from '../levels/trainer'
import type { Progress } from '../levels/types'

/** Same as CHECK_EVERY in trainer.ts: a report every 5 practice rounds. */
const REPORT_EVERY = 5

/** The one that succeeded more often. On a tie, the one with the higher score. */
export function better(a: Progress, b: Progress): Progress {
  if (a.success !== b.success) {
    return a.success > b.success ? a : b
  }
  return a.score >= b.score ? a : b
}

/**
 * Collects every worker's report, grouped by round, index = round / 5.
 * Every worker reports every round in order, so a group never leaves a gap.
 */
export function addReport(
  rounds: Progress[][],
  progress: Progress,
): Progress[][] {
  const index = progress.round / REPORT_EVERY
  const next = [...rounds]
  next[index] = [...(next[index] ?? []), progress]
  return next
}

/**
 * The best brain of each round to show. A round counts once all workers have
 * reported it, so a point on the graph never changes later. When one brain won
 * and stopped the others (`all`), every round counts, so the winner shows.
 */
export function bestPerRound(
  rounds: Progress[][],
  workers: number,
  all: boolean,
): Progress[] {
  return rounds
    .filter((reports) => all || reports.length === workers)
    .map((reports) => reports.reduce(better))
}

/**
 * The brain training ended with: the one that practised well enough to stop early,
 * or else the best brain of the last round. A lucky early brain never counts.
 */
export function trainedBrain(history: Progress[]): Progress | undefined {
  const stopped = history.findLast(
    (p) => p.round >= MIN_ROUNDS && p.success >= STOP_AT_SUCCESS,
  )
  return stopped ?? history.at(-1)
}
