import json

from make_golden import GOLDEN_DIR, build_network, build_rng


# If one of these fails, run `python3 reference/make_golden.py` and commit the JSON.


def test_rng_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "rng.json") as file:
        assert json.load(file) == build_rng()


def test_network_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "network.json") as file:
        assert json.load(file) == build_network()
