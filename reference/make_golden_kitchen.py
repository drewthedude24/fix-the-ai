"""Writes reference/golden/kitchen.json: numbers the TypeScript port of the kitchen must reproduce.

Run `python3 reference/make_golden_kitchen.py` after changing kitchen.py.
"""

import math

import numpy as np

import kitchen
from golden_files import GOLDEN_DIR, write_json
from kitchen import LAYER_SIZES, blocked, exam_starts, new_start, play, senses, whisker_distance
from network import weight_count
from rng import make_random, normal
from trainer import train

SETTINGS = [{"spots": 1, "found": 10}, {"spots": 8, "found": 7}]
TRAINER_ROUNDS = 5


def mouse_dict(mouse):
    return {
        "x": float(mouse.x),
        "y": float(mouse.y),
        "angle": float(mouse.angle),
        "cheeseX": float(mouse.cheese_x),
        "cheeseY": float(mouse.cheese_y),
        "found": bool(mouse.found),
        "closest": float(mouse.closest),
        "bumps": mouse.bumps,
        "ticks": mouse.ticks,
    }


def build_starts():
    cases = []
    for settings in SETTINGS:
        random = make_random(3)
        cases.append({"settings": settings, "starts": [mouse_dict(new_start(random, settings)) for _ in range(5)]})
    return cases


def build_whiskers():
    r = make_random(11)
    cases = []
    for _ in range(20):
        x = 1 + r() * 28
        y = 1 + r() * 14
        angle = r() * 2 * math.pi - math.pi
        cases.append(
            {
                "x": x,
                "y": y,
                "angle": angle,
                "distance": float(whisker_distance(x, y, angle)),
                "blocked": bool(blocked(x, y)),
            }
        )
    return cases


def build_senses():
    r = make_random(12)
    cases = []
    for _ in range(10):
        mouse = kitchen.Mouse(1 + r() * 28, 1 + r() * 14, r() * 6 - 3, 1 + r() * 28, 1 + r() * 14)
        cases.append({"mouse": mouse_dict(mouse), "senses": [float(n) for n in senses(mouse)]})
    return cases


def build_plays():
    cases = []
    for i in range(6):
        settings = SETTINGS[i % 2]
        r = make_random(20 + i)
        weights = [normal(r) * 0.5 for _ in range(weight_count(LAYER_SIZES))]
        start = new_start(make_random(30 + i), settings)
        score, found = play(np.array(weights), start, settings)
        cases.append(
            {
                "weights": weights,
                "settings": settings,
                "start": mouse_dict(start),
                "score": float(score),
                "found": bool(found),
            }
        )
    return cases


def build_training():
    cases = []
    for seed, settings in enumerate(SETTINGS, start=1):
        reports = []

        def save_report(round_number, weights, score, success):
            reports.append({"round": round_number, "score": float(score), "success": float(success)})

        weights = train(kitchen, settings, seed, TRAINER_ROUNDS, save_report)
        cases.append(
            {
                "settings": settings,
                "seed": seed,
                "rounds": TRAINER_ROUNDS,
                "reports": reports,
                "weights": weights.tolist(),
            }
        )
    return cases


def build_kitchen():
    return {
        "starts": build_starts(),
        "whiskers": build_whiskers(),
        "senses": build_senses(),
        "plays": build_plays(),
        "training": build_training(),
        "exam": [mouse_dict(mouse) for mouse in exam_starts({})],
    }


def main():
    GOLDEN_DIR.mkdir(exist_ok=True)
    write_json(GOLDEN_DIR / "kitchen.json", build_kitchen())


if __name__ == "__main__":
    main()
