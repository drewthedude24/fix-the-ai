"""Trains one brain. Used by train_spinny.py and ported to src/levels/trainer.ts."""

import math
from dataclasses import replace

import numpy as np

from es import new_adam, practice_round
from network import weight_count
from parking_lot import LAYER_SIZES, drive, is_parked, new_car
from rng import make_random, normal

STARTS_PER_TRY = 6
TEST_STARTS = 60
TEST_EVERY = 5
WIN_PARKED = 0.95
MIN_ROUNDS = 20
START_WEIGHT_SPREAD = 0.3


def test_brain(weights, rewards, test_starts):
    """Drives the brain from every test start. Returns the numbers printed each report."""
    total_score = 0
    parked = 0
    crashed = 0
    total_turned = 0
    for start in test_starts:
        car = replace(start)
        total_score += drive(weights, car, rewards)
        parked += is_parked(car)
        crashed += car.crashed
        total_turned += car.turned
    n = len(test_starts)
    return total_score / n, parked / n, crashed / n, total_turned / n / (2 * math.pi)


def train(rewards, seed, rounds, report):
    """Trains one brain. Calls report(round_number, weights, results) each time it tests, where results is what test_brain returns. Returns the final weights."""
    random = make_random(seed)
    count = weight_count(LAYER_SIZES)
    weights = np.array([normal(random) * START_WEIGHT_SPREAD for _ in range(count)])
    adam = new_adam(count)
    test_starts = [new_car(random) for _ in range(TEST_STARTS)]

    for round_number in range(rounds + 1):
        if round_number % TEST_EVERY == 0:
            results = test_brain(weights, rewards, test_starts)
            report(round_number, weights, results)
            parked = results[1]
            if parked >= WIN_PARKED and round_number >= MIN_ROUNDS:
                break
        if round_number == rounds:
            break

        # One practice round. Every try drives from the same 6 fresh starts.
        starts = [new_car(random) for _ in range(STARTS_PER_TRY)]

        def score_of(try_weights):
            return sum(drive(try_weights, replace(start), rewards) for start in starts)

        weights = practice_round(weights, score_of, random, adam)

    return weights
