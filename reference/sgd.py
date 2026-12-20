"""Gradient descent: improve a network by following the slope of its mistake.

The loss says how wrong the network is on an example. The gradient says, for every
weight, which way and how strongly nudging that weight changes the loss.
Stepping every weight a little against its gradient makes the loss smaller.

Weights use the same flat layout as network.py: per layer a grid of weights
(one row per neuron), then that layer's biases. tanh in every layer.
"""

import numpy as np


def loss_and_gradient(weights, layer_sizes, inputs, target):
    """One example. Returns (loss, gradient).

    loss is the mean of the squared differences between the network's outputs and target.
    gradient has the same shape and layout as weights.
    """
    weights = np.asarray(weights, dtype=float)

    # Forward pass: same maths as network.forward, but keep every layer's values for later.
    layer_values = [np.asarray(inputs, dtype=float)]  # the inputs, then each layer's outputs
    grid_starts = []  # where each layer's grid begins in the flat list
    position = 0
    for n_inputs, n_neurons in zip(layer_sizes, layer_sizes[1:]):
        grid_starts.append(position)
        grid = weights[position : position + n_neurons * n_inputs].reshape(n_neurons, n_inputs)
        position += n_neurons * n_inputs
        biases = weights[position : position + n_neurons]
        position += n_neurons

        totals = grid @ layer_values[-1] + biases
        layer_values.append(np.tanh(totals))

    # Loss: how far the outputs are from the target, squared, averaged over the outputs.
    outputs = layer_values[-1]
    difference = outputs - np.asarray(target, dtype=float)
    loss = np.mean(difference**2)

    # Backward pass. slope_of_outputs says how much the loss changes if this layer's outputs change.
    # For the last layer, the slope of the mean of squares is 2 * difference / count.
    slope_of_outputs = 2 * difference / len(outputs)
    gradient = np.zeros(len(weights))

    # Walk the layers last to first.
    for layer in reversed(range(len(layer_sizes) - 1)):
        n_inputs = layer_sizes[layer]
        n_neurons = layer_sizes[layer + 1]
        grid_start = grid_starts[layer]
        bias_start = grid_start + n_neurons * n_inputs

        # Through tanh: the slope of tanh(total) is 1 - tanh(total)^2, and tanh(total) is the output.
        outputs = layer_values[layer + 1]
        slope_of_totals = slope_of_outputs * (1 - outputs**2)

        # A bias adds straight into its neuron's total, so its slope is the total's slope.
        gradient[bias_start : bias_start + n_neurons] = slope_of_totals

        # A weight is multiplied by its input, so its slope is the total's slope times that input.
        layer_inputs = layer_values[layer]
        weight_slopes = np.outer(slope_of_totals, layer_inputs)
        gradient[grid_start:bias_start] = weight_slopes.flatten()

        # Pass the slope back to the layer before: each input fed every neuron through its weight.
        grid = weights[grid_start:bias_start].reshape(n_neurons, n_inputs)
        slope_of_outputs = grid.T @ slope_of_totals

    return loss, gradient


def training_step(weights, layer_sizes, examples, targets, learning_rate):
    """One step of plain gradient descent on a batch.

    Averages the loss and gradient over the examples and returns (new_weights, average_loss),
    where new_weights = weights - learning_rate * average_gradient.
    """
    total_loss = 0.0
    total_gradient = np.zeros(len(weights))
    for inputs, target in zip(examples, targets):
        loss, gradient = loss_and_gradient(weights, layer_sizes, inputs, target)
        total_loss += loss
        total_gradient += gradient

    average_loss = total_loss / len(examples)
    average_gradient = total_gradient / len(examples)

    # Step downhill: against the gradient, scaled by the learning rate.
    new_weights = weights - learning_rate * average_gradient
    return new_weights, average_loss
