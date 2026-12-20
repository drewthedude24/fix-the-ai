/** Where one weight sits in the flat list: the layer's grid starts after all earlier layers' weights and biases. */
export function weightIndex(
  layerSizes: number[],
  layer: number,
  neuron: number,
  input: number,
): number {
  let start = 0
  for (let before = 0; before < layer; before++) {
    start += (layerSizes[before] + 1) * layerSizes[before + 1]
  }
  return start + neuron * layerSizes[layer] + input
}

/** How a weight's line looks: strong weights are thick and solid, weak ones almost vanish. */
export function lineLook(weight: number): {
  positive: boolean
  opacity: number
  width: number
} {
  const strength = Math.min(Math.abs(weight) / 2, 1)
  return {
    positive: weight >= 0,
    opacity: strength ** 2,
    width: 0.3 + strength,
  }
}
