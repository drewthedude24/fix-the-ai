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
  /** Where the home page puts this level: lower comes first. */
  order: number
  name: string
  /** Which world the level is played in: a file name in src/levels/worlds/ and src/ui/level/worlds/. */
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
   * What the character says. `fixed` after a passed test, `failedTest` (if given) right
   * after a failed one, otherwise the line named after what its brain is doing (the
   * world's `behaviour` word), or `broken` if there is none.
   */
  lines: { broken: string; fixed: string; failedTest?: string } & Record<
    string,
    string
  >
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
  /** Short steps. `picture` names a drawing in one of src/ui/learn/pictures/. */
  sections: { heading: string; paragraphs: string[]; picture?: string }[]
  /** What this page leaves out or simplifies, said honestly. */
  simplified: string
  sources: { label: string; url: string }[]
}

/** What the trainer reports each time it checks the brain on its practice check starts. */
export interface Progress {
  /** Practice rounds finished so far. */
  round: number
  /** Average score over the check attempts. */
  score: number
  /** Share of check attempts that succeeded, from 0 to 1. */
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
 * The rules of one world, as the shared trainer needs them. Mirrors a world module in
 * reference/. `Start` is whatever one attempt begins from, its map included.
 */
export interface World<Start> {
  /** The brain's shape. */
  layerSizes: number[]
  /** A fresh practice start. */
  newStart: (random: () => number, settings: Record<string, number>) => Start
  /**
   * Plays one attempt from a copy of start. `score` is the points earned under
   * `settings`, `success` whether the goal was met.
   */
  play: (
    weights: Float64Array,
    start: Start,
    settings: Record<string, number>,
  ) => { score: number; success: boolean }
  /** The fixed starts of the Test, the same for every player. */
  examStarts: (settings: Record<string, number>) => Start[]
  /** The share of exam starts that must succeed to win, from 0 to 1. */
  winAt: number
}

export type FromWorker =
  | { type: 'progress'; progress: Progress }
  /** Training is over: the brain succeeded often enough, or the rounds ran out. */
  | { type: 'done' }
