"""Checks the Espresso and Crammer levels: trains seeds 1 to 6 on each setting and prints what happened.

Example: python3 reference/check_curve_levels.py
The numbers are in docs/decisions/004-curve-world.md.
"""

from multiprocessing import Pool

import numpy as np

from curve import MIN_ROUNDS, WIN_EXAM, exam_points, layer_sizes, practice_points, train
from network import forward

ESPRESSO = {"points": 20, "noise": 0, "neurons": 8}
CRAMMER = {"coffee": 5, "noise": 0.12, "neurons": 16}
CASES = [
    ("Espresso broken, 8 cups", {**ESPRESSO, "coffee": 8}),
    ("Espresso fixed, 4 cups", {**ESPRESSO, "coffee": 4}),
    ("Espresso fixed, 5 cups", {**ESPRESSO, "coffee": 5}),
    ("Espresso too low, 0 cups", {**ESPRESSO, "coffee": 0}),
    ("Crammer broken, 5 points", {**CRAMMER, "points": 5}),
    ("Crammer wrong fix, 10 points", {**CRAMMER, "points": 10}),
    ("Crammer fixed, 20 points", {**CRAMMER, "points": 20}),
    ("Crammer fixed, 40 points", {**CRAMMER, "points": 40}),
]
SEEDS = range(1, 7)
ROUNDS = 200


def curve_at_exam(weights, sizes):
    """The network's answer at every exam point."""
    xs, _ = exam_points()
    return np.array([forward(weights, sizes, [x])[0] for x in xs])


def run(case):
    """Trains one seed. Returns the numbers for one table row."""
    settings, seed = case
    sizes = layer_sizes(settings["neurons"])
    reports = []
    weights = train(settings, seed, ROUNDS, lambda r, w, practice, exam: reports.append((r, w, practice, exam)))

    # Practice loss: the mean squared miss on the practice points, at the end.
    xs, ys = practice_points(settings["points"], settings["noise"])
    practice_loss = np.mean([(forward(weights, sizes, [x])[0] - y) ** 2 for x, y in zip(xs, ys)])

    # Jump: how far the drawn curve moved, on average, between the last two pictures the player sees.
    jump = np.mean(np.abs(curve_at_exam(reports[-1][1], sizes) - curve_at_exam(reports[-2][1], sizes)))

    last_round, _, practice, exam = reports[-1]
    won = exam >= WIN_EXAM and last_round >= MIN_ROUNDS
    best_exam = max(report[3] for report in reports)
    return won, last_round, practice, exam, best_exam, practice_loss, jump


def main():
    cases = [(settings, seed) for _, settings in CASES for seed in SEEDS]
    with Pool() as pool:
        rows = pool.map(run, cases)

    for index, (name, settings) in enumerate(CASES):
        print(f"\n{name}  {settings}")
        print("seed  result         practice  exam  best exam  practice loss  jump")
        case_rows = rows[index * len(SEEDS) : (index + 1) * len(SEEDS)]
        for seed, (won, last_round, practice, exam, best_exam, practice_loss, jump) in zip(SEEDS, case_rows):
            result = f"won at {last_round}" if won else "no win in 200"
            print(
                f"{seed:4d}  {result:13s}  {practice:8.0%}  {exam:4.0%}  {best_exam:9.0%}"
                f"  {practice_loss:13.1e}  {jump:.3f}"
            )
        print(f"wins: {sum(row[0] for row in case_rows)} of {len(SEEDS)}")


if __name__ == "__main__":
    main()
