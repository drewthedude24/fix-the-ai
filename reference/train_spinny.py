"""Watch Spinny learn to park.

Example: python3 reference/train_spinny.py --moving 0 --closer 10 --inside 10 --crashing -10 --seed 1
"""

import argparse
import math
import time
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--moving", type=float, default=10)
    parser.add_argument("--closer", type=float, default=0)
    parser.add_argument("--inside", type=float, default=0)
    parser.add_argument("--crashing", type=float, default=-10)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--rounds", type=int, default=200)
    args = parser.parse_args()

    rewards = {
        "moving": args.moving,
        "closer": args.closer,
        "inside": args.inside,
        "crashing": args.crashing,
    }
    random = make_random(args.seed)
    count = weight_count(LAYER_SIZES)
    weights = np.array([normal(random) * START_WEIGHT_SPREAD for _ in range(count)])
    adam = new_adam(count)
    test_starts = [new_car(random) for _ in range(TEST_STARTS)]
    began = time.time()

    for round_number in range(args.rounds + 1):
        if round_number % TEST_EVERY == 0:
            score, parked, crashed, loops = test_brain(weights, rewards, test_starts)
            print(
                f"round {round_number:3d}  score {score:7.2f}  parked {parked:4.0%}"
                f"  crashed {crashed:4.0%}  loops {loops:.2f}",
                flush=True,
            )
            if parked >= WIN_PARKED and round_number >= MIN_ROUNDS:
                break
        if round_number == args.rounds:
            break

        # One practice round. Every try drives from the same 6 fresh starts.
        starts = [new_car(random) for _ in range(STARTS_PER_TRY)]

        def score_of(try_weights):
            return sum(drive(try_weights, replace(start), rewards) for start in starts)

        weights = practice_round(weights, score_of, random, adam)

    minutes = (time.time() - began) / 60
    result = "Parked" if parked >= WIN_PARKED else "Did not park"
    print(f"{result} after {round_number} rounds ({minutes:.1f} minutes)")


if __name__ == "__main__":
    main()
