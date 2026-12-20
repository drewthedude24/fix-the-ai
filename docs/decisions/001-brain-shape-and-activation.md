# Decision 001: Spinny's brain shape and squashing function

Status: chosen by the maintainer on 2026-12-20. Applies to `reference/network.py`.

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

| Option                                    | Parked  | Speed                             |
| ----------------------------------------- | ------- | --------------------------------- |
| tanh in every layer                       | 9 of 13 | baseline                          |
| ReLU in hidden layers, tanh on the output | 8 of 13 | about 1.7x more rounds per second |

**Chosen: ReLU in the hidden layers, tanh on the output layer.**

- The two are equally reliable within the noise of 13 runs each.
- ReLU is cheaper to compute, so training does more rounds in the same time.
- ReLU is what most modern networks use, so the Learn pages teach what players will meet elsewhere.
- The output layer keeps tanh because steering and gas must stay between -1 and 1.

## Limits of these numbers

- Small samples, one laptop, throwaway prototype code.
- Six of the tanh runs were cut off near round 85 because the laptop was overloaded, so tanh's count is a slight undercount.
- The speed figure comes from one batch where both ran side by side.
- ReLU was run with training settings that were tuned for tanh.

These will be measured again by the level checker once the real training code exists.

## Update, later on 2026-12-20

More runs changed the picture. With 21 trainings each, tanh parked 17 times and ReLU 10. ReLU is about 1.45 times faster per round, not 1.7, and it needs more rounds, so "equally reliable" above was wrong. It came from too few runs. The numbers are in decision 002, and the squashing function choice is open again.
