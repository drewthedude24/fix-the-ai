"""Watch Spinny learn to park.

Example: python3 reference/train_spinny.py --moving 0 --closer 10 --inside 10 --crashing -10 --seed 1
"""

import argparse
import time

from trainer import MIN_ROUNDS, WIN_PARKED, train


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
    last = {}  # the most recent report: its round number and share parked
    began = time.time()

    def print_report(round_number, weights, results):
        score, parked, crashed, loops = results
        print(
            f"round {round_number:3d}  score {score:7.2f}  parked {parked:4.0%}"
            f"  crashed {crashed:4.0%}  loops {loops:.2f}",
            flush=True,
        )
        last["round"] = round_number
        last["parked"] = parked

    train(rewards, args.seed, args.rounds, print_report)

    # Training stops early only when the last report was a win. Otherwise it ran out of rounds.
    won = last["parked"] >= WIN_PARKED
    round_number = last["round"] if won and last["round"] >= MIN_ROUNDS else args.rounds
    minutes = (time.time() - began) / 60
    result = "Parked" if won else "Did not park"
    print(f"{result} after {round_number} rounds ({minutes:.1f} minutes)")


if __name__ == "__main__":
    main()
