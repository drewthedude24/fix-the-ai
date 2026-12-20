/** How many numbers a brain of this shape has. layerSizes lists the inputs first, for example [12, 16, 16, 2]. */
export function weightCount(layerSizes: number[]): number {
  let count = 0
  for (let layer = 0; layer < layerSizes.length - 1; layer++) {
    // A neuron has one weight per input, plus one bias.
    count += (layerSizes[layer] + 1) * layerSizes[layer + 1]
  }
  return count
}

/** Runs the inputs through every layer and returns the last layer's outputs. */
export function forward(
  weights: Float64Array,
  layerSizes: number[],
  inputs: number[],
): number[] {
  let values = inputs
  let position = 0 // how far we have read into the flat list of numbers
  const lastLayer = layerSizes.length - 2

  for (let layer = 0; layer <= lastLayer; layer++) {
    const nInputs = layerSizes[layer]
    const nNeurons = layerSizes[layer + 1]

    // This layer's numbers: a grid of weights (one row per neuron), then one bias per neuron.
    const gridStart = position
    const biasStart = position + nNeurons * nInputs
    position = biasStart + nNeurons

    const next: number[] = []
    for (let neuron = 0; neuron < nNeurons; neuron++) {
      // Each neuron: its weighted sum of the inputs, plus its bias.
      let total = 0
      for (let i = 0; i < nInputs; i++) {
        total += weights[gridStart + neuron * nInputs + i] * values[i]
      }
      total += weights[biasStart + neuron]

      if (layer === lastLayer) {
        next.push(Math.tanh(total)) // outputs are squashed to between -1 and 1
      } else {
        next.push(Math.max(0, total)) // ReLU: negative totals become 0
      }
    }
    values = next
  }

  return values
}
