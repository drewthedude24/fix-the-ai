/** Gradient descent: improve a network by following the slope of its mistake. Mirrors reference/sgd.py. */

/**
 * One example. Returns the loss (the mean of the squared differences between the
 * network's outputs and target) and the gradient, laid out like weights.
 */
export function lossAndGradient(
  weights: Float64Array,
  layerSizes: number[],
  inputs: number[],
  target: number[],
): { loss: number; gradient: Float64Array } {
  // Forward pass: same maths as forward in network.ts, but keep every layer's values for later.
  const layerValues: number[][] = [inputs] // the inputs, then each layer's outputs
  const gridStarts: number[] = [] // where each layer's grid begins in the flat list
  let position = 0
  for (let layer = 0; layer < layerSizes.length - 1; layer++) {
    const nInputs = layerSizes[layer]
    const nNeurons = layerSizes[layer + 1]
    const gridStart = position
    const biasStart = gridStart + nNeurons * nInputs
    gridStarts.push(gridStart)
    position = biasStart + nNeurons

    const values = layerValues[layer]
    const next: number[] = []
    for (let neuron = 0; neuron < nNeurons; neuron++) {
      let total = weights[biasStart + neuron]
      for (let i = 0; i < nInputs; i++) {
        total += weights[gridStart + neuron * nInputs + i] * values[i]
      }
      next.push(Math.tanh(total))
    }
    layerValues.push(next)
  }

  // Loss: how far the outputs are from the target, squared, averaged over the outputs.
  const outputs = layerValues[layerValues.length - 1]
  const difference = outputs.map((output, i) => output - target[i])
  let loss = 0
  for (const d of difference) {
    loss += d * d
  }
  loss /= outputs.length

  // Backward pass. slopeOfOutputs says how much the loss changes if this layer's outputs change.
  // For the last layer, the slope of the mean of squares is 2 * difference / count.
  let slopeOfOutputs = difference.map((d) => (2 * d) / outputs.length)
  const gradient = new Float64Array(weights.length)

  // Walk the layers last to first.
  for (let layer = layerSizes.length - 2; layer >= 0; layer--) {
    const nInputs = layerSizes[layer]
    const nNeurons = layerSizes[layer + 1]
    const gridStart = gridStarts[layer]
    const biasStart = gridStart + nNeurons * nInputs

    // Through tanh: the slope of tanh(total) is 1 - tanh(total)^2, and tanh(total) is the output.
    const layerOutputs = layerValues[layer + 1]
    const layerInputs = layerValues[layer]
    const slopeOfTotals = slopeOfOutputs.map(
      (slope, neuron) => slope * (1 - layerOutputs[neuron] ** 2),
    )

    // A bias adds straight into its neuron's total, so its slope is the total's slope.
    // A weight is multiplied by its input, so its slope is the total's slope times that input.
    for (let neuron = 0; neuron < nNeurons; neuron++) {
      gradient[biasStart + neuron] = slopeOfTotals[neuron]
      for (let i = 0; i < nInputs; i++) {
        gradient[gridStart + neuron * nInputs + i] =
          slopeOfTotals[neuron] * layerInputs[i]
      }
    }

    // Pass the slope back to the layer before: each input fed every neuron through its weight.
    const slopeOfInputs: number[] = []
    for (let i = 0; i < nInputs; i++) {
      let slope = 0
      for (let neuron = 0; neuron < nNeurons; neuron++) {
        slope +=
          weights[gridStart + neuron * nInputs + i] * slopeOfTotals[neuron]
      }
      slopeOfInputs.push(slope)
    }
    slopeOfOutputs = slopeOfInputs
  }

  return { loss, gradient }
}

/**
 * One step of plain gradient descent on a batch. Averages the loss and gradient over
 * the examples and returns the new weights and the average loss.
 */
export function trainingStep(
  weights: Float64Array,
  layerSizes: number[],
  examples: number[][],
  targets: number[][],
  learningRate: number,
): { weights: Float64Array; loss: number } {
  let totalLoss = 0
  const totalGradient = new Float64Array(weights.length)
  for (let e = 0; e < examples.length; e++) {
    const { loss, gradient } = lossAndGradient(
      weights,
      layerSizes,
      examples[e],
      targets[e],
    )
    totalLoss += loss
    for (let i = 0; i < weights.length; i++) {
      totalGradient[i] += gradient[i]
    }
  }

  // Step downhill: against the average gradient, scaled by the learning rate.
  const next = new Float64Array(weights.length)
  for (let i = 0; i < weights.length; i++) {
    next[i] = weights[i] - (learningRate * totalGradient[i]) / examples.length
  }
  return { weights: next, loss: totalLoss / examples.length }
}
