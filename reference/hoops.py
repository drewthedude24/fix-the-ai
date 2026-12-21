"""The gym Airball shoots in.

Plain floats and the math module only, so this ports to TypeScript number for number.
The gym is seen from the side, in metres. x runs left to right, y runs up from the floor.
Airball stands on the left and shoots at the hoop on the right.
"""

import math
from dataclasses import dataclass

from network import forward
from rng import make_random

LAYER_SIZES = [1, 8, 2]

HOOP_X = 9.0  # centre of the ring
HOOP_Y = 3.05  # height of the ring
RING_RADIUS = 0.23
BALL_RADIUS = 0.12
BOARD_X = HOOP_X + 0.38  # front face of the backboard
BOARD_BOTTOM = HOOP_Y - 0.15
BOARD_TOP = HOOP_Y + 0.9
HAND_HEIGHT = 1.6  # where Airball lets go of the ball
BOUNCE = 0.6  # share of speed kept after hitting the rim or the board

NEAREST = 1.5  # practice spots run from this far from the hoop...
FARTHEST = 7.5  # ...to this far
SHOTS = 3  # shots in one attempt, all from the same spot
MADE_TO_PASS = 1  # an attempt succeeds when at least this many go in

LOWEST_ANGLE = 0.2  # radians above flat, when the brain's angle output is -1
ANGLE_RANGE = 1.0  # how much steeper the angle gets as that output goes from -1 to 1
SLOWEST = 2.0  # metres per second, when the brain's power output is -1
FASTEST = 20.0  # metres per second, when it is 1
WOBBLE = 0.02  # no two shots are the same: each one's speed is off by up to this share

CLOSE_RANGE = 6.0  # coming down farther than this from the ring's centre earns no "close" points

GRAVITY = 9.8
TIME_STEP = 0.01
MAX_STEPS = 400  # 4 seconds, longer than any shot

EXAM_SEED = 2026  # every player's Test uses the same spots
EXAM_STARTS = 5


@dataclass
class Spot:
    distance: float  # from the hoop, in metres
    wobbles: list  # one number from -1 to 1 per shot: how far off its speed comes out


@dataclass
class Shot:
    path: list  # where the ball was each tick, as (x, y)
    made: bool  # went down through the ring
    miss: float  # where it first came down past the ring's height, from the ring's centre: below 0 is short
    touched: bool  # hit the rim or the backboard


def new_spot(random):
    """Where one attempt shoots from, and how each of its shots will wobble."""
    distance = NEAREST + random() * (FARTHEST - NEAREST)
    wobbles = [random() * 2 - 1 for _ in range(SHOTS)]
    return Spot(distance, wobbles)


def bounce_off_point(x, y, vx, vy, point_x, point_y):
    """If the ball overlaps a point (a rim edge), push it out and bounce it off. Returns the new state."""
    away_x = x - point_x
    away_y = y - point_y
    gap = math.sqrt(away_x * away_x + away_y * away_y)
    if gap >= BALL_RADIUS or gap == 0:
        return x, y, vx, vy, False
    # The direction from the rim edge to the ball's centre.
    nx = away_x / gap
    ny = away_y / gap
    # Push the ball out so it just touches.
    x = point_x + nx * BALL_RADIUS
    y = point_y + ny * BALL_RADIUS
    # Flip the part of the velocity that points into the rim, and lose some speed.
    toward = vx * nx + vy * ny
    if toward < 0:
        vx = (vx - 2 * toward * nx) * BOUNCE
        vy = (vy - 2 * toward * ny) * BOUNCE
    return x, y, vx, vy, True


def shoot(distance, angle, speed):
    """Flies one shot from `distance` metres in front of the hoop. Returns a Shot."""
    x = HOOP_X - distance
    y = HAND_HEIGHT
    vx = speed * math.cos(angle)
    vy = speed * math.sin(angle)
    path = [(x, y)]
    miss = -CLOSE_RANGE  # a shot that never gets as high as the ring counts as far short
    came_down = False
    touched = False
    made = False

    for _ in range(MAX_STEPS):
        # Gravity slows the rise and speeds the fall, then the ball moves.
        vy -= GRAVITY * TIME_STEP
        before_x = x
        before_y = y
        x += vx * TIME_STEP
        y += vy * TIME_STEP

        # The two edges of the ring, seen from the side, are two points.
        for edge_x in (HOOP_X - RING_RADIUS, HOOP_X + RING_RADIUS):
            x, y, vx, vy, hit = bounce_off_point(x, y, vx, vy, edge_x, HOOP_Y)
            touched = touched or hit

        # The backboard: a flat wall the ball bounces straight back from, if it reached the front face this tick.
        if before_x + BALL_RADIUS <= BOARD_X < x + BALL_RADIUS and BOARD_BOTTOM < y < BOARD_TOP:
            x = BOARD_X - BALL_RADIUS
            vx = -vx * BOUNCE
            touched = True

        # Coming down past the ring's height. Between the ring's two edges, that is a basket.
        if before_y >= HOOP_Y > y:
            if not came_down:
                came_down = True
                miss = max(-CLOSE_RANGE, min(CLOSE_RANGE, x - HOOP_X))
            if abs(x - HOOP_X) < RING_RADIUS:
                made = True

        path.append((x, y))
        if made or y < BALL_RADIUS:
            break

    return Shot(path, made, miss, touched)


def aim(weights, distance):
    """The brain picks a launch angle and speed from the one thing it senses: how far away the hoop is."""
    # The distance, moved and scaled to run from -1 (nearest spot) to 1 (farthest).
    middle = (NEAREST + FARTHEST) / 2
    half = (FARTHEST - NEAREST) / 2
    angle_out, power_out = forward(weights, LAYER_SIZES, [(distance - middle) / half])
    # Each output runs from -1 to 1. Turn them into an angle and a speed.
    angle = LOWEST_ANGLE + ANGLE_RANGE * (1 + float(angle_out)) / 2
    speed = SLOWEST + (FASTEST - SLOWEST) * (1 + float(power_out)) / 2
    return angle, speed


def shoot_attempt(weights, spot):
    """All the shots of one attempt. The brain aims once, then each shot wobbles a little."""
    angle, speed = aim(weights, spot.distance)
    return [shoot(spot.distance, angle, speed * (1 + WOBBLE * wobble)) for wobble in spot.wobbles]


def amounts(shot):
    """What one shot did, by name. The score is these times the player's settings."""
    return {
        "score": 1 if shot.made else 0,
        "close": max(0.0, 1 - abs(shot.miss) / CLOSE_RANGE),
        "airball": 0 if shot.made or shot.touched else 1,
    }


# What the shared trainer (trainer.py) needs from a world.


def new_start(random, settings):
    """A fresh practice start: a spot on the floor."""
    return new_spot(random)


def play(weights, start, settings):
    """One attempt from the spot `start`. Returns the score and whether at least one shot went in."""
    score = 0
    made = 0
    for shot in shoot_attempt(weights, start):
        for name, amount in amounts(shot).items():
            score += settings[name] * amount
        made += shot.made
    return score, made >= MADE_TO_PASS


def exam_starts(settings):
    """The Test's spots, the same for every player and never the same as a practice spot."""
    random = make_random(EXAM_SEED)
    return [new_spot(random) for _ in range(EXAM_STARTS)]
