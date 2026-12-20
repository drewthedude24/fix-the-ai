import type { Progress } from '../levels/types'

/** Same as TEST_EVERY in trainer.ts: a report every 5 practice rounds. */
const REPORT_EVERY = 5

/** The one that parked more often. On a tie, the one with the higher score. */
export function better(a: Progress, b: Progress): Progress {
  if (a.parked !== b.parked) {
    return a.parked > b.parked ? a : b
  }
  return a.score >= b.score ? a : b
}

/**
 * Keeps the best brain seen for each report round, index = round / 5.
 * Every worker reports every round in order, so the first worker to reach a
 * round has already reported all earlier rounds. An index never leaves a gap.
 */
export function addReport(history: Progress[], progress: Progress): Progress[] {
  const index = progress.round / REPORT_EVERY
  const next = [...history]
  if (index === history.length) {
    next.push(progress)
  } else {
    next[index] = better(next[index], progress)
  }
  return next
}
