// Contracts between the layers. See docs/architecture.md.
// These cover the driving worlds. Other kinds of world get their contracts
// when they are built.

/** Returns a number from 0 up to (not including) 1. Always seeded, so a run can be replayed. */
export type Random = () => number

/** A world the AI acts in, such as the parking lot. */
export interface World<State> {
  /** A fresh starting state. */
  reset(random: Random): State
  /** The numbers the AI senses in this state. The length never changes. */
  observe(state: State): number[]
  /** Moves time forward one tick using the brain's outputs. Changes `state`. */
  step(state: State, action: number[]): StepResult
  draw(state: State, canvas: CanvasRenderingContext2D): void
}

export interface StepResult {
  /** What happened this tick, by name, for example { moved: 0.4, crashed: 0 }. */
  events: Record<string, number>
  /** The goal is met right now, for example the car is parked. */
  success: boolean
  /** The attempt is over, for example after a crash. */
  done: boolean
}

/** A neural network. All of its numbers live in one flat array, so any trainer can change them. */
export interface Brain {
  weightCount: number
  forward(weights: Float64Array, inputs: number[]): number[]
}

/** One level, loaded from a JSON file. Data only, never code. */
export interface Level {
  id: string
  name: string
  /** Which world in src/sim this level uses. */
  world: string
  /** One sentence telling the player what the AI should do. */
  goal: string
  /** Points per event before the player changes anything. This is what is broken. */
  rewards: Record<string, number>
  /** Which rewards the player is allowed to change. */
  controls: string[]
  /** Share of test attempts that must succeed to win, from 0 to 1. */
  winRate: number
  lines: { broken: string; fixed: string }
  /** Id of the Learn page for this level's concept. */
  learn: string
}

/** What a trainer reports after a practice round. */
export interface Progress {
  round: number
  score: number
  successRate: number
  weights: Float64Array
}

export type ToWorker =
  | {
      type: 'start'
      level: Level
      rewards: Record<string, number>
      seed: number
    }
  | { type: 'stop' }

export type FromWorker =
  | { type: 'progress'; progress: Progress }
  | { type: 'done'; progress: Progress }
  | { type: 'error'; message: string }
