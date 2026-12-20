# Decision 003: how the curve and picture levels learn

Status: decided on 2026-12-20. Applies to `reference/sgd.py` and `src/ml/sgd.ts`.

## What had to be decided

Spinny learns by trial and error (decision 002). The curve learner and the picture sorter are different: they have examples with right answers, so the network can learn from the slope of its mistake. Four choices:

1. How a mistake is measured.
2. How the weights are stepped.
3. How many examples each step uses.
4. What the outputs look like.

## What was chosen

- **Squared error for every level.** The loss is the mean of the squared differences between the outputs and the target. `loss_and_gradient` works it out for one example and walks the layers last to first to get the slope for every weight.
- **Plain gradient descent.** `new_weights = weights - learning_rate * average_gradient`. Nothing else.
- **Whole-batch steps.** Each step averages over every example in the level.
- **tanh outputs.** The last layer is tanh like every other layer (decision 001), so targets live between -1 and 1. The curve is scaled into about -0.8 to 0.8 and the two picture classes are -0.8 and 0.8.

## What was not chosen

- **Cross-entropy for the sorter.** It is the usual loss for classes and trains faster. Not chosen because a second loss means a second backward pass to explain and check, and squared error is good enough for two classes.
- **Momentum or Adam.** They make training steadier and hide a bad learning rate. Not chosen because one level's whole lesson is "the learning rate is too high", and that has to stay visible.
- **Mini-batches.** They are what large data sets need. Not chosen because the levels have a handful of points, and sampling would add randomness and a setting for nothing.
- **A linear last layer.** It would let targets go beyond -1 to 1. Not chosen because it would break the one shape and forward pass shared with Spinny (decision 001).

## What each choice costs

- Squared error pushes a sorter's outputs toward -0.8 and 0.8 even when the answer is already on the right side, so it learns a little slower than cross-entropy would.
- With plain gradient descent the player has to pick a sensible learning rate. That is intended.
- Whole-batch steps cost one pass over every example per step. That is cheap at this size and would not scale.
- Every target must be rescaled into -1 to 1 before it is used.

## What was measured

All numbers come from running `reference/sgd.py` on the toy problem in `reference/test_sgd.py`: fit y = sin(3x), scaled to -0.8 to 0.8, at 8 points, network [1, 8, 1], weights from seed 7, run once.

- The gradient matches a numerical gradient (each weight nudged by 1e-6 both ways). The largest difference was 7.7e-11 on [2, 3, 2] and 4.2e-10 on [1, 8, 8, 1].
- Learning rate 0.1, 200 steps: the loss went from 0.609 to 0.092.
- Learning rate 50, 50 steps: the loss went from 0.609 up to 1.291 and stayed there. The loss stopped changing, which fits the neurons saturating so the gradient shrank to almost nothing (not checked directly). It did not bounce, it got stuck.
- Learning rate 1, 200 steps: the loss ended at 0.023, but it went up on 105 of the 199 steps along the way, so it was bouncing while still improving.

## Limits of these numbers

- One toy problem, one seed, one run each.
- "Too high" depends on the problem. 50 is far too high here; the levels will need their own rates.
- Nothing here was measured on the real levels, which do not exist yet.
