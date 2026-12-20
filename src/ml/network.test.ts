import { expect, test } from 'vitest'
import golden from '../../reference/golden/network.json'
import { forward, weightCount } from './network'

for (const c of golden.cases) {
  test(`brain ${c.layerSizes.join('-')} matches Python`, () => {
    expect(weightCount(c.layerSizes)).toBe(c.weights.length)

    const outputs = forward(new Float64Array(c.weights), c.layerSizes, c.inputs)
    expect(outputs).toHaveLength(c.outputs.length)
    outputs.forEach((o, i) => expect(o).toBeCloseTo(c.outputs[i], 12))
  })
}
