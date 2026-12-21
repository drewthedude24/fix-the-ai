import { parkingBehaviour } from '../../../levels/parkingBehaviour'
import { LAYER_SIZES } from '../../../sim/parkingLot'
import ParkingLot from '../ParkingLot'
import type { WorldView } from '../views'

export const view: WorldView = {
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
}
