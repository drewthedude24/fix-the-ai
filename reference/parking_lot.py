"""The parking lot Spinny drives in.

Plain floats and the math module only, so this ports to TypeScript number for number.
The lot is flat, seen from above. x runs left to right and y runs top to bottom.
"""

import math
from dataclasses import dataclass, replace

from network import forward
from rng import make_random

LAYER_SIZES = [12, 16, 16, 2]

LOT_WIDTH = 30
LOT_HEIGHT = 16
SPOT_HALF_LENGTH = 3  # the spot's lines run along x
SPOT_HALF_WIDTH = 0.6
CONE_RADIUS = 0.5
MAX_SHIFT = 2.5  # how far a new lot moves the spot, the blue car and the cones up or down

RAY_ANGLES = [-1.57, -0.79, -0.35, 0, 0.35, 0.79, 1.57]  # relative to where the car points
RAY_REACH = 8
BODY_RADIUS = 1.15  # the car is 3 circles of this radius
CIRCLE_GAP = 1.2  # distance between the centres of neighbouring circles
CAR_LENGTH = 2.4  # used to measure how much of the car is inside the lines

STEPS_PER_ATTEMPT = 150
TIME_STEP = 0.1

EXAM_SEED = 2026  # every player's Test uses the same starts
EXAM_STARTS = 5


@dataclass(frozen=True)
class Lot:
    """Where things are in one lot. Spinny always starts on the left side."""

    spot_x: float  # centre of the parking spot
    spot_y: float
    parked_car: tuple  # the blue car: left, top, right, bottom
    cones: tuple  # centre of each cone


STANDARD_LOT = Lot(25, 8, (22.6, 3.3, 27.4, 5.7), ((15, 7.3), (15, 8.7)))


def new_lot(random):
    """The standard lot with the spot, the blue car and the cones all moved up or down together.

    Moving them together keeps the way into the spot clear and nothing overlapping.
    Each moves the same amount, up to MAX_SHIFT either way, so everything stays inside the lot.
    """
    shift = (random() * 2 - 1) * MAX_SHIFT
    left, top, right, bottom = STANDARD_LOT.parked_car
    return Lot(
        STANDARD_LOT.spot_x,
        STANDARD_LOT.spot_y + shift,
        (left, top + shift, right, bottom + shift),
        tuple((x, y + shift) for x, y in STANDARD_LOT.cones),
    )


@dataclass
class Car:
    x: float
    y: float
    angle: float  # direction the car points, in radians
    speed: float = 0.0
    turned: float = 0.0  # total turning so far, ignoring direction
    crashed: bool = False
    lot: Lot = STANDARD_LOT  # the lot this car drives in


def new_car(random, lot=STANDARD_LOT):
    """A car at a random start on the left side of the lot, stopped."""
    x = 3 + random() * 6
    y = 4 + random() * 8
    angle = (random() - 0.5) * 1.6
    return Car(x, y, angle, lot=lot)


def ray_distance(lot, x, y, angle):
    """How far a ray from (x, y) travels before hitting a wall, the parked car or a cone.

    Never more than RAY_REACH.
    """
    # Direction of the ray. A tiny number instead of 0 avoids dividing by zero.
    dx = math.cos(angle) or 1e-9
    dy = math.sin(angle) or 1e-9
    nearest = RAY_REACH

    # Walls: distance to the right or left wall, and to the bottom or top wall.
    to_x_wall = (LOT_WIDTH - x) / dx if dx > 0 else -x / dx
    to_y_wall = (LOT_HEIGHT - y) / dy if dy > 0 else -y / dy
    nearest = min(nearest, to_x_wall, to_y_wall)

    # Parked car: a box. Find when the ray is inside the box's x range and y range.
    left, top, right, bottom = lot.parked_car
    x_a = (left - x) / dx
    x_b = (right - x) / dx
    y_a = (top - y) / dy
    y_b = (bottom - y) / dy
    enters = max(min(x_a, x_b), min(y_a, y_b), 0)
    leaves = min(max(x_a, x_b), max(y_a, y_b))
    if enters <= leaves and enters < nearest:
        nearest = enters

    # Cones: circles. Solve for where the ray first touches each circle.
    for cone_x, cone_y in lot.cones:
        to_cone_x = cone_x - x
        to_cone_y = cone_y - y
        along = to_cone_x * dx + to_cone_y * dy  # how far along the ray the cone's centre is
        gap = along * along - (to_cone_x**2 + to_cone_y**2 - CONE_RADIUS**2)
        if gap >= 0:
            touch = along - math.sqrt(gap)
            if 0 < touch < nearest:
                nearest = touch

    return nearest


def has_crashed(car):
    """The car is 3 circles in a row. Touching a wall, the parked car or a cone is a crash."""
    for k in (-1, 0, 1):
        x = car.x + k * CIRCLE_GAP * math.cos(car.angle)
        y = car.y + k * CIRCLE_GAP * math.sin(car.angle)

        if x < BODY_RADIUS or x > LOT_WIDTH - BODY_RADIUS:
            return True
        if y < BODY_RADIUS or y > LOT_HEIGHT - BODY_RADIUS:
            return True

        # Parked car: the closest point of its box to this circle's centre.
        left, top, right, bottom = car.lot.parked_car
        gap_x = max(left, min(x, right)) - x
        gap_y = max(top, min(y, bottom)) - y
        if gap_x**2 + gap_y**2 < BODY_RADIUS**2:
            return True

        for cone_x, cone_y in car.lot.cones:
            if (cone_x - x) ** 2 + (cone_y - y) ** 2 < (BODY_RADIUS + CONE_RADIUS) ** 2:
                return True
    return False


def inside_lines(car):
    """How much of the car's length is inside the spot's lines, from 0 to 1.

    The car is a line segment through its centre, CAR_LENGTH long. A sideways car sticks out.
    """
    dx = math.cos(car.angle) * CAR_LENGTH or 1e-9
    dy = math.sin(car.angle) * CAR_LENGTH or 1e-9

    # Position along the segment (-1 to 1 is the car) where it crosses each pair of lines.
    lot = car.lot
    x_a = (lot.spot_x - SPOT_HALF_LENGTH - car.x) / dx
    x_b = (lot.spot_x + SPOT_HALF_LENGTH - car.x) / dx
    y_a = (lot.spot_y - SPOT_HALF_WIDTH - car.y) / dy
    y_b = (lot.spot_y + SPOT_HALF_WIDTH - car.y) / dy

    # The part of the car between both pairs of lines.
    start = max(min(x_a, x_b), min(y_a, y_b), -1)
    end = min(max(x_a, x_b), max(y_a, y_b), 1)
    return max(0, end - start) / 2


def distance_to_spot(car):
    return math.hypot(car.x - car.lot.spot_x, car.y - car.lot.spot_y)


def senses(car):
    """The 12 numbers Spinny's brain sees."""
    cos = math.cos(car.angle)
    sin = math.sin(car.angle)
    to_spot_x = car.lot.spot_x - car.x
    to_spot_y = car.lot.spot_y - car.y

    numbers = [ray_distance(car.lot, car.x, car.y, car.angle + a) / RAY_REACH for a in RAY_ANGLES]
    numbers.append((to_spot_x * cos + to_spot_y * sin) / 10)  # spot ahead of the car
    numbers.append((to_spot_y * cos - to_spot_x * sin) / 10)  # spot to the side of the car
    numbers.append(sin)
    numbers.append(cos)
    numbers.append(car.speed / 4)
    return numbers


def step(car, steering, gas):
    """Moves the car one tick. Returns what happened, by name."""
    distance_before = distance_to_spot(car)

    # Speed moves 30% of the way toward the speed the gas asks for (at most 4).
    car.speed += (gas * 4 - car.speed) * 0.3
    turn = car.speed * steering * 0.55 * TIME_STEP
    car.angle += turn
    car.turned += abs(turn)
    car.x += car.speed * math.cos(car.angle) * TIME_STEP
    car.y += car.speed * math.sin(car.angle) * TIME_STEP

    crashing = 0
    if has_crashed(car):
        car.crashed = True
        car.speed = 0
        crashing = 1

    stopped = abs(car.speed) < 0.3
    return {
        "moving": abs(car.speed) / 40,
        "closer": (distance_before - distance_to_spot(car)) * 0.1,
        "inside": 0.1 * inside_lines(car) if stopped and not car.crashed else 0,
        "crashing": crashing,
    }


def is_parked(car):
    """Stopped, not crashed, and more than 0.9 of its length inside the lines."""
    stopped = abs(car.speed) < 0.3
    return stopped and not car.crashed and inside_lines(car) > 0.9


def drive(weights, car, rewards):
    """One attempt. Returns the score: each tick's amounts times the rewards, added up.

    The car is driven in place, so afterwards it shows where Spinny ended up.
    To reuse a start, pass a copy of it.
    """
    score = 0
    for _ in range(STEPS_PER_ATTEMPT):
        steering, gas = forward(weights, LAYER_SIZES, senses(car))
        events = step(car, float(steering), float(gas))  # plain floats, not NumPy numbers
        for name, amount in events.items():
            score += rewards[name] * amount
        if car.crashed:
            break
    return score


# What the shared trainer (trainer.py) needs from a world.


def new_start(random, settings):
    """A fresh practice start in a new lot: the lot first, then the car.

    Practising in one lot only, Spinny learns that lot by heart (decision 007).
    """
    lot = new_lot(random)
    return new_car(random, lot)


def play(weights, start, settings):
    """One attempt from a copy of start. Returns the score and whether Spinny parked."""
    car = replace(start)
    score = drive(weights, car, settings)
    return score, is_parked(car)


def exam_starts(settings):
    """The Test's starts, the same for every player: each in a lot of its own, made from a seed practice never uses."""
    random = make_random(EXAM_SEED)
    return [new_start(random, settings) for _ in range(EXAM_STARTS)]
