"""Evolution strategy: improve a list of numbers by trial and error.

It knows nothing about cars. The caller gives it a score(weights) function.
One practice round: try random nudges both ways, then move toward the ones that scored best.
"""

import numpy as np

from rng import normal

NUDGES = 32  # random directions tried each round (each is tried added and subtracted)
NOISE = 0.1  # how big a nudge is
STEP_SIZE = 0.1  # how far Adam moves the weights each round
BETA1 = 0.9
BETA2 = 0.999
EPSILON = 1e-8


def new_adam(count):
    """Adam's memory: a running average of the direction, of its square, and a round counter.

    Adam makes steady directions move faster and jittery ones slower,
    so each weight gets a sensible step size without hand tuning.
    """
    return {"average": np.zeros(count), "average_square": np.zeros(count), "rounds": 0}


def practice_round(weights, score, random, adam):
    """Returns the improved weights. score(weights) must return a number, higher is better."""
    count = len(weights)

    # Random nudges: one bell-curve number per weight.
    nudges = np.array([[normal(random) for _ in range(count)] for _ in range(NUDGES)])

    # Try every nudge added (+1) and subtracted (-1).
    signs = []
    nudge_of_try = []
    scores = []
    for nudge in nudges:
        for sign in (1, -1):
            signs.append(sign)
            nudge_of_try.append(nudge)
            scores.append(score(weights + sign * NOISE * nudge))
    tries = len(scores)

    # Ranks instead of raw scores, so one huge score cannot dominate: worst -0.5, best 0.5.
    order = np.argsort(scores, kind="stable")
    ranks = np.zeros(tries)
    ranks[order] = np.arange(tries) / (tries - 1) - 0.5

    # Move toward the nudges that scored well, away from the ones that scored badly.
    direction = np.zeros(count)
    for rank, sign, nudge in zip(ranks, signs, nudge_of_try):
        direction += rank * sign * nudge
    direction /= tries * NOISE

    # Adam step.
    adam["rounds"] += 1
    adam["average"] = BETA1 * adam["average"] + (1 - BETA1) * direction
    adam["average_square"] = BETA2 * adam["average_square"] + (1 - BETA2) * direction**2
    average = adam["average"] / (1 - BETA1 ** adam["rounds"])  # fix the start-up bias toward 0
    average_square = adam["average_square"] / (1 - BETA2 ** adam["rounds"])
    return weights + STEP_SIZE * average / (np.sqrt(average_square) + EPSILON)
