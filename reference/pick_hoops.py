"""Which brain would the game Test? Trains seeds 1 to 6 like the browser does, then picks the same way.

The game (src/workers/useTraining.ts and history.ts) trains six brains at once and keeps every report.
When one brain reaches the stop, the others are stopped. Afterwards it shows, and Tests, the report
with the highest share of practice successes, ties going to the higher score, then to the earlier one.
So a lucky early brain can be Tested even when every final brain is bad. This script checks for that.

Example: python3 reference/pick_hoops.py --score 10 --close 0 --airball -10
"""

import argparse
from multiprocessing import Pool

import hoops
from trainer import MIN_ROUNDS, STOP_AT_SUCCESS, exam, train

SEEDS = [1, 2, 3, 4, 5, 6]
WIN_AT = 0.8  # same as winAt in src/levels/worlds/hoops.ts


def train_one(job):
    """Trains one seed. Returns its reports, each (round, success, score, weights), and its final weights."""
    settings, seed = job
    reports = []

    def keep(round_number, weights, score, success):
        reports.append((round_number, success, score, weights.copy()))

    final = train(hoops, settings, seed, 200, keep)
    return reports, final


def kinds(weights, settings):
    """How the Test's shots went: (made, bricked off the rim or board, airballed)."""
    shots = [shot for spot in hoops.exam_starts(settings) for shot in hoops.shoot_attempt(weights, spot)]
    made = sum(shot.made for shot in shots)
    bricks = sum(shot.touched and not shot.made for shot in shots)
    return made, bricks, len(shots) - made - bricks


def game_pick(all_reports):
    """The report the game would show after training: (seed, round, success, score, weights)."""
    # The game stops every brain once one reaches the stop. Roughly, they all reach the same round.
    stops = [r[0] for reports in all_reports for r in reports if r[1] >= STOP_AT_SUCCESS and r[0] >= MIN_ROUNDS]
    last_round = min(stops) if stops else 200
    best = None
    # Round by round, seed by seed, as the game adds them. A later one wins only if strictly better.
    for round_number in range(0, last_round + 1, 5):
        for seed, reports in zip(SEEDS, all_reports):
            for r in reports:
                if r[0] != round_number:
                    continue
                if best is None or r[1] > best[2] or (r[1] == best[2] and r[2] > best[3]):
                    best = (seed, r[0], r[1], r[2], r[3])
    return best


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--score", type=float, default=10)
    parser.add_argument("--close", type=float, default=0)
    parser.add_argument("--airball", type=float, default=-10)
    args = parser.parse_args()
    settings = {"score": args.score, "close": args.close, "airball": args.airball}

    with Pool(len(SEEDS)) as pool:
        trained = pool.map(train_one, [(settings, seed) for seed in SEEDS])
    all_reports = [reports for reports, _ in trained]

    # Each seed's final brain, on the Test.
    print(f"settings {settings}")
    passes = []
    for seed, (reports, final) in zip(SEEDS, trained):
        results = exam(hoops, final, settings)
        passes.append(sum(results))
        last_round, success = reports[-1][0], reports[-1][1]
        made, bricks, airballs = kinds(final, settings)
        print(f"  seed {seed}: last round {last_round:3d}, practice {success:4.0%}, Test {sum(results)} of {len(results)}, "
              f"shots made {made}, bricked {bricks}, airballed {airballs}")
    winners = sum(p / hoops.EXAM_STARTS >= WIN_AT for p in passes)
    print(f"  final brains passing: {winners} of {len(SEEDS)}")

    # The one the game would Test.
    seed, round_number, success, score, weights = game_pick(all_reports)
    results = exam(hoops, weights, settings)
    made, bricks, airballs = kinds(weights, settings)
    verdict = "PASS" if sum(results) / len(results) >= WIN_AT else "fail"
    print(f"  game picks seed {seed} round {round_number} (practice {success:.0%}, score {score:.2f}): "
          f"Test {sum(results)} of {len(results)} {verdict}, shots made {made}, bricked {bricks}, airballed {airballs}")


if __name__ == "__main__":
    main()
