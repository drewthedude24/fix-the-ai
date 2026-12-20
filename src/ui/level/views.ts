import type { ComponentType } from 'react'
import { LAYER_SIZES } from '../../sim/parkingLot'
import ParkingLot from './ParkingLot'

interface WorldView {
  /** Shows the world, driven by the given brain. */
  View: ComponentType<{
    weights: Float64Array | null
    settings: Record<string, number>
  }>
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
}
