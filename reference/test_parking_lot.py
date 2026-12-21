import math

from parking_lot import (
    BODY_RADIUS,
    CIRCLE_GAP,
    CONE_RADIUS,
    LOT_HEIGHT,
    LOT_WIDTH,
    RAY_REACH,
    SPOT_HALF_LENGTH,
    STANDARD_LOT,
    Car,
    exam_starts,
    has_crashed,
    inside_lines,
    is_parked,
    new_car,
    new_lot,
    ray_distance,
    senses,
    step,
)
from rng import make_random

SPOT_X = STANDARD_LOT.spot_x
SPOT_Y = STANDARD_LOT.spot_y


def test_ray_at_a_wall_gives_the_distance_to_it():
    # From (10, 4) pointing straight down, the bottom wall is 16 - 4 = 12 away, past the reach.
    # Pointing straight up, the top wall is 4 away.
    assert math.isclose(ray_distance(STANDARD_LOT, 10, 4, -math.pi / 2), 4)
    assert ray_distance(STANDARD_LOT, 10, 4, math.pi / 2) == RAY_REACH


def test_ray_at_the_parked_car_stops_at_it():
    # The parked car's left side is at x = 22.6. From (20, 4.5) pointing right it is 2.6 away.
    assert math.isclose(ray_distance(STANDARD_LOT, 20, 4.5, 0), STANDARD_LOT.parked_car[0] - 20)


def test_ray_at_a_cone_stops_at_its_edge():
    # Cone centre (15, 7.3), radius 0.5. From (12, 7.3) pointing right the edge is 2.5 away.
    assert math.isclose(ray_distance(STANDARD_LOT, 12, 7.3, 0), 2.5)


def test_car_far_from_everything_has_not_crashed():
    assert not has_crashed(Car(8, 8, 0))


def test_car_overlapping_a_cone_has_crashed():
    cone_x, cone_y = STANDARD_LOT.cones[0]
    assert has_crashed(Car(cone_x, cone_y, 0))


def test_car_in_a_wall_has_crashed():
    assert has_crashed(Car(8, LOT_HEIGHT, 0))


def test_inside_lines_is_1_for_a_straight_centred_car():
    assert inside_lines(Car(SPOT_X, SPOT_Y, 0)) == 1


def test_inside_lines_is_low_for_a_sideways_centred_car():
    assert inside_lines(Car(SPOT_X, SPOT_Y, math.pi / 2)) < 0.5


def test_senses_returns_12_numbers():
    assert len(senses(Car(8, 8, 0))) == 12


def test_stopped_straight_centred_car_is_parked():
    assert is_parked(Car(SPOT_X, SPOT_Y, 0))


def test_moving_car_is_not_parked():
    assert not is_parked(Car(SPOT_X, SPOT_Y, 0, speed=2))


def test_step_with_gas_moves_the_car_forward():
    car = Car(8, 8, 0)
    events = step(car, 0, 1)
    assert car.x > 8
    assert events["moving"] > 0
    assert events["crashing"] == 0


def test_same_seed_gives_same_start():
    assert new_car(make_random(5)) == new_car(make_random(5))


# The lot maker. Each check runs over many lots, because each lot is random.
LOTS = [new_lot(make_random(seed)) for seed in range(1, 201)]


def test_new_lot_keeps_everything_inside_the_lot():
    for lot in LOTS:
        left, top, right, bottom = lot.parked_car
        assert 0 < left and right < LOT_WIDTH and 0 < top and bottom < LOT_HEIGHT
        assert SPOT_HALF_LENGTH < lot.spot_x < LOT_WIDTH - SPOT_HALF_LENGTH
        for x, y in lot.cones:
            assert CONE_RADIUS < x < LOT_WIDTH - CONE_RADIUS and CONE_RADIUS < y < LOT_HEIGHT - CONE_RADIUS


def test_new_lot_never_overlaps_things():
    for lot in LOTS:
        left, top, right, bottom = lot.parked_car
        (ax, ay), (bx, by) = lot.cones
        assert math.hypot(ax - bx, ay - by) >= 2 * CONE_RADIUS
        for x, y in lot.cones:
            # A cone keeps clear of the blue car's box.
            assert not (left - CONE_RADIUS < x < right + CONE_RADIUS and top - CONE_RADIUS < y < bottom + CONE_RADIUS)


def test_a_car_parked_in_a_new_lot_has_not_crashed_and_is_parked():
    # The spot is reachable: a car standing straight in it touches nothing.
    for lot in LOTS:
        car = Car(lot.spot_x, lot.spot_y, 0, lot=lot)
        assert not has_crashed(car)
        assert is_parked(car)


def test_the_way_into_a_new_spot_is_clear():
    # The last 4 units straight into the spot along its centre line hit nothing.
    for lot in LOTS:
        for back in range(9):
            assert not has_crashed(Car(lot.spot_x - back / 2, lot.spot_y, 0, lot=lot))


def test_a_start_in_a_new_lot_is_on_nothing():
    for seed in range(1, 201):
        random = make_random(seed)
        lot = new_lot(random)
        car = new_car(random, lot)
        assert not has_crashed(car)
        # Its front circle is left of every cone and of the spot.
        front = car.x + CIRCLE_GAP + BODY_RADIUS
        assert all(front < x - CONE_RADIUS for x, _ in lot.cones)


def test_exam_lots_are_fixed_and_differ_from_each_other_and_the_standard_lot():
    starts = exam_starts({})
    assert starts == exam_starts({})
    lots = [start.lot for start in starts]
    assert len(set(lots)) == len(lots)
    assert STANDARD_LOT not in lots
