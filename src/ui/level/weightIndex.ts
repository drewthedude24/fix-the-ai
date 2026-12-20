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
