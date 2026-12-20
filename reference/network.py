"""A small neural network.

The brain is a stack of layers. Every neuron in a layer does the same thing:
multiply each input by a weight, add them up, add a bias, then squash the result.

All of the brain's numbers (weights and biases) live in one flat list,
so training code can change them without knowing the brain's shape.
"""

import numpy as np


def weight_count(layer_sizes):
    """How many numbers a brain of this shape has.

    layer_sizes lists the size of each layer, inputs first, for example [12, 16, 16, 2].
    A neuron has one weight per input, plus one bias.
    """
    count = 0
    for inputs, neurons in zip(layer_sizes, layer_sizes[1:]):
        count += (inputs + 1) * neurons
    return count


def forward(weights, layer_sizes, inputs):
    """Runs the inputs through every layer and returns the last layer's outputs."""
    values = np.asarray(inputs, dtype=float)
    position = 0  # how far we have read into the flat list of numbers
    last_layer = len(layer_sizes) - 2

    for layer, (n_inputs, n_neurons) in enumerate(zip(layer_sizes, layer_sizes[1:])):
        # This layer's numbers: a grid of weights (one row per neuron), then one bias per neuron.
        grid = weights[position : position + n_neurons * n_inputs].reshape(n_neurons, n_inputs)
        position += n_neurons * n_inputs
        biases = weights[position : position + n_neurons]
        position += n_neurons

        # Each neuron: its weighted sum of the inputs, plus its bias.
        totals = grid @ values + biases

        if layer == last_layer:
            values = np.tanh(totals)  # outputs are squashed to between -1 and 1
        else:
            values = np.maximum(0, totals)  # ReLU: negative totals become 0

    return values
