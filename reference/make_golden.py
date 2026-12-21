"""Writes the golden files: inputs and outputs that the TypeScript port must reproduce.

Run `python3 reference/make_golden.py` after changing the Python. test_golden.py
fails if the JSON files in reference/golden are out of date. This file covers the shared
pieces only: each world writes its own golden file with reference/make_golden_<world>.py.
"""

import math

import numpy as np

import parking_lot
from es import new_adam, practice_round
from network import forward, weight_count
from parking_lot import (
    LAYER_SIZES,
    STANDARD_LOT,
    Car,
    drive,
    exam_starts,
    has_crashed,
    inside_lines,
    is_parked,
    new_car,
    new_lot,
    ray_distance,
    senses,
)
from rng import make_random, normal
from sgd import loss_and_gradient, training_step
from golden_files import GOLDEN_DIR, write_json
from trainer import train
SEEDS = [1, 42, 4294967295]

FIXED_CARS = [(25, 8, 0, 0), (25, 8, math.pi / 2, 0), (15, 7.5, 0, 1), (8, 8, 0.3, 2)]
DRIVE_REWARDS = [
    {"moving": 0, "closer": 10, "inside": 10, "crashing": -10},
    {"moving": 10, "closer": 0, "inside": 0, "crashing": -10},
]
ES_TARGET = [1.0, -2.0, 0.5, 3.0]
TRAINER_CASES = [
    {"rewards": {"moving": 10, "closer": 0, "inside": 0, "crashing": -10}, "seed": 1},
    {"rewards": {"moving": 0, "closer": 10, "inside": 10, "crashing": -10}, "seed": 2},
]
TRAINER_ROUNDS = 5
MOVED_LOT = new_lot(make_random(13))  # a lot with everything moved, for the cases below


def build_rng():
    cases = []
    for seed in SEEDS:
        r = make_random(seed)
        uniform = [r() for _ in range(8)]
        r = make_random(seed)  # a fresh generator, so normal starts from the same seed
        normals = [normal(r) for _ in range(8)]
        cases.append({"seed": seed, "uniform": uniform, "normal": normals})
    return {"cases": cases}


def hand_worked_case():
    # The same brain and inputs as test_forward_matches_numbers_worked_by_hand.
    return {
        "layerSizes": [2, 2, 1],
        "weights": [1.0, 2.0, -1.0, 1.0, 0.5, 0.0, 1.0, -2.0, 0.25],
        "inputs": [1.0, 0.5],
    }


def random_case(layer_sizes):
    r = make_random(5)
    weights = [r() * 2 - 1 for _ in range(weight_count(layer_sizes))]
    inputs = [r() * 2 - 1 for _ in range(layer_sizes[0])]
    return {"layerSizes": layer_sizes, "weights": weights, "inputs": inputs}


def add_outputs(case):
    weights = np.array(case["weights"])
    case["outputs"] = forward(weights, case["layerSizes"], case["inputs"]).tolist()
    return case


def build_network():
    cases = [
        hand_worked_case(),
        random_case([3, 4, 2]),
        random_case([12, 16, 16, 2]),
    ]
    return {"cases": [add_outputs(case) for case in cases]}


def lot_json(lot):
    return {
        "spotX": float(lot.spot_x),
        "spotY": float(lot.spot_y),
        "parkedCar": [float(n) for n in lot.parked_car],
        "cones": [[float(x), float(y)] for x, y in lot.cones],
    }


def new_car_case(seed):
    car = new_car(make_random(seed))
    return {"seed": seed, "x": float(car.x), "y": float(car.y), "angle": float(car.angle)}


def build_new_cars():
    return [new_car_case(seed) for seed in range(1, 6)]


def build_new_lots():
    return [{"seed": seed, "lot": lot_json(new_lot(make_random(seed)))} for seed in range(1, 6)]


def build_exam_starts():
    return [
        {"x": float(car.x), "y": float(car.y), "angle": float(car.angle), "lot": lot_json(car.lot)}
        for car in exam_starts({})
    ]


def build_rays():
    r = make_random(11)
    cases = []
    for i in range(30):
        lot = STANDARD_LOT if i < 20 else MOVED_LOT
        x = 1.5 + r() * 27
        y = 1.5 + r() * 13
        angle = r() * 2 * math.pi - math.pi
        distance = float(ray_distance(lot, x, y, angle))
        cases.append({"x": x, "y": y, "angle": angle, "lot": lot_json(lot), "distance": distance})
    return cases


def car_case(x, y, angle, speed, lot=STANDARD_LOT):
    car = Car(x, y, angle, speed, lot=lot)
    return {
        "x": float(x),
        "y": float(y),
        "angle": float(angle),
        "speed": float(speed),
        "lot": lot_json(lot),
        "crashed": bool(has_crashed(car)),
        "inside": float(inside_lines(car)),
        "senses": [float(n) for n in senses(car)],
        "parked": bool(is_parked(car)),
    }


def build_cars():
    cases = [car_case(*fixed) for fixed in FIXED_CARS]
    r = make_random(12)
    for _ in range(16):
        x = 2 + r() * 26
        y = 2 + r() * 12
        angle = r() * 2 * math.pi - math.pi
        speed = r() * 2 - 1
        cases.append(car_case(x, y, angle, speed))
    # The moved lot: in its spot straight and sideways, then anywhere.
    cases.append(car_case(MOVED_LOT.spot_x, MOVED_LOT.spot_y, 0, 0, MOVED_LOT))
    cases.append(car_case(MOVED_LOT.spot_x, MOVED_LOT.spot_y, math.pi / 2, 0, MOVED_LOT))
    for _ in range(8):
        x = 2 + r() * 26
        y = 2 + r() * 12
        angle = r() * 2 * math.pi - math.pi
        speed = r() * 2 - 1
        cases.append(car_case(x, y, angle, speed, MOVED_LOT))
    return cases


def drive_case(i):
    rewards = DRIVE_REWARDS[i % 2]
    r = make_random(20 + i)
    weights = [normal(r) * 0.5 for _ in range(weight_count(LAYER_SIZES))]
    lot = STANDARD_LOT if i < 6 else MOVED_LOT
    car = new_car(make_random(30 + i), lot)
    start = {"x": float(car.x), "y": float(car.y), "angle": float(car.angle), "lot": lot_json(lot)}
    score = drive(np.array(weights), car, rewards)
    end = {
        "x": float(car.x),
        "y": float(car.y),
        "angle": float(car.angle),
        "speed": float(car.speed),
        "turned": float(car.turned),
        "crashed": bool(car.crashed),
    }
    return {
        "weights": weights,
        "start": start,
        "rewards": rewards,
        "score": float(score),
        "end": end,
        "parked": bool(is_parked(car)),
    }


def build_drives():
    return [drive_case(i) for i in range(8)]


def build_parking_lot():
    return {
        "new_cars": build_new_cars(),
        "new_lots": build_new_lots(),
        "exam_starts": build_exam_starts(),
        "rays": build_rays(),
        "cars": build_cars(),
        "drives": build_drives(),
    }


def es_score(weights):
    return -np.sum((weights - np.array(ES_TARGET)) ** 2)


def es_case(seed):
    random = make_random(seed)
    weights = np.array([normal(random) for _ in ES_TARGET])
    start = weights.tolist()
    adam = new_adam(len(ES_TARGET))
    after_rounds = []
    for _ in range(3):
        weights = practice_round(weights, es_score, random, adam)
        after_rounds.append(weights.tolist())
    return {"seed": seed, "target": ES_TARGET, "start": start, "after_rounds": after_rounds}


def build_es():
    return {"cases": [es_case(seed) for seed in [1, 2, 3]]}


def trainer_case(case):
    reports = []

    def save_report(round_number, weights, score, parked):
        reports.append({"round": round_number, "score": float(score), "parked": float(parked)})

    weights = train(parking_lot, case["rewards"], case["seed"], TRAINER_ROUNDS, save_report)
    return {
        "rewards": case["rewards"],
        "seed": case["seed"],
        "rounds": TRAINER_ROUNDS,
        "reports": reports,
        "weights": weights.tolist(),
    }


def build_trainer():
    return {"cases": [trainer_case(case) for case in TRAINER_CASES]}


SGD_LAYERS = [[2, 3, 2], [1, 8, 8, 1]]
SGD_RUNS = [
    {"layerSizes": [1, 8, 1], "learningRate": 0.1, "steps": 5},
    {"layerSizes": [2, 3, 1], "learningRate": 50.0, "steps": 5},
]


def sgd_weights(layer_sizes, seed):
    r = make_random(seed)
    return [r() * 2 - 1 for _ in range(weight_count(layer_sizes))]


def sgd_example_case(layer_sizes):
    r = make_random(9)
    weights = sgd_weights(layer_sizes, 6)
    inputs = [r() * 2 - 1 for _ in range(layer_sizes[0])]
    target = [r() * 1.6 - 0.8 for _ in range(layer_sizes[-1])]
    loss, gradient = loss_and_gradient(np.array(weights), layer_sizes, inputs, target)
    return {
        "layerSizes": layer_sizes,
        "weights": weights,
        "inputs": inputs,
        "target": target,
        "loss": float(loss),
        "gradient": gradient.tolist(),
    }


def sgd_run_case(run):
    layer_sizes = run["layerSizes"]
    r = make_random(10)
    examples = [[r() * 2 - 1 for _ in range(layer_sizes[0])] for _ in range(4)]
    targets = [[r() * 1.6 - 0.8 for _ in range(layer_sizes[-1])] for _ in range(4)]
    weights = np.array(sgd_weights(layer_sizes, 8))
    start = weights.tolist()
    losses = []
    for _ in range(run["steps"]):
        weights, loss = training_step(weights, layer_sizes, examples, targets, run["learningRate"])
        losses.append(float(loss))
    return {
        "layerSizes": layer_sizes,
        "learningRate": run["learningRate"],
        "examples": examples,
        "targets": targets,
        "start": start,
        "losses": losses,
        "weights": weights.tolist(),
    }


def build_sgd():
    return {
        "examples": [sgd_example_case(layer_sizes) for layer_sizes in SGD_LAYERS],
        "runs": [sgd_run_case(run) for run in SGD_RUNS],
    }


def main():
    GOLDEN_DIR.mkdir(exist_ok=True)
    write_json(GOLDEN_DIR / "rng.json", build_rng())
    write_json(GOLDEN_DIR / "network.json", build_network())
    write_json(GOLDEN_DIR / "parking_lot.json", build_parking_lot())
    write_json(GOLDEN_DIR / "es.json", build_es())
    write_json(GOLDEN_DIR / "trainer.json", build_trainer())
    write_json(GOLDEN_DIR / "sgd.json", build_sgd())


if __name__ == "__main__":
    main()
