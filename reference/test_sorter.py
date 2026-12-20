import numpy as np

from network import weight_count
from rng import make_random
from sorter import LAYER_SIZES, exam, new_picture, practice_pile, share_right, train

BROKEN = {"pictures": 40, "cats": 5}


def test_a_picture_has_25_pixels_from_0_to_1():
    picture = new_picture(True, make_random(1))
    assert len(picture) == 25
    assert all(0 <= pixel <= 1 for pixel in picture)


def test_no_two_pictures_are_the_same():
    random = make_random(1)
    assert new_picture(True, random) != new_picture(True, random)


def test_practice_pile_has_the_asked_share_of_cats():
    pictures, is_cat = practice_pile(40, 5, make_random(1))
    assert len(pictures) == 40
    assert sum(is_cat) == 2


def test_exam_is_balanced_and_never_changes():
    pictures, is_cat = exam()
    assert sum(is_cat) == len(is_cat) - sum(is_cat)
    assert exam() == (pictures, is_cat)


def test_saying_dog_to_everything_gets_every_dog_and_no_cat():
    # All weights 0 except the output bias, so the output is always tanh(-1): "dog".
    weights = np.zeros(weight_count(LAYER_SIZES))
    weights[-1] = -1
    pictures, is_cat = exam()
    dogs = [p for p, cat in zip(pictures, is_cat) if not cat]
    cats = [p for p, cat in zip(pictures, is_cat) if cat]
    assert share_right(weights, dogs, [False] * len(dogs)) == 1
    assert share_right(weights, cats, [True] * len(cats)) == 0


def test_reports_at_round_0_and_round_5():
    rounds_reported = []
    train(BROKEN, 1, 5, lambda round_number, weights, results: rounds_reported.append(round_number))
    assert rounds_reported == [0, 5]


def test_same_seed_gives_the_same_weights():
    nothing = lambda round_number, weights, results: None
    assert np.array_equal(train(BROKEN, 1, 5, nothing), train(BROKEN, 1, 5, nothing))
