import numpy as np

from network import forward, weight_count
from rng import make_random
from sgd import loss_and_gradient, training_step


def random_weights(layer_sizes, seed):
    random = make_random(seed)
    return np.array([random() * 2 - 1 for _ in range(weight_count(layer_sizes))])


def numerical_gradient(weights, layer_sizes, inputs, target):
    # Nudge each weight up and down by a tiny amount and see how the loss changes.
    nudge = 1e-6
    gradient = np.zeros(len(weights))
    for i in range(len(weights)):
        up = weights.copy()
        up[i] += nudge
        down = weights.copy()
        down[i] -= nudge
        loss_up, _ = loss_and_gradient(up, layer_sizes, inputs, target)
        loss_down, _ = loss_and_gradient(down, layer_sizes, inputs, target)
        gradient[i] = (loss_up - loss_down) / (2 * nudge)
    return gradient


def test_gradient_matches_numerical_gradient():
    for layer_sizes, inputs, target in [
        ([2, 3, 2], [0.5, -0.3], [0.2, -0.6]),
        ([1, 8, 8, 1], [0.7], [-0.4]),
    ]:
        weights = random_weights(layer_sizes, seed=3)
        _, gradient = loss_and_gradient(weights, layer_sizes, inputs, target)
        expected = numerical_gradient(weights, layer_sizes, inputs, target)
        assert gradient.shape == weights.shape
        assert np.max(np.abs(gradient - expected)) < 1e-6


def test_loss_matches_network_forward():
    layer_sizes = [2, 3, 2]
    weights = random_weights(layer_sizes, seed=4)
    inputs = [0.5, -0.3]
    target = np.array([0.2, -0.6])
    loss, _ = loss_and_gradient(weights, layer_sizes, inputs, target)
    outputs = forward(weights, layer_sizes, inputs)
    assert abs(loss - np.mean((outputs - target) ** 2)) < 1e-12


# Toy problem: fit y = sin(3x), scaled into -0.8..0.8, at 8 points.
TOY_LAYERS = [1, 8, 1]
TOY_XS = [[-1 + 2 * i / 7] for i in range(8)]
TOY_YS = [[0.8 * np.sin(3 * x[0])] for x in TOY_XS]


def toy_losses(learning_rate, steps):
    weights = random_weights(TOY_LAYERS, seed=7)
    losses = []
    for _ in range(steps):
        weights, loss = training_step(weights, TOY_LAYERS, TOY_XS, TOY_YS, learning_rate)
        losses.append(loss)
    return losses


def test_small_learning_rate_reduces_the_loss():
    losses = toy_losses(learning_rate=0.1, steps=200)
    assert losses[-1] < losses[0] / 2


def test_far_too_high_learning_rate_makes_the_loss_worse():
    # The steps overshoot so far that the loss ends higher than where it started.
    losses = toy_losses(learning_rate=50, steps=50)
    assert max(losses) > losses[0]
    assert losses[-1] > losses[0]
