# Decision 001: Spinny's brain shape and squashing function

Status: decided on 2026-12-20. Applies to `reference/network.py`.

## What had to be decided

1. How many neurons Spinny's brain has, and in how many layers.
2. Which squashing function (activation) each neuron uses after it adds up its inputs.

All numbers below come from the throwaway prototype: one brain training alone with the correct rewards, stopped at 200 practice rounds. "Parked" means it reached at least 95% parked.

## Brain shape

Spinny senses 12 numbers and outputs 2 (steering and gas).

| Shape            | Numbers in the brain | Parked       |
| ---------------- | -------------------- | ------------ |
| 12 → 16 → 16 → 2 | 514                  | 6 of 7       |
| 12 → 8 → 8 → 2   | 194                  | 3 of 7       |
| 12 → 16 → 2      | 242                  | not measured |

**Chosen: 12 → 16 → 16 → 2 for Spinny.**

The code accepts any shape, given as a list of layer sizes. That costs no extra code, and a later level (Crammer) is about a brain that is too big, so the player will change the size there. Level 1 keeps the shape fixed so its lesson stays about rewards.

## Squashing function

**Chosen: tanh in every layer.**

ReLU in the hidden layers was tried first, because most modern networks use it. It lost the bigger test, so the code went back to tanh.

| Hidden layers | Parked   | Median rounds to park | Seconds per round |
| ------------- | -------- | --------------------- | ----------------- |
| tanh          | 17 of 21 | 75                    | 0.042             |
| ReLU          | 10 of 21 | 100                   | 0.029             |

- tanh parks far more often.
- ReLU rounds are about 1.45 times faster, but it needs more rounds, so the time to park is about the same.
- The first comparison used 13 runs each and looked like a tie. That was too few runs to tell.

## Limits of these numbers

- One laptop, throwaway prototype code, one brain training alone with a 200 round limit.
- ReLU was run with training settings that were tuned for tanh. Tuning for ReLU might close the gap. That was not tried.

These will be measured again by the level checker once the real training code exists.
