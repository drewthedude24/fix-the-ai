import json

import numpy as np

import hoops
from golden_files import same
from hoops import FARTHEST, HOOP_X, HOOP_Y, NEAREST, SHOTS, Spot, amounts, new_spot, play, shoot
from make_golden_hoops import GOLDEN_DIR, build_hoops
from network import weight_count
from rng import make_random

FIX = {"score": 10, "close": 7, "airball": 0}


def test_spot_is_within_the_practice_range_with_one_wobble_per_shot():
    spot = new_spot(make_random(3))
    assert NEAREST <= spot.distance <= FARTHEST
    assert len(spot.wobbles) == SHOTS


def test_a_good_arc_drops_through_the_ring():
    shot = shoot(4.5, 0.9, 7.85)
    assert shot.made
    x, y = shot.path[-1]
    assert abs(x - HOOP_X) < hoops.RING_RADIUS
    assert y < HOOP_Y


def test_a_weak_shot_falls_short_and_never_comes_down_past_the_ring():
    shot = shoot(4.5, 0.9, 4.0)
    assert not shot.made
    assert shot.miss == -hoops.CLOSE_RANGE
    assert amounts(shot) == {"score": 0, "close": 0.0, "airball": 1}


def test_a_hard_shot_goes_long():
    shot = shoot(4.5, 0.9, 12.0)
    assert not shot.made
    assert shot.miss > 0


def test_a_shot_that_hits_the_rim_is_not_an_airball():
    shot = shoot(2.0, 0.9, 6.7)
    assert shot.touched and not shot.made
    assert amounts(shot)["airball"] == 0


def test_close_is_1_for_a_basket_through_the_middle_and_shrinks_with_the_miss():
    assert amounts(shoot(4.5, 0.9, 7.85))["close"] > 0.99
    assert amounts(shoot(4.5, 0.9, 7.4))["close"] < amounts(shoot(4.5, 0.9, 7.85))["close"]


def test_play_adds_up_each_shots_amounts_times_the_settings():
    # A brain of zeros aims at 0.7 radians and 11 metres per second: too hard from 4 metres, so it goes long.
    weights = np.zeros(weight_count(hoops.LAYER_SIZES))
    spot = Spot(4.0, [0.0, 0.0, 0.0])
    score, success = play(weights, spot, FIX)
    shot = shoot(4.0, 0.7, 11.0)
    assert not success
    assert np.isclose(score, 3 * FIX["close"] * amounts(shot)["close"])


def test_exam_spots_are_the_same_every_time():
    assert hoops.exam_starts(FIX) == hoops.exam_starts(FIX)


# If this fails, run `python3 reference/make_golden_hoops.py` and commit the JSON.


def test_hoops_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "hoops.json") as file:
        assert same(json.load(file), build_hoops())
