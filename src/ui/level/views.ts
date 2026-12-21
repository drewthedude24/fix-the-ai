import type { ComponentType } from 'react'
import { layerSizes } from '../../sim/curve'
import { parkingBehaviour } from '../../levels/parkingBehaviour'
import { LAYER_SIZES } from '../../sim/parkingLot'
import CurveView from './CurveView'
import ParkingLot from './ParkingLot'
import { LAYER_SIZES as SORTER_LAYER_SIZES, SIZE } from '../../sim/sorter'
import SorterView from './SorterView'

interface WorldView {
  /** Shows the world, driven by the given brain. */
  View: ComponentType<{
    weights: Float64Array | null
    settings: Record<string, number>
  }>
  /** One word for what this brain mostly does. The level's `lines` has a line for each word. */
  behaviour?: (weights: Float64Array) => string
  /** The brain's shape and the names shown on its inputs and outputs. */
  brain: (settings: Record<string, number>) => {
    layerSizes: number[]
    inputNames: string[]
    outputNames: string[]
  }
}

/** The view of every world, by the `world` name a level gives. */
export const VIEWS: Record<string, WorldView> = {
  parking: {
    View: ParkingLot,
    behaviour: parkingBehaviour,
    brain: () => ({
      layerSizes: LAYER_SIZES,
      // Same order as `senses` in sim/parkingLot.ts.
      inputNames: [
        'ray -90°',
        'ray -45°',
        'ray -20°',
        'ray ahead',
        'ray +20°',
        'ray +45°',
        'ray +90°',
        'spot ahead',
        'spot beside',
        'sin',
        'cos',
        'speed',
      ],
      outputNames: ['steering', 'gas'],
    }),
  },
  curve: {
    View: CurveView,
    brain: (settings) => ({
      layerSizes: layerSizes(settings.neurons),
      inputNames: ['x'],
      outputNames: ['y'],
    }),
  },
  sorter: {
    View: SorterView,
    brain: () => ({
      layerSizes: SORTER_LAYER_SIZES,
      // The picture's 25 pixels, row by row, as in sim/sorter.ts.
      inputNames: Array.from(
        { length: SIZE * SIZE },
        (_, i) => `pixel ${i + 1}`,
      ),
      outputNames: ['cat or dog'],
    }),
  },
}
