import math

import numpy as np

from network import forward, weight_count


def test_weight_count_for_spinny():
    # 12 senses -> 16 -> 16 -> 2 outputs
    assert weight_count([12, 16, 16, 2]) == (12 + 1) * 16 + (16 + 1) * 16 + (16 + 1) * 2 == 514


def test_forward_matches_numbers_worked_by_hand():
    # A brain with 2 inputs, 2 hidden neurons and 1 output.
    weights = np.array(
        [
            1.0, 2.0,   # hidden neuron A: weights
            -1.0, 1.0,  # hidden neuron B: weights
            0.5, 0.0,   # hidden biases for A and B
            1.0, -2.0,  # output neuron: weights
            0.25,       # output bias
        ]
    )
    inputs = [1.0, 0.5]

    # A: 1*1 + 2*0.5 + 0.5 = 2.5   -> ReLU keeps 2.5
    # B: -1*1 + 1*0.5 + 0  = -0.5  -> ReLU makes it 0
    # output: 1*2.5 - 2*0 + 0.25 = 2.75 -> tanh
    output = forward(weights, [2, 2, 1], inputs)

    assert output.shape == (1,)
    assert math.isclose(output[0], math.tanh(2.75))


def test_outputs_stay_between_minus_1_and_1():
    sizes = [12, 16, 16, 2]
    weights = np.linspace(-5, 5, weight_count(sizes))
    output = forward(weights, sizes, np.ones(12))
    assert np.all(np.abs(output) <= 1)
