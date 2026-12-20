// Contracts between the layers. See docs/architecture.md.

/** One level, loaded from a JSON file in levels/. Data only, never code. */
export interface Level {
  id: string
  name: string
  /** One sentence telling the player what the AI should do. */
  goal: string
  /** Points per event before the player changes anything. This is what is broken. */
  rewards: Record<string, number>
  /** Which rewards the player is allowed to change. */
  controls: string[]
  /** What the character says before and after it is fixed. */
  lines: { broken: string; fixed: string }
}

/** What the trainer reports each time it tests the brain. */
export interface Progress {
  /** Practice rounds finished so far. */
  round: number
  /** Average score over the test attempts. */
  score: number
  /** Share of test attempts that ended parked, from 0 to 1. */
  parked: number
  weights: Float64Array
}

/** Sent to a training worker. To stop early, the screen ends the worker. */
export interface ToWorker {
  rewards: Record<string, number>
  seed: number
}

export type FromWorker =
  | { type: 'progress'; progress: Progress }
  /** Training is over: the brain parked often enough, or the rounds ran out. */
  | { type: 'done' }
