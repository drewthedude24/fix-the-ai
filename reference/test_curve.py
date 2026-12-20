import numpy as np

from curve import EXAM_POINTS, exam_points, learning_rate, practice_points, train, true_curve

ESPRESSO_FIXED = {"coffee": 5, "points": 20, "noise": 0, "neurons": 8}


def test_true_curve_stays_where_tanh_can_reach():
    xs = np.linspace(-1, 1, 201)
    assert max(abs(true_curve(x)) for x in xs) < 0.8


def test_each_cup_of_coffee_doubles_the_learning_rate():
    assert learning_rate(7) == 1
    assert learning_rate(8) == 2
    assert learning_rate(0) == 1 / 128


def test_practice_points_without_noise_sit_on_the_curve():
    xs, ys = practice_points(5, 0)
    assert len(xs) == 5
    assert all(-1 < x < 1 for x in xs)
    assert ys == [true_curve(x) for x in xs]


def test_practice_points_are_the_same_every_time():
    assert practice_points(6, 0.12) == practice_points(6, 0.12)


def test_noise_shakes_the_practice_points_off_the_curve():
    xs, ys = practice_points(6, 0.12)
    assert all(y != true_curve(x) for x, y in zip(xs, ys))


def test_exam_points_sit_on_the_curve_from_end_to_end():
    xs, ys = exam_points()
    assert len(xs) == EXAM_POINTS
    assert xs[0] == -1 and xs[-1] == 1
    assert ys == [true_curve(x) for x in xs]


def test_reports_at_round_0_and_round_5():
    reports = []
    train(ESPRESSO_FIXED, 1, 5, lambda round_number, weights, practice, exam: reports.append(round_number))
    assert reports == [0, 5]


def test_same_seed_gives_the_same_weights():
    nothing = lambda round_number, weights, practice, exam: None
    assert np.array_equal(train(ESPRESSO_FIXED, 1, 5, nothing), train(ESPRESSO_FIXED, 1, 5, nothing))
    assert not np.array_equal(train(ESPRESSO_FIXED, 1, 5, nothing), train(ESPRESSO_FIXED, 2, 5, nothing))
