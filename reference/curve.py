"""The curve world: a network learns to draw a hidden curve from a few dots.

A hidden true curve y = f(x) runs across x from -1 to 1. The network practices
on points along it (maybe shaken by noise) with plain gradient descent. Then it
takes the exam: points exactly on the true curve, which it never practiced on.
Ported to src/sim/curve.ts and src/levels/curveTrainer.ts.

Settings, all plain numbers from the level:
- coffee: cups of coffee. Each cup doubles the learning rate.
- points: how many practice points.
- noise: how far, on average, each practice point is shaken off the curve.
- neurons: how many neurons in the one hidden layer.
"""

import math

import numpy as np

from network import forward, weight_count
from rng import make_random, normal
from sgd import training_step

DATA_SEED = 7  # the practice points depend only on the settings, never on the brain's seed
EXAM_POINTS = 41
TOLERANCE = 0.1  # an answer this close to the right y counts as right
# Odd on purpose: a curve that flips back and forth every step then shows its other side at each report.
STEPS_PER_ROUND = 25
TEST_EVERY = 5
WIN_EXAM = 0.9
MIN_ROUNDS = 20
START_WEIGHT_SPREAD = 0.5


def true_curve(x):
    """The hidden answer. Stays inside -0.8 to 0.8, where tanh can reach."""
    return 0.6 * math.sin(3 * x) + 0.2 * x


def learning_rate(coffee):
    """Each cup of coffee doubles the learning rate. 7 cups is a rate of 1."""
    return 2 ** (coffee - 7)


def layer_sizes(neurons):
    """One input (x), one hidden layer, one output (y)."""
    return [1, neurons, 1]


def practice_points(count, noise):
    """count points spread evenly over -1 to 1, each shaken off the curve by noise. Returns (xs, ys)."""
    random = make_random(DATA_SEED)
    xs = [-1 + 2 * (i + 0.5) / count for i in range(count)]
    ys = [true_curve(x) + noise * normal(random) for x in xs]
    return xs, ys


def exam_points():
    """The exam: points exactly on the true curve, evenly spread from -1 to 1. Returns (xs, ys)."""
    xs = [-1 + 2 * i / (EXAM_POINTS - 1) for i in range(EXAM_POINTS)]
    ys = [true_curve(x) for x in xs]
    return xs, ys


def share_right(weights, sizes, xs, ys):
    """The share of points where the network's answer is within TOLERANCE of y."""
    right = 0
    for x, y in zip(xs, ys):
        answer = forward(weights, sizes, [x])[0]
        right += abs(answer - y) < TOLERANCE
    return right / len(xs)


def train(settings, seed, rounds, report):
    """Trains one brain. Calls report(round_number, weights, practice, exam) each time it tests,
    where practice and exam are the shares of practice and exam points it got right.
    Returns the final weights."""
    sizes = layer_sizes(settings["neurons"])
    rate = learning_rate(settings["coffee"])
    practice_xs, practice_ys = practice_points(settings["points"], settings["noise"])
    exam_xs, exam_ys = exam_points()

    # Start from small random weights. The seed only changes this starting brain.
    random = make_random(seed)
    weights = np.array([normal(random) * START_WEIGHT_SPREAD for _ in range(weight_count(sizes))])

    # training_step wants every input and every target as a list.
    examples = [[x] for x in practice_xs]
    targets = [[y] for y in practice_ys]

    for round_number in range(rounds + 1):
        if round_number % TEST_EVERY == 0:
            practice = share_right(weights, sizes, practice_xs, practice_ys)
            exam = share_right(weights, sizes, exam_xs, exam_ys)
            report(round_number, weights, practice, exam)
            if exam >= WIN_EXAM and round_number >= MIN_ROUNDS:
                break
        if round_number == rounds:
            break

        # One practice round: a few steps of plain gradient descent on all the practice points at once.
        for _ in range(STEPS_PER_ROUND):
            weights, _ = training_step(weights, sizes, examples, targets, rate)

    return weights
