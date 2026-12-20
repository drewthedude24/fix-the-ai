"""The picture sorter: Professor Woof learns to tell tiny dog pictures from tiny cat pictures.

A picture is a 5 by 5 grid of pixels, read row by row into 25 numbers from 0 (blank) to 1 (ink).
A cat has pointy ears up at the top corners. A dog has a round head and floppy ears hanging down.
Ported to src/sim/sorter.ts (pictures and exam) and src/levels/sorterTrainer.ts (training).
"""

import math

import numpy as np

from network import forward, weight_count
from rng import make_random, normal
from sgd import training_step

SIZE = 5
CAT = [
    1, 0, 0, 0, 1,
    1, 1, 1, 1, 1,
    1, 0, 1, 0, 1,
    1, 1, 1, 1, 1,
    0, 1, 1, 1, 0,
]
DOG = [
    0, 1, 1, 1, 0,
    1, 1, 1, 1, 1,
    1, 0, 1, 0, 1,
    1, 1, 1, 1, 1,
    1, 0, 1, 0, 1,
]

LAYER_SIZES = [SIZE * SIZE, 6, 1]
CAT_TARGET = 0.8  # the output for "cat"; above 0 means he says cat
DOG_TARGET = -0.8  # the output for "dog"
NOISE = 0.25  # spread of the random speckle on every pixel
EXAM_SEED = 2026  # the exam never changes
EXAM_EACH = 10  # exam pictures of each animal

LEARNING_RATE = 0.01
START_WEIGHT_SPREAD = 0.1
TEST_EVERY = 5
WIN_AT = 0.9
MIN_ROUNDS = 20


def new_picture(is_cat, random):
    """One picture: the animal's outline, drawn a random darkness, with speckle on every pixel."""
    outline = CAT if is_cat else DOG
    ink = 0.6 + 0.4 * random()  # how dark this drawing is
    pixels = []
    for value in outline:
        pixel = value * ink + NOISE * normal(random)
        pixels.append(min(1.0, max(0.0, pixel)))  # keep it between blank and full ink
    return pixels


def practice_pile(size, cat_percent, random):
    """The pictures Woof practises on. Returns (pictures, is_cat), cats first."""
    cats = math.floor(size * cat_percent / 100 + 0.5)  # round half up, like JavaScript
    is_cat = [i < cats for i in range(size)]
    pictures = [new_picture(cat, random) for cat in is_cat]
    return pictures, is_cat


def exam():
    """The fixed exam: as many cats as dogs, taking turns, always the same pictures."""
    random = make_random(EXAM_SEED)
    is_cat = [i % 2 == 1 for i in range(2 * EXAM_EACH)]
    pictures = [new_picture(cat, random) for cat in is_cat]
    return pictures, is_cat


def says_cat(weights, picture):
    """Woof's answer: True for cat, False for dog."""
    return forward(weights, LAYER_SIZES, picture)[0] > 0


def share_right(weights, pictures, is_cat):
    """Share of the pictures Woof sorts correctly."""
    right = sum(says_cat(weights, p) == cat for p, cat in zip(pictures, is_cat))
    return right / len(pictures)


def train(settings, seed, rounds, report):
    """Trains one brain.

    Calls report(round_number, weights, results) every TEST_EVERY rounds, where results is
    (practice percent right, success, exam dogs right, exam cats right).
    success is the lower of the two exam shares, so saying "dog" to everything scores 0.
    Returns the final weights.
    """
    random = make_random(seed)
    weights = np.array([normal(random) * START_WEIGHT_SPREAD for _ in range(weight_count(LAYER_SIZES))])
    pictures, is_cat = practice_pile(settings["pictures"], settings["cats"], random)
    targets = [[CAT_TARGET] if cat else [DOG_TARGET] for cat in is_cat]
    exam_pictures, exam_is_cat = exam()
    exam_dogs = [p for p, cat in zip(exam_pictures, exam_is_cat) if not cat]
    exam_cats = [p for p, cat in zip(exam_pictures, exam_is_cat) if cat]

    for round_number in range(rounds + 1):
        if round_number % TEST_EVERY == 0:
            # Test: the practice mark he sees, and the exam on each animal separately.
            practice = 100 * share_right(weights, pictures, is_cat)
            dogs_right = share_right(weights, exam_dogs, [False] * len(exam_dogs))
            cats_right = share_right(weights, exam_cats, [True] * len(exam_cats))
            success = min(dogs_right, cats_right)
            report(round_number, weights, (practice, success, dogs_right, cats_right))
            if success >= WIN_AT and round_number >= MIN_ROUNDS:
                break
        if round_number == rounds:
            break

        # One practice round: one step of gradient descent on the whole pile.
        weights, _ = training_step(weights, LAYER_SIZES, pictures, targets, LEARNING_RATE)

    return weights
