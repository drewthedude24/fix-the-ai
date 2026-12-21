import type { ComponentType } from 'react'
import { byFileName } from '../../levels/byFileName'

/** What the level screen gives a world's view. */
export interface ViewProps {
  /** The brain to play, or null before there is one. */
  weights: Float64Array | null
  settings: Record<string, number>
  /** 1, 2 or 4: simulation ticks per animation frame. */
  speed: number
  /**
   * False: replay the brain on practice starts over and over. True: play each exam start
   * once, in order, marking each pass or fail, then call `onTested` with one result each.
   */
  testing: boolean
  onTested: (results: boolean[]) => void
}

export interface WorldView {
  /** Shows the world, driven by the given brain. */
  View: ComponentType<ViewProps>
  /** One word for what this brain mostly does. The level's `lines` has a line for each word. */
  behaviour?: (weights: Float64Array) => string
  /** The brain's shape and the names shown on its inputs and outputs. */
  brain: (settings: Record<string, number>) => {
    layerSizes: number[]
    inputNames: string[]
    outputNames: string[]
  }
}

/** The view of every world, by file name in ./worlds/, the same name as its world. */
export const VIEWS = byFileName(
  import.meta.glob<WorldView>('./worlds/*.tsx', {
    eager: true,
    import: 'view',
  }),
)
