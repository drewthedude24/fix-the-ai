import json
import math

import golf
from golf import NO_WATER, Ball, Hole, made_par, new_hole, senses, shoot, water_on_the_way
from golden_files import GOLDEN_DIR, same
from make_golden_golf import build_golf
from rng import make_random

# A straight hole: tee at (4, 11), flag at (34, 11). The pond sits on the line at x = 20.
# The bunker is off the line, around (10, 18).
HOLE = Hole(4, 11, 34, 11, 19, 11, (10, 18, 2), (20, 11, 3), 7)
BROKEN = {"closer": 10, "hole": 0, "stroke": 0, "water": -10}


def no_wobble():
    """A random that always returns 0.5, so a shot flies exactly as meant."""
    return 0.5


def test_water_on_the_way_is_where_the_line_crosses_the_pond():
    # From the tee the pond (radius 3, centre 16 away) runs from 13 to 19 along the line.
    assert water_on_the_way(HOLE, Ball(4, 11)) == (13, 19)


def test_no_water_on_the_way_once_past_the_pond():
    assert water_on_the_way(HOLE, Ball(25, 11)) is None
    assert senses(HOLE, Ball(25, 11))[2:4] == [NO_WATER, NO_WATER]


def test_the_shortest_shot_still_ends_closer():
    ball = Ball(4, 11)
    events = shoot(HOLE, ball, 0, -1, no_wobble)
    assert math.isclose(ball.x, 4 + golf.SHORTEST_SHOT)
    assert events == {"closer": 1, "hole": 0, "stroke": 1, "water": 0}


def test_water_costs_a_stroke_and_the_ball_comes_back():
    ball = Ball(4, 11)
    # A shot of 16 lands in the middle of the pond.
    power = (16 - golf.SHORTEST_SHOT) / (golf.LONGEST_SHOT - golf.SHORTEST_SHOT) * 2 - 1
    events = shoot(HOLE, ball, 0, power, no_wobble)
    assert (ball.x, ball.y, ball.strokes) == (4, 11, 1)
    assert events == {"closer": 0, "hole": 0, "stroke": 1, "water": 1}


def test_a_shot_from_sand_flies_half_as_far():
    ball = Ball(10, 18)
    assert senses(HOLE, ball)[1] == 1
    before = math.hypot(34 - 10, 11 - 18)
    shoot(HOLE, ball, 0, 1, no_wobble)
    assert math.isclose(before - golf.distance_to_hole(HOLE, ball), golf.LONGEST_SHOT * golf.SAND_SHOT)


def test_a_ball_stopping_near_the_flag_drops_in():
    ball = Ball(32, 11)
    power = (2 - golf.SHORTEST_SHOT) / (golf.LONGEST_SHOT - golf.SHORTEST_SHOT) * 2 - 1
    events = shoot(HOLE, ball, 0, power, no_wobble)
    assert ball.holed and events["hole"] == 1


def test_par_means_holed_in_three_or_fewer():
    assert made_par(Ball(34, 11, 3, True))
    assert not made_par(Ball(34, 11, 4, True))
    assert not made_par(Ball(30, 11, 2, False))


def test_new_holes_keep_the_tee_left_and_the_flag_right():
    random = make_random(3)
    for _ in range(50):
        hole = new_hole(random)
        assert hole.tee_x < 6 and hole.flag_x > 29


def test_exam_holes_are_the_same_every_time():
    assert golf.exam_starts(BROKEN) == golf.exam_starts(BROKEN)


# If this fails, run `python3 reference/make_golden_golf.py` and commit the JSON.
def test_golf_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "golf.json") as file:
        assert same(json.load(file), build_golf())
