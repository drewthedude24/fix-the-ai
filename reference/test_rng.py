from rng import make_random, normal


def test_same_seed_gives_same_numbers():
    a = make_random(42)
    b = make_random(42)
    assert [a() for _ in range(5)] == [b() for _ in range(5)]


def test_matches_javascript():
    # First values of mulberry32 with seed 1, computed in JavaScript.
    random = make_random(1)
    assert [random() for _ in range(3)] == [
        0.6270739405881613,
        0.002735721180215478,
        0.5274470399599522,
    ]


def test_numbers_stay_between_0_and_1():
    random = make_random(3)
    assert all(0 <= random() < 1 for _ in range(1000))


def test_normal_is_centred_on_0_with_spread_1():
    random = make_random(7)
    numbers = [normal(random) for _ in range(20000)]
    mean = sum(numbers) / len(numbers)
    spread = (sum((n - mean) ** 2 for n in numbers) / len(numbers)) ** 0.5
    assert abs(mean) < 0.03
    assert abs(spread - 1) < 0.03
