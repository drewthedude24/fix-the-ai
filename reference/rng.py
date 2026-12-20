"""Seeded random numbers.

The same seed always gives the same numbers, here and in the TypeScript port,
so any training run can be replayed and tested.
"""

import math

MASK = 0xFFFFFFFF  # keeps a number to 32 bits, the way JavaScript's integer math does


def make_random(seed):
    """Returns a function. Each call gives the next number from 0 up to (not including) 1.

    The recipe is a well-known small generator called mulberry32.
    """
    state = seed & MASK

    def random():
        nonlocal state
        state = (state + 0x6D2B79F5) & MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & MASK)) & MASK) ^ t
        return (t ^ (t >> 14)) / 4294967296

    return random


def normal(random):
    """One number from a bell curve centred on 0 with spread 1 (the Box-Muller method)."""
    distance = math.sqrt(-2 * math.log(1 - random()))
    angle = 2 * math.pi * random()
    return distance * math.cos(angle)
