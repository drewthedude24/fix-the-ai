// Contracts between the layers. See docs/architecture.md.

/** One setting the player may change, shown as a slider. */
export interface Control {
  /** Key of this setting in `Level.settings`. */
  name: string
  label: string
  /** A few words saying what the setting does. */
  hint: string
  /** Points run from 0 up, penalties from a negative number up to 0. */
  min: number
  max: number
  step: number
  /** True for points and penalties, so a positive value shows a + sign. */
  signed?: boolean
}

/** One level, loaded from a JSON file in levels/. Data only, never code. */
export interface Level {
  id: string
  name: string
  /** Which world the level is played in, a key of TRAINERS and VIEWS. */
  world: string
  /** A few words for the home page card: what it should do and what it does instead. */
  tagline: string
  /** A hint shown on the home page card until the level is fixed. */
  clue: string
  /** One sentence telling the player what the AI should do. */
  goal: string
  /** Setting values before the player changes anything. This is what is broken. */
  settings: Record<string, number>
  /** The settings the player is allowed to change. */
  controls: Control[]
  /** The heading over the sliders, for example "What Spinny gets points for". */
  controlsTitle: string
  /** What a successful test is called on the graph, for example "Parked". */
  successWord: string
  /**
   * What the character says. `fixed` after a win, otherwise the line named after what
   * its brain is doing (the world's `behaviour` word), or `broken` if there is none.
   */
  lines: { broken: string; fixed: string } & Record<string, string>
  /** The idea this level teaches, as shown to the player, for example "Reward hacking". */
  concept: string
  /** Id of this concept's Learn page: the file name in learn/ without .json. */
  learn: string
}

/** One Learn page, loaded from a JSON file in learn/. Data only, never code. */
export interface Lesson {
  id: string
  title: string
  /** One or two sentences a beginner can read in ten seconds. */
  summary: string
  /** Short steps. `picture` names a drawing in src/ui/learn/Picture.tsx. */
  sections: { heading: string; paragraphs: string[]; picture?: string }[]
  /** What this page leaves out or simplifies, said honestly. */
  simplified: string
  sources: { label: string; url: string }[]
}

/** What the trainer reports each time it tests the brain. */
export interface Progress {
  /** Practice rounds finished so far. */
  round: number
  /** Average score over the test attempts. */
  score: number
  /** Share of test attempts that succeeded, from 0 to 1. */
  success: number
  weights: Float64Array
}

/** Sent to a training worker. To stop early, the screen ends the worker. */
export interface ToWorker {
  world: string
  settings: Record<string, number>
  seed: number
}

/**
 * One world's trainer. It reports every 5 rounds, up to 200 rounds, where a
 * round is whatever unit of practice the world chooses.
 */
export interface Trainer {
  train: (
    settings: Record<string, number>,
    seed: number,
    report: (progress: Progress) => void,
  ) => void
  /** The share of tests that must succeed to win, from 0 to 1. */
  winAt: number
}

export type FromWorker =
  | { type: 'progress'; progress: Progress }
  /** Training is over: the brain succeeded often enough, or the rounds ran out. */
  | { type: 'done' }
