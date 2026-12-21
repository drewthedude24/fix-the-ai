"""The golf course Chip plays on.

Plain floats and the math module only, so this ports to TypeScript number for number.
One hole, seen from above. x runs left to right (tee to green) and y runs top to bottom.
Chip hits the ball, it lands, and only where it lands matters: nothing rolls or bounces.
"""

import math
from dataclasses import dataclass

from network import forward
from rng import make_random

LAYER_SIZES = [5, 8, 8, 2]

COURSE_WIDTH = 40
COURSE_HEIGHT = 22
PAR = 3
MAX_STROKES = 25  # enough strokes for a tapping Chip to show what he does

SHORTEST_SHOT = 0.4
LONGEST_SHOT = 24
MOST_AIM = 0.5  # radians either side of the hole
DISTANCE_WOBBLE = 0.08  # a shot flies up to 8% shorter or longer than meant
AIM_WOBBLE = 0.04  # and up to this many radians off line
SAND_SHOT = 0.5  # a shot out of sand flies half as far
CUP_RADIUS = 0.7  # a ball stopping this close to the hole drops in
NO_WATER = 1.5  # what the water senses read when no water lies on the way to the hole

EXAM_SEED = 2026  # every player's Test uses the same holes
EXAM_HOLES = 5


@dataclass(frozen=True)
class Hole:
    """One hole made by the map maker. Circles are (x, y, radius)."""

    tee_x: float
    tee_y: float
    flag_x: float
    flag_y: float
    bend_x: float  # the fairway curves from the tee to the green through this point
    bend_y: float
    bunker: tuple
    pond: tuple
    seed: int  # seeds the wobble of every shot on this hole, so an attempt can be replayed


@dataclass
class Ball:
    x: float
    y: float
    strokes: int = 0
    holed: bool = False


def on_fairway(hole, t):
    """The point a share t of the way along the fairway's curve (0 is the tee, 1 the flag)."""
    x = (1 - t) ** 2 * hole.tee_x + 2 * (1 - t) * t * hole.bend_x + t**2 * hole.flag_x
    y = (1 - t) ** 2 * hole.tee_y + 2 * (1 - t) * t * hole.bend_y + t**2 * hole.flag_y
    return x, y


def new_hole(random):
    """The map maker: a fresh hole with the tee on the left and the green on the right."""
    tee_x = 3 + random() * 2
    tee_y = 6 + random() * 10
    flag_x = 30 + random() * 7
    flag_y = 4 + random() * 14
    bend_x = (tee_x + flag_x) / 2
    bend_y = 3 + random() * 16
    hole = Hole(tee_x, tee_y, flag_x, flag_y, bend_x, bend_y, (0, 0, 0), (0, 0, 0), 0)

    # The bunker guards the green. The pond sits somewhere on the way there.
    bunker_x, bunker_y = on_fairway(hole, 0.75 + random() * 0.15)
    bunker = (bunker_x, bunker_y + (random() - 0.5) * 3, 1.6 + random() * 0.6)
    pond_x, pond_y = on_fairway(hole, 0.35 + random() * 0.3)
    pond = (pond_x, pond_y + (random() - 0.5) * 4, 2.2 + random() * 1.3)
    seed = math.floor(random() * 4294967296)
    return Hole(tee_x, tee_y, flag_x, flag_y, bend_x, bend_y, bunker, pond, seed)


def inside(x, y, circle):
    circle_x, circle_y, radius = circle
    return (x - circle_x) ** 2 + (y - circle_y) ** 2 < radius**2


def distance_to_hole(hole, ball):
    return math.hypot(hole.flag_x - ball.x, hole.flag_y - ball.y)


def water_on_the_way(hole, ball):
    """How far along the straight line to the hole the pond starts and ends, or None if it misses."""
    to_hole = distance_to_hole(hole, ball) or 1e-9
    dx = (hole.flag_x - ball.x) / to_hole
    dy = (hole.flag_y - ball.y) / to_hole
    pond_x, pond_y, radius = hole.pond
    along = (pond_x - ball.x) * dx + (pond_y - ball.y) * dy  # how far along the line the pond's centre is
    beside = (pond_y - ball.y) * dx - (pond_x - ball.x) * dy  # how far off the line it is
    if along <= 0 or abs(beside) >= radius:
        return None
    half_chord = math.sqrt(radius**2 - beside**2)
    return along - half_chord, along + half_chord


def senses(hole, ball):
    """The 5 numbers Chip's brain sees."""
    water = water_on_the_way(hole, ball)
    return [
        distance_to_hole(hole, ball) / LONGEST_SHOT,
        1 if inside(ball.x, ball.y, hole.bunker) else 0,
        water[0] / LONGEST_SHOT if water else NO_WATER,
        water[1] / LONGEST_SHOT if water else NO_WATER,
        ball.strokes / 10,
    ]


def landing(hole, ball, aim, power, random):
    """Where a shot lands. aim and power run from -1 to 1."""
    # Where Chip means to hit it: power picks the length, aim turns it away from the hole.
    length = SHORTEST_SHOT + (power + 1) / 2 * (LONGEST_SHOT - SHORTEST_SHOT)
    if inside(ball.x, ball.y, hole.bunker):
        length *= SAND_SHOT
    angle = math.atan2(hole.flag_y - ball.y, hole.flag_x - ball.x) + aim * MOST_AIM

    # Nobody hits it perfectly: a little wobble in length and direction.
    length *= 1 + (random() * 2 - 1) * DISTANCE_WOBBLE
    angle += (random() * 2 - 1) * AIM_WOBBLE

    # Kept on the course.
    x = min(COURSE_WIDTH - 0.5, max(0.5, ball.x + length * math.cos(angle)))
    y = min(COURSE_HEIGHT - 0.5, max(0.5, ball.y + length * math.sin(angle)))
    return x, y


def land(hole, ball, x, y):
    """The stroke is over and the ball came down at (x, y). Returns what happened, by name."""
    distance_before = distance_to_hole(hole, ball)
    ball.strokes += 1

    # In the water: the ball comes back to where it was.
    if inside(x, y, hole.pond):
        return {"closer": 0, "hole": 0, "stroke": 1, "water": 1}

    ball.x = x
    ball.y = y
    distance_after = distance_to_hole(hole, ball)
    ball.holed = distance_after < CUP_RADIUS
    return {
        "closer": 1 if distance_after < distance_before else 0,
        "hole": 1 if ball.holed else 0,
        "stroke": 1,
        "water": 0,
    }


def shoot(hole, ball, aim, power, random):
    """One stroke: where it lands, then what happens there."""
    x, y = landing(hole, ball, aim, power, random)
    return land(hole, ball, x, y)


def play_hole(weights, hole, ball, rewards):
    """One attempt. Returns the score: each stroke's amounts times the rewards, added up.

    The ball is played in place, so afterwards it shows where it ended up.
    """
    random = make_random(hole.seed)
    score = 0
    while not ball.holed and ball.strokes < MAX_STROKES:
        aim, power = forward(weights, LAYER_SIZES, senses(hole, ball))
        events = shoot(hole, ball, float(aim), float(power), random)  # plain floats, not NumPy numbers
        for name, amount in events.items():
            score += rewards[name] * amount
    return score


def made_par(ball):
    return ball.holed and ball.strokes <= PAR


# What the shared trainer (trainer.py) needs from a world.


def new_start(random, settings):
    """A fresh practice start: a new hole, with the ball on its tee."""
    return new_hole(random)


def play(weights, start, settings):
    """One attempt at the hole. Returns the score and whether Chip made par or better."""
    ball = Ball(start.tee_x, start.tee_y)
    score = play_hole(weights, start, ball, settings)
    return score, made_par(ball)


def exam_starts(settings):
    """The Test: holes the map maker never showed Chip in practice, the same for every player."""
    random = make_random(EXAM_SEED)
    return [new_hole(random) for _ in range(EXAM_HOLES)]
