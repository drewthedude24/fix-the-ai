import { expect, test } from 'vitest'
import golden from '../../reference/golden/sgd.json'
import { lossAndGradient, trainingStep } from './sgd'

golden.examples.forEach((c) => {
  test(`loss and gradient for ${c.layerSizes.join('-')} match Python`, () => {
    const { loss, gradient } = lossAndGradient(
      new Float64Array(c.weights),
      c.layerSizes,
      c.inputs,
      c.target,
    )
    expect(loss).toBeCloseTo(c.loss, 9)
    c.gradient.forEach((value, i) => expect(gradient[i]).toBeCloseTo(value, 9))
  })
})

golden.runs.forEach((c) => {
  test(`training with learning rate ${c.learningRate} matches Python`, () => {
    let weights: Float64Array = new Float64Array(c.start)
    c.losses.forEach((expected) => {
      const step = trainingStep(
        weights,
        c.layerSizes,
        c.examples,
        c.targets,
        c.learningRate,
      )
      expect(step.loss).toBeCloseTo(expected, 9)
      weights = step.weights
    })
    c.weights.forEach((value, i) => expect(weights[i]).toBeCloseTo(value, 9))
  })
})
