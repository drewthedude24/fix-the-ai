import numpy as np

from es import new_adam, practice_round
from rng import make_random, normal

TARGET = np.array([1.0, -2.0, 0.5, 3.0])


def score(weights):
    # Best possible score is 0, when the weights equal the target.
    return -np.sum((weights - TARGET) ** 2)


def train(seed, rounds):
    random = make_random(seed)
    weights = np.array([normal(random) for _ in TARGET])
    start_score = score(weights)
    adam = new_adam(len(weights))
    for _ in range(rounds):
        weights = practice_round(weights, score, random, adam)
    return weights, start_score


def test_30_rounds_clearly_improve_the_score():
    weights, start_score = train(seed=1, rounds=30)
    assert score(weights) > start_score / 4


def test_same_seed_gives_identical_weights():
    first, _ = train(seed=2, rounds=5)
    second, _ = train(seed=2, rounds=5)
    assert np.array_equal(first, second)
