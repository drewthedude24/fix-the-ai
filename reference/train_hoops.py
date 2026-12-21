"""Watch Brick learn to shoot, then take the Test.

Example: python3 reference/train_hoops.py --score 10 --close 7 --airball -1 --seed 1
"""

import argparse
import time

import hoops
from trainer import MIN_ROUNDS, STOP_AT_SUCCESS, exam, train


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--score", type=float, default=10)
    parser.add_argument("--close", type=float, default=0)
    parser.add_argument("--airball", type=float, default=-10)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--rounds", type=int, default=200)
    args = parser.parse_args()

    settings = {"score": args.score, "close": args.close, "airball": args.airball}
    last = {}  # the most recent report: its round number and share of spots with a basket
    began = time.time()

    def print_report(round_number, weights, score, success):
        print(f"round {round_number:3d}  score {score:6.2f}  scored {success:4.0%}", flush=True)
        last["round"] = round_number
        last["success"] = success

    weights = train(hoops, settings, args.seed, args.rounds, print_report)

    # Training stops early only when the last report reached the stop. Otherwise it ran out of rounds.
    stopped = last["success"] >= STOP_AT_SUCCESS
    round_number = last["round"] if stopped and last["round"] >= MIN_ROUNDS else args.rounds
    minutes = (time.time() - began) / 60
    print(f"{'Learned' if stopped else 'Did not learn'} after {round_number} rounds ({minutes:.1f} minutes)")

    # The Test: spots it never practised from. Show what every shot did there.
    for spot in hoops.exam_starts(settings):
        shots = hoops.shoot_attempt(weights, spot)
        made = sum(shot.made for shot in shots)
        rim = sum(shot.touched and not shot.made for shot in shots)
        misses = " ".join(f"{shot.miss:+.2f}" for shot in shots)
        print(f"  {spot.distance:.2f} m: made {made} of {len(shots)}, hit rim or board {rim}, came down at {misses}")
    results = exam(hoops, weights, settings)
    print(f"Test: passed {sum(results)} of {len(results)}")


if __name__ == "__main__":
    main()
