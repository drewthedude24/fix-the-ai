"""Writes reference/golden/hoops.json: numbers the TypeScript port of the gym must reproduce.

Run `python3 reference/make_golden_hoops.py` after changing hoops.py. test_hoops.py fails if the file is out of date.
"""

import numpy as np

import hoops
from golden_files import GOLDEN_DIR, write_json
from network import weight_count
from rng import make_random, normal
from trainer import train

# (distance, angle, speed): a swish, one in off the rim, a rim-out, a short airball and a hard one at the board.
SHOTS = [(4.5, 0.9, 7.85), (2.0, 0.6, 12.825), (2.0, 0.9, 6.7), (2.0, 1.1, 4.0), (4.5, 0.6, 14.0)]
SETTINGS = [
    {"score": 10, "close": 0, "airball": 0},
    {"score": 10, "close": 7, "airball": 0},
    {"score": 10, "close": 0, "airball": -10},
]
TRAINER_ROUNDS = 5


def spot_case(spot):
    return {"distance": spot.distance, "wobbles": spot.wobbles}


def shot_case(distance, angle, speed):
    shot = hoops.shoot(distance, angle, speed)
    return {
        "distance": distance,
        "angle": angle,
        "speed": speed,
        "ticks": len(shot.path),
        "end": list(shot.path[-1]),
        "made": shot.made,
        "miss": shot.miss,
        "touched": shot.touched,
    }


def random_weights(seed):
    r = make_random(seed)
    return [normal(r) * 0.5 for _ in range(weight_count(hoops.LAYER_SIZES))]


def play_case(i):
    weights = random_weights(40 + i)
    spot = hoops.new_spot(make_random(50 + i))
    settings = SETTINGS[i % len(SETTINGS)]
    angle, speed = hoops.aim(np.array(weights), spot.distance)
    score, success = hoops.play(np.array(weights), spot, settings)
    return {
        "weights": weights,
        "spot": spot_case(spot),
        "settings": settings,
        "angle": angle,
        "speed": speed,
        "score": float(score),
        "success": bool(success),
    }


def trainer_case(settings, seed):
    reports = []

    def save_report(round_number, weights, score, success):
        reports.append({"round": round_number, "score": float(score), "success": float(success)})

    weights = train(hoops, settings, seed, TRAINER_ROUNDS, save_report)
    return {"settings": settings, "seed": seed, "rounds": TRAINER_ROUNDS, "reports": reports, "weights": weights.tolist()}


def build_hoops():
    return {
        "spots": [{"seed": seed, **spot_case(hoops.new_spot(make_random(seed)))} for seed in range(1, 6)],
        "shots": [shot_case(*shot) for shot in SHOTS],
        "plays": [play_case(i) for i in range(6)],
        "trainer": [trainer_case(SETTINGS[1], 1), trainer_case(SETTINGS[0], 2)],
        "exam": [spot_case(spot) for spot in hoops.exam_starts({})],
    }


def main():
    GOLDEN_DIR.mkdir(exist_ok=True)
    write_json(GOLDEN_DIR / "hoops.json", build_hoops())


if __name__ == "__main__":
    main()
