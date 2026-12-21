"""Writes reference/golden/golf.json: holes, shots, plays and a short training run that the
TypeScript port must reproduce. Run `python3 reference/make_golden_golf.py` after changing golf.py.
"""

from dataclasses import asdict

import numpy as np

import golf
from golden_files import GOLDEN_DIR, write_json
from network import weight_count
from rng import make_random, normal
from trainer import train

REWARDS = [
    {"closer": 10, "hole": 0, "stroke": 0, "water": -10},
    {"closer": 0, "hole": 10, "stroke": -3, "water": -10},
]
TRAINER_ROUNDS = 5


def hole_data(hole):
    data = asdict(hole)
    data["bunker"] = list(hole.bunker)
    data["pond"] = list(hole.pond)
    return data


def build_holes():
    return [hole_data(golf.new_hole(make_random(seed))) for seed in range(1, 6)]


def build_shots():
    """Single shots on one hole, with the senses before and the ball after. Four kinds, in turn:
    putts near the flag (some drop in), big hits near the flag (they fly past), short shots just
    before the pond (some splash) and shots out of the bunker."""
    hole = golf.new_hole(make_random(1))
    flag_x, flag_y = hole.flag_x, hole.flag_y
    pond_x, pond_y, pond_radius = hole.pond
    bunker_x, bunker_y, _ = hole.bunker
    r = make_random(13)
    cases = []
    for i in range(24):
        kind = i % 4
        if kind < 2:
            ball = golf.Ball(flag_x - 1 - r() * 4, flag_y + (r() - 0.5) * 4)
        elif kind == 2:
            ball = golf.Ball(pond_x - pond_radius - r() * 3, pond_y + (r() - 0.5) * 2)
        else:
            ball = golf.Ball(bunker_x + (r() - 0.5), bunker_y + (r() - 0.5))
        aim = r() * 2 - 1
        power = [r() * 0.4 - 1, r() * 0.5 + 0.5, r() * 0.6 - 0.95, r() * 2 - 1][kind]
        before = {"x": ball.x, "y": ball.y, "senses": [float(n) for n in golf.senses(hole, ball)]}
        events = golf.shoot(hole, ball, aim, power, make_random(100 + i))  # its own wobble, easy to replay
        after = {"x": ball.x, "y": ball.y, "strokes": ball.strokes, "holed": ball.holed}
        cases.append({"before": before, "aim": aim, "power": power, "events": events, "after": after})
    return {"hole": hole_data(hole), "cases": cases}


def build_plays():
    cases = []
    for i in range(6):
        r = make_random(40 + i)
        weights = [normal(r) * 0.8 for _ in range(weight_count(golf.LAYER_SIZES))]
        hole = golf.new_hole(make_random(50 + i))
        rewards = REWARDS[i % 2]
        score, success = golf.play(np.array(weights), hole, rewards)
        cases.append({"weights": weights, "hole": hole_data(hole), "rewards": rewards, "score": float(score), "success": success})
    return cases


def build_trainer():
    reports = []

    def save_report(round_number, weights, score, success):
        reports.append({"round": round_number, "score": float(score), "success": float(success)})

    weights = train(golf, REWARDS[1], 1, TRAINER_ROUNDS, save_report)
    return {"rewards": REWARDS[1], "seed": 1, "rounds": TRAINER_ROUNDS, "reports": reports, "weights": weights.tolist()}


def build_golf():
    return {
        "holes": build_holes(),
        "shots": build_shots(),
        "plays": build_plays(),
        "trainer": build_trainer(),
        "exam": [hole_data(hole) for hole in golf.exam_starts(REWARDS[0])],
    }


def main():
    GOLDEN_DIR.mkdir(exist_ok=True)
    write_json(GOLDEN_DIR / "golf.json", build_golf())


if __name__ == "__main__":
    main()
