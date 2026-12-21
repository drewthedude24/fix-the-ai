"""Watch Chip learn to play golf, then take the Test.

Example: python3 reference/train_golf.py --closer 0 --hole 10 --stroke -3 --water -10 --seed 1
"""

import argparse
import time

import golf
from trainer import MIN_ROUNDS, STOP_AT_SUCCESS, exam, train


def describe(weights, rewards):
    """Strokes, splashes and the shortest shot on each exam hole, so we can see what Chip does."""
    for hole in golf.exam_starts(rewards):
        ball = golf.Ball(hole.tee_x, hole.tee_y)
        random = golf.make_random(hole.seed)
        shots = []
        splashes = 0
        while not ball.holed and ball.strokes < golf.MAX_STROKES:
            aim, power = golf.forward(weights, golf.LAYER_SIZES, golf.senses(hole, ball))
            x, y = ball.x, ball.y
            events = golf.shoot(hole, ball, float(aim), float(power), random)
            splashes += events["water"]
            shots.append(((ball.x - x) ** 2 + (ball.y - y) ** 2) ** 0.5)
        result = "holed" if ball.holed else "not holed"
        lengths = " ".join(f"{s:.1f}" for s in shots[:6])
        print(f"  {result} in {ball.strokes} strokes, {splashes} splashes, shots: {lengths}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--closer", type=float, default=10)
    parser.add_argument("--hole", type=float, default=0)
    parser.add_argument("--stroke", type=float, default=0)
    parser.add_argument("--water", type=float, default=-10)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--rounds", type=int, default=200)
    args = parser.parse_args()

    rewards = {"closer": args.closer, "hole": args.hole, "stroke": args.stroke, "water": args.water}
    last = {}  # the most recent report: its round number and share of pars
    began = time.time()

    def print_report(round_number, weights, score, pars):
        print(f"round {round_number:3d}  score {score:7.2f}  par {pars:4.0%}", flush=True)
        last["round"] = round_number
        last["pars"] = pars

    weights = train(golf, rewards, args.seed, args.rounds, print_report)

    # Training stops early only when the last report reached the stop. Otherwise it ran out of rounds.
    stopped = last["pars"] >= STOP_AT_SUCCESS
    round_number = last["round"] if stopped and last["round"] >= MIN_ROUNDS else args.rounds
    seconds = time.time() - began
    print(f"{'Made par' if stopped else 'Did not make par'} after {round_number} rounds ({seconds:.0f} seconds)")

    # The Test: holes it never practised on.
    results = exam(golf, weights, rewards)
    print(f"Test: par or better on {sum(results)} of {len(results)}")
    describe(weights, rewards)


if __name__ == "__main__":
    main()
