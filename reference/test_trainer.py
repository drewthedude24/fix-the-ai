import numpy as np

import parking_lot
from trainer import exam, train

FIX = {"moving": 0, "closer": 10, "inside": 10, "crashing": -10}


def nothing(round_number, weights, score, success):
    pass


def test_reports_at_round_0_and_round_5():
    rounds_reported = []
    train(parking_lot, FIX, 1, 5, lambda round_number, *_: rounds_reported.append(round_number))
    assert rounds_reported == [0, 5]


def test_same_seed_gives_the_same_weights():
    assert np.array_equal(train(parking_lot, FIX, 1, 5, nothing), train(parking_lot, FIX, 1, 5, nothing))


def test_different_seeds_give_different_weights():
    assert not np.array_equal(train(parking_lot, FIX, 1, 5, nothing), train(parking_lot, FIX, 2, 5, nothing))


def test_exam_gives_one_result_per_exam_start():
    weights = train(parking_lot, FIX, 1, 0, nothing)
    results = exam(parking_lot, weights, FIX)
    assert len(results) == len(parking_lot.exam_starts(FIX))
    assert all(result in (True, False) for result in results)


def test_exam_starts_are_the_same_every_time():
    assert parking_lot.exam_starts(FIX) == parking_lot.exam_starts(FIX)
