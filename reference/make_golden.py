"""Writes the golden files: inputs and outputs that the TypeScript port must reproduce.

Run `python3 reference/make_golden.py` after changing the Python. test_golden.py
fails if the JSON files in reference/golden are out of date.
"""

import json
from pathlib import Path

import numpy as np

from network import forward, weight_count
from rng import make_random, normal

GOLDEN_DIR = Path(__file__).parent / "golden"
SEEDS = [1, 42, 4294967295]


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


def write_json(path, data):
    with open(path, "w") as file:
        json.dump(data, file)
        file.write("\n")


def main():
    GOLDEN_DIR.mkdir(exist_ok=True)
    write_json(GOLDEN_DIR / "rng.json", build_rng())
    write_json(GOLDEN_DIR / "network.json", build_network())


if __name__ == "__main__":
    main()
