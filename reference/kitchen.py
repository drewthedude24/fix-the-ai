"""The kitchen Cheddar the mouse runs in.

Plain floats and the math module only, so this ports to TypeScript number for number.
The floor is seen from above. x runs left to right and y runs top to bottom.
Cheddar starts at his mouse hole in the left wall. A piece of cheese sits at one of 8 marked spots.
"""

import math
from dataclasses import dataclass, replace

from network import forward
from rng import make_random

LAYER_SIZES = [7, 10, 10, 2]

FLOOR_WIDTH = 30
FLOOR_HEIGHT = 16
HOLE_X = 1.2  # where Cheddar starts, just out of his hole
HOLE_Y = 8

# Furniture he cannot run through. Circles: centre x, centre y, radius.
TABLE = (14.5, 8.3, 3.2)
CHAIRS = [(9.6, 8.8, 1.3), (18.8, 12.4, 1.3)]
COUNTER = (19.5, 0, 30, 3)  # the stove and sink: left, top, right, bottom

# The 8 marked spots where the cheese can be. Practice uses the first `spots` of them.
CHEESE_SPOTS = [
    (28.3, 13.6),  # the far corner
    (23.5, 8.5),
    (8.8, 2.0),
    (12.0, 14.0),
    (16.5, 1.8),
    (5.0, 13.2),
    (28.0, 5.5),
    (22.0, 14.0),
]

SMELL_RANGE = 3  # the smell fades with distance: this far away it is about a third as strong
WHISKER_ANGLES = [-0.7, 0, 0.7]  # relative to where Cheddar faces
WHISKER_REACH = 5
BODY_RADIUS = 0.5
CATCH_DISTANCE = 1  # this close to the cheese counts as finding it

MAX_SPEED = 0.35  # floor units per tick
MAX_TURN = 0.25  # radians per tick
STEPS_PER_ATTEMPT = 150
START_TURN = 0.6  # each attempt he leaves the hole facing up to half this either side of straight

EXAM_SEED = 2026  # every player's Test uses the same starts


@dataclass
class Mouse:
    x: float
    y: float
    angle: float  # direction Cheddar faces, in radians
    cheese_x: float
    cheese_y: float
    found: bool = False
    closest: float = 99.0  # nearest he has been to the cheese
    bumps: int = 0
    ticks: int = 0


def mouse_at_hole(random, cheese_x, cheese_y):
    """Cheddar just out of his hole, facing roughly into the room."""
    angle = (random() - 0.5) * START_TURN
    return Mouse(HOLE_X, HOLE_Y, angle, cheese_x, cheese_y)


def circles():
    return [TABLE] + CHAIRS


def whisker_distance(x, y, angle):
    """How far a whisker from (x, y) reaches before touching a wall or furniture. Never more than WHISKER_REACH."""
    # Direction of the whisker. A tiny number instead of 0 avoids dividing by zero.
    dx = math.cos(angle) or 1e-9
    dy = math.sin(angle) or 1e-9
    nearest = WHISKER_REACH

    # Walls.
    to_x_wall = (FLOOR_WIDTH - x) / dx if dx > 0 else -x / dx
    to_y_wall = (FLOOR_HEIGHT - y) / dy if dy > 0 else -y / dy
    nearest = min(nearest, to_x_wall, to_y_wall)

    # The counter: a box. Find when the whisker is inside the box's x range and y range.
    left, top, right, bottom = COUNTER
    x_a = (left - x) / dx
    x_b = (right - x) / dx
    y_a = (top - y) / dy
    y_b = (bottom - y) / dy
    enters = max(min(x_a, x_b), min(y_a, y_b), 0)
    leaves = min(max(x_a, x_b), max(y_a, y_b))
    if enters <= leaves and enters < nearest:
        nearest = enters

    # Table and chairs: circles. Solve for where the whisker first touches each one.
    for cx, cy, radius in circles():
        to_x = cx - x
        to_y = cy - y
        along = to_x * dx + to_y * dy  # how far along the whisker the circle's centre is
        gap = along * along - (to_x**2 + to_y**2 - radius**2)
        if gap >= 0:
            touch = along - math.sqrt(gap)
            if 0 < touch < nearest:
                nearest = touch

    return nearest


def blocked(x, y):
    """True if a mouse centred at (x, y) would overlap a wall or furniture."""
    if x < BODY_RADIUS or x > FLOOR_WIDTH - BODY_RADIUS:
        return True
    if y < BODY_RADIUS or y > FLOOR_HEIGHT - BODY_RADIUS:
        return True
    left, top, right, bottom = COUNTER
    gap_x = max(left, min(x, right)) - x
    gap_y = max(top, min(y, bottom)) - y
    if gap_x**2 + gap_y**2 < BODY_RADIUS**2:
        return True
    for cx, cy, radius in circles():
        if (cx - x) ** 2 + (cy - y) ** 2 < (radius + BODY_RADIUS) ** 2:
            return True
    return False


def distance_to_cheese(mouse):
    return math.hypot(mouse.cheese_x - mouse.x, mouse.cheese_y - mouse.y)


def senses(mouse):
    """The 7 numbers Cheddar's brain sees: 3 whiskers, the smell of the cheese, and where he is."""
    numbers = [whisker_distance(mouse.x, mouse.y, mouse.angle + a) / WHISKER_REACH for a in WHISKER_ANGLES]

    # Smell: which way the cheese is, relative to where he faces. Strong up close, faint far away.
    cos = math.cos(mouse.angle)
    sin = math.sin(mouse.angle)
    to_x = mouse.cheese_x - mouse.x
    to_y = mouse.cheese_y - mouse.y
    distance = math.hypot(to_x, to_y) or 1e-9
    strength = math.exp(-distance / SMELL_RANGE) / distance  # divided by distance to make a direction
    numbers.append((to_x * cos + to_y * sin) * strength)  # cheese ahead
    numbers.append((to_y * cos - to_x * sin) * strength)  # cheese to the side

    # Where he is on the floor, from -1 to 1 each way.
    numbers.append(mouse.x / FLOOR_WIDTH * 2 - 1)
    numbers.append(mouse.y / FLOOR_HEIGHT * 2 - 1)
    return numbers


def step(mouse, turn, run):
    """Moves Cheddar one tick. Furniture and walls stop him where he is."""
    mouse.angle += turn * MAX_TURN
    speed = (run + 1) / 2 * MAX_SPEED  # run -1 stands still, run 1 is full speed
    x = mouse.x + speed * math.cos(mouse.angle)
    y = mouse.y + speed * math.sin(mouse.angle)
    if blocked(x, y):
        mouse.bumps += 1
    else:
        mouse.x = x
        mouse.y = y
    mouse.ticks += 1
    distance = distance_to_cheese(mouse)
    mouse.closest = min(mouse.closest, distance)
    if distance < CATCH_DISTANCE:
        mouse.found = True


def run_attempt(weights, mouse):
    """One attempt, played in place until he finds the cheese or time runs out."""
    while mouse.ticks < STEPS_PER_ATTEMPT and not mouse.found:
        turn, run = forward(weights, LAYER_SIZES, senses(mouse))
        step(mouse, float(turn), float(run))  # plain floats, not NumPy numbers


def found_amount(mouse):
    """What the attempt earns per point of `found`.

    1 for finding the cheese, plus up to 1 more for finding it quickly.
    Without the cheese, up to 0.5 for how close he got, so practice has something to climb.
    """
    if mouse.found:
        return 1 + (1 - mouse.ticks / STEPS_PER_ATTEMPT)
    return 0.5 * max(0, 1 - mouse.closest / 20)


# What the shared trainer (trainer.py) needs from a world.


def new_start(random, settings):
    """A fresh practice start: the cheese at one of the first `spots` marked spots, Cheddar at his hole."""
    spot = math.floor(random() * settings["spots"])
    cheese_x, cheese_y = CHEESE_SPOTS[spot]
    return mouse_at_hole(random, cheese_x, cheese_y)


def play(weights, start, settings):
    """One attempt from a copy of start. Returns the score and whether he found the cheese."""
    mouse = replace(start)
    run_attempt(weights, mouse)
    return settings["found"] * found_amount(mouse), mouse.found


def exam_starts(settings):
    """The Test, the same for every player: the cheese at each of the 8 spots once, in order."""
    random = make_random(EXAM_SEED)
    return [mouse_at_hole(random, x, y) for x, y in CHEESE_SPOTS]
