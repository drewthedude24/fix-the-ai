import json
import math

import kitchen
from golden_files import same
from kitchen import (
    CHEESE_SPOTS,
    HOLE_X,
    HOLE_Y,
    TABLE,
    WHISKER_REACH,
    Mouse,
    blocked,
    exam_starts,
    new_start,
    senses,
    step,
    whisker_distance,
)
from make_golden_kitchen import GOLDEN_DIR, build_kitchen
from rng import make_random

BROKEN = {"spots": 1, "found": 10}


def test_whisker_at_a_wall_gives_the_distance_to_it():
    # From (10, 2) pointing straight up, the top wall is 2 away. From (3, 8) pointing down, the bottom wall is 8 away, past the reach.
    assert math.isclose(whisker_distance(10, 2, -math.pi / 2), 2)
    assert whisker_distance(3, 8, math.pi / 2) == WHISKER_REACH


def test_whisker_at_the_table_stops_at_its_edge():
    table_x, table_y, radius = TABLE
    assert math.isclose(whisker_distance(table_x, table_y - radius - 2, math.pi / 2), 2)


def test_the_hole_and_every_cheese_spot_are_clear_of_furniture():
    assert not blocked(HOLE_X, HOLE_Y)
    assert not any(blocked(x, y) for x, y in CHEESE_SPOTS)


def test_furniture_stops_him_and_counts_a_bump():
    table_x, table_y, radius = TABLE
    mouse = Mouse(table_x, table_y - radius - 0.55, math.pi / 2, 1, 1)  # just above the table, facing it
    step(mouse, 0, 1)
    assert mouse.y == table_y - radius - 0.55
    assert mouse.bumps == 1


def test_reaching_the_cheese_finds_it():
    mouse = Mouse(5, 5, 0, 5.5, 5)
    step(mouse, 0, -1)  # standing still, half a unit from the cheese
    assert mouse.found


def test_smell_points_at_the_cheese_and_fades_with_distance():
    near = senses(Mouse(5, 5, 0, 6, 5))  # cheese 1 ahead
    far = senses(Mouse(5, 5, 0, 15, 5))  # cheese 10 ahead
    assert near[3] > far[3] > 0
    assert math.isclose(near[4], 0, abs_tol=1e-12)


def test_one_spot_in_practice_always_puts_the_cheese_in_the_far_corner():
    random = make_random(1)
    starts = [new_start(random, BROKEN) for _ in range(20)]
    assert all((s.cheese_x, s.cheese_y) == CHEESE_SPOTS[0] for s in starts)


def test_the_test_puts_the_cheese_at_every_spot_once():
    assert [(s.cheese_x, s.cheese_y) for s in exam_starts(BROKEN)] == CHEESE_SPOTS
    assert exam_starts(BROKEN) == exam_starts(BROKEN)


def test_finding_pays_more_than_not_finding():
    found = Mouse(0, 0, 0, 0, 0, found=True, ticks=140)
    lost = Mouse(0, 0, 0, 0, 0, closest=1.01)
    assert kitchen.found_amount(found) > kitchen.found_amount(lost)


# If this fails, run `python3 reference/make_golden_kitchen.py` and commit the JSON.
#
# Whole runs ("plays" and "training") are left out. One bump into a table leg turns a
# last-digit rounding difference between computers into a different path, so those
# numbers only repeat exactly on the computer that made the file. The TypeScript test
# still checks them against the saved file.
def test_kitchen_golden_file_is_up_to_date():
    with open(GOLDEN_DIR / "kitchen.json") as file:
        saved = json.load(file)
    fresh = build_kitchen()
    for part in ["starts", "whiskers", "senses", "exam"]:
        assert same(saved[part], fresh[part]), part
