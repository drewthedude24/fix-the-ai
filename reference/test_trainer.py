import numpy as np

from trainer import train

FIX = {"moving": 0, "closer": 10, "inside": 10, "crashing": -10}


def test_reports_at_round_0_and_round_5():
    rounds_reported = []
    train(FIX, 1, 5, lambda round_number, weights, results: rounds_reported.append(round_number))
    assert rounds_reported == [0, 5]


def test_same_seed_gives_the_same_weights():
    nothing = lambda round_number, weights, results: None
    assert np.array_equal(train(FIX, 1, 5, nothing), train(FIX, 1, 5, nothing))


def test_different_seeds_give_different_weights():
    nothing = lambda round_number, weights, results: None
    assert not np.array_equal(train(FIX, 1, 5, nothing), train(FIX, 2, 5, nothing))
