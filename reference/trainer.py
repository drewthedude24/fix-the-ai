"""Trains one brain in any world. Used by train_spinny.py and ported to src/levels/trainer.ts.

A world is a module (or any object) that provides exactly:
    LAYER_SIZES                      the brain's shape
    new_start(random, settings)      a fresh practice start: whatever one attempt begins from, map included
    play(weights, start, settings)   plays one attempt from a copy of start, returns (score, success)
    exam_starts(settings)            the fixed starts of the Test, the same for every player
"""

import numpy as np

from es import new_adam, practice_round
from network import weight_count
from rng import make_random, normal

STARTS_PER_TRY = 6
CHECK_STARTS = 60
CHECK_EVERY = 5
STOP_AT_SUCCESS = 0.95
MIN_ROUNDS = 20
START_WEIGHT_SPREAD = 0.3


def check_brain(world, weights, settings, check_starts):
    """Plays the brain from every check start. Returns the average score and the share of successes."""
    total_score = 0
    successes = 0
    for start in check_starts:
        score, success = world.play(weights, start, settings)
        total_score += score
        successes += success
    n = len(check_starts)
    return total_score / n, successes / n


def train(world, settings, seed, rounds, report):
    """Trains one brain on practice starts. Returns the final weights.

    Every CHECK_EVERY rounds it calls report(round_number, weights, score, success), where score is the
    average score and success the share of successes over the same fixed practice check starts.
    """
    random = make_random(seed)
    count = weight_count(world.LAYER_SIZES)
    weights = np.array([normal(random) * START_WEIGHT_SPREAD for _ in range(count)])
    adam = new_adam(count)
    check_starts = [world.new_start(random, settings) for _ in range(CHECK_STARTS)]

    for round_number in range(rounds + 1):
        if round_number % CHECK_EVERY == 0:
            score, success = check_brain(world, weights, settings, check_starts)
            report(round_number, weights, score, success)
            if success >= STOP_AT_SUCCESS and round_number >= MIN_ROUNDS:
                break
        if round_number == rounds:
            break

        # One practice round. Every try plays from the same 6 fresh starts.
        starts = [world.new_start(random, settings) for _ in range(STARTS_PER_TRY)]

        def score_of(try_weights):
            return sum(world.play(try_weights, start, settings)[0] for start in starts)

        weights = practice_round(weights, score_of, random, adam)

    return weights


def exam(world, weights, settings):
    """The Test: plays each exam start once. Returns True or False for each, in order."""
    return [world.play(weights, start, settings)[1] for start in world.exam_starts(settings)]
