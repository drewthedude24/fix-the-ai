import { kitchenBehaviour } from '../../../levels/kitchenBehaviour'
import { LAYER_SIZES } from '../../../sim/kitchen'
import Kitchen from '../Kitchen'
import type { WorldView } from '../views'

export const view: WorldView = {
  View: Kitchen,
  behaviour: kitchenBehaviour,
  brain: () => ({
    layerSizes: LAYER_SIZES,
    // Same order as `senses` in sim/kitchen.ts.
    inputNames: [
      'whisker left',
      'whisker ahead',
      'whisker right',
      'smell ahead',
      'smell side',
      'where: across',
      'where: down',
    ],
    outputNames: ['turn', 'run'],
  }),
}
