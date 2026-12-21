"""Shared helpers for golden files. Each world's own make_golden_<world>.py and test_<world>.py use these."""

import json
from pathlib import Path

GOLDEN_DIR = Path(__file__).parent / "golden"


def write_json(path, data):
    with open(path, "w") as file:
        json.dump(data, file)
        file.write("\n")


def same(saved, fresh):
    """True if a saved golden file and freshly built data agree."""
    # Different computers round the last digit of sin, cos and tanh differently,
    # so numbers only have to agree to 9 decimal places.
    if isinstance(saved, dict):
        return saved.keys() == fresh.keys() and all(same(saved[key], fresh[key]) for key in saved)
    if isinstance(saved, list):
        return len(saved) == len(fresh) and all(same(a, b) for a, b in zip(saved, fresh))
    if isinstance(saved, float):
        return abs(saved - fresh) < 1e-9
    return saved == fresh
