"""Watch Cheddar practise finding cheese, then take the Test and see where he ends up.

Example: python3 reference/train_cheddar.py --spots 1 --found 10 --seed 1
"""

import argparse
import math
import time
from dataclasses import replace

import kitchen
from trainer import exam, train


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--spots", type=int, default=1)
    parser.add_argument("--found", type=float, default=10)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--rounds", type=int, default=200)
    args = parser.parse_args()

    settings = {"spots": args.spots, "found": args.found}
    began = time.time()

    def print_report(round_number, weights, score, found):
        print(f"round {round_number:3d}  score {score:6.2f}  found {found:4.0%}", flush=True)

    weights = train(kitchen, settings, args.seed, args.rounds, print_report)
    print(f"Trained in {(time.time() - began) / 60:.1f} minutes")

    # The Test: the cheese at each of the 8 spots. Show where he ends up each time.
    results = exam(kitchen, weights, settings)
    corner_x, corner_y = kitchen.CHEESE_SPOTS[0]
    for start, found in zip(kitchen.exam_starts(settings), results):
        mouse = replace(start)
        kitchen.run_attempt(weights, mouse)
        to_corner = math.hypot(mouse.x - corner_x, mouse.y - corner_y)
        to_cheese = kitchen.distance_to_cheese(mouse)
        print(
            f"cheese at ({start.cheese_x:4.1f}, {start.cheese_y:4.1f})  {'found ' if found else 'missed'}  "
            f"ended at ({mouse.x:4.1f}, {mouse.y:4.1f}): {to_cheese:4.1f} from the cheese, "
            f"{to_corner:4.1f} from the far corner"
        )
    print(f"Test: found cheese {sum(results)} of {len(results)}")


if __name__ == "__main__":
    main()
