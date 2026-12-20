import json

from make_golden import GOLDEN_DIR, build_curve, build_es, build_network, build_parking_lot, build_rng, build_sgd, build_trainer
from make_golden import build_sorter


# If one of these fails, run `python3 reference/make_golden.py` and commit the JSON.


def same(saved, fresh):
    # Different computers round the last digit of sin, cos and tanh differently,
    # so numbers only have to agree to 9 decimal places.
    if isinstance(saved, dict):
        return saved.keys() == fresh.keys() and all(same(saved[key], fresh[key]) for key in saved)
    if isinstance(saved, list):
        return len(saved) == len(fresh) and all(same(a, b) for a, b in zip(saved, fresh))
    if isinstance(saved, float):
        return abs(saved - fresh) < 1e-9
    return saved == fresh


def test_rng_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "rng.json") as file:
        assert same(json.load(file), build_rng())


def test_network_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "network.json") as file:
        assert same(json.load(file), build_network())


def test_parking_lot_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "parking_lot.json") as file:
        assert same(json.load(file), build_parking_lot())


def test_es_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "es.json") as file:
        assert same(json.load(file), build_es())


def test_trainer_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "trainer.json") as file:
        assert same(json.load(file), build_trainer())


def test_sgd_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "sgd.json") as file:
        assert same(json.load(file), build_sgd())


def test_curve_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "curve.json") as file:
        assert same(json.load(file), build_curve())


def test_sorter_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "sorter.json") as file:
        assert same(json.load(file), build_sorter())
