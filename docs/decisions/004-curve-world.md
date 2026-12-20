# Decision 004: the curve world, Espresso and Crammer

Status: decided on 2026-12-20. Applies to `reference/curve.py`, `src/sim/curve.ts`, `src/levels/curveTrainer.ts`, `levels/espresso.json` and `levels/crammer.json`.

## What had to be decided

1. What the network learns, and what counts as a right answer.
2. The brain shape and how it trains.
3. Settings for Espresso (learning rate) and Crammer (overfitting) that are broken for every seed and fixed for almost every seed.

## What was chosen

- **The curve.** The hidden answer is y = 0.6 sin(3x) + 0.2x for x from -1 to 1. It stays inside -0.8 to 0.8, where tanh can reach (decision 003).
- **Practice points.** `points` of them, spread evenly over -1 to 1. Each is moved off the curve by `noise` times a bell-curve number. They come from a fixed random seed (7), so they depend only on the settings. The brain's seed only changes its starting weights, so all six brains in the game practice on the same sheet, and the view can draw it.
- **The exam.** 41 points exactly on the curve, evenly spread from -1 to 1, never practiced on. An answer within 0.1 of the right y is right.
- **What is reported.** `success` is the share of exam points right. `score` is the share of practice points right, times 100. So the graph shows practice and exam side by side, and Crammer's gap shows on it.
- **Win.** 90% of the exam right, after at least 20 rounds.
- **Brain.** One input (x), one hidden layer of `neurons`, one output (y). tanh everywhere. Starting weights are bell-curve numbers times 0.5.
- **Training.** Plain whole-batch gradient descent from `sgd.training_step` (decision 003). A round is 25 steps. The brain is tested every 5 rounds, up to 200 rounds.
- **Coffee.** The learning rate is 2 to the power of (coffee minus 7). Each cup doubles it, and 7 cups is a rate of 1. One slider then covers 1/128 to 8.

25 steps is odd on purpose. When the rate is too high the curve jumps up and down on every step. Reports come every 125 steps, an odd number, so each picture catches the other side of the jump and the player sees it bounce. With an even number every picture would catch the same side and the curve would look still.

## What was not chosen

- **Two hidden layers.** Tried first. At a too-high rate the neurons saturated and the curve froze into a flat line or a staircase pinned at -1 and 1. That is "stuck", not "bouncing", and it looks dull. One hidden layer bounces cleanly.
- **Noise 0.15.** Tried first for Crammer. The fix was fragile: 40 points won 6 of 6, but 30 and 36 points won only 1 of 6 each. At 0.12 every count from 20 up wins.
- **Starting spread 1.0.** Some starting brains were already saturated, so even a tiny learning rate could not move them.
- **A brain-size slider for Crammer.** A smaller brain is also an honest fix, but the level screen passes the slider values to the view and the brain picture. If the player moved a brain-size slider after training, the shown weights would no longer fit the brain's shape. Crammer has one slider, practice points.

## The levels

| Level    | Broken               | Fixed                                   |
| -------- | -------------------- | --------------------------------------- |
| Espresso | coffee 8 (rate 2)    | coffee 3 to 6, for example 4 (rate 1/8) |
| Crammer  | 5 points, noise 0.12 | 15 points or more, noise 0.12           |

Espresso: 20 points, no noise, 8 neurons. Crammer: coffee 5 (rate 1/4), 16 neurons.

## What was measured

All numbers come from `python3 reference/check_curve_levels.py` (seeds 1 to 6, 200 rounds, the same early stop as the game), run on one laptop with 10 runs at once. It took about 26 seconds. "Jump" is how far the drawn curve moved, on average over the exam points, between the last two pictures the player sees. "Practice loss" is the mean squared miss on the practice points at the end.

### Espresso broken: 8 cups

| Seed | Result        | Practice | Exam | Best exam | Practice loss | Jump  |
| ---- | ------------- | -------- | ---- | --------- | ------------- | ----- |
| 1    | no win in 200 | 35%      | 34%  | 34%       | 0.0342        | 0.302 |
| 2    | no win in 200 | 20%      | 24%  | 63%       | 0.0346        | 0.195 |
| 3    | no win in 200 | 20%      | 20%  | 71%       | 0.0383        | 0.197 |
| 4    | no win in 200 | 35%      | 34%  | 34%       | 0.0342        | 0.302 |
| 5    | no win in 200 | 35%      | 34%  | 56%       | 0.0342        | 0.302 |
| 6    | no win in 200 | 35%      | 39%  | 83%       | 0.0215        | 0.245 |

No seed wins. The curve jumps by 0.2 to 0.3 between pictures, so it visibly bounces. A separate step-by-step look at 8 cups (4000 steps, seeds 1 to 6) showed the curve flipping between two shapes about 0.25 apart on every step, around the answer. The loss stays stuck near 0.034, which is ten times the fixed runs.

### Espresso fixed: 4 cups and 5 cups

| Seed | 4 cups    | Jump  | 5 cups    | Jump  |
| ---- | --------- | ----- | --------- | ----- |
| 1    | won at 55 | 0.003 | won at 30 | 0.005 |
| 2    | won at 90 | 0.002 | won at 50 | 0.003 |
| 3    | won at 40 | 0.013 | won at 20 | 0.031 |
| 4    | won at 60 | 0.003 | won at 30 | 0.008 |
| 5    | won at 65 | 0.009 | won at 35 | 0.016 |
| 6    | won at 45 | 0.013 | won at 25 | 0.023 |

6 of 6 win at both. Exam 90% to 95%, practice loss about 0.004.

### Espresso too low: 0 cups

| Seed | Result        | Exam | Best exam | Practice loss |
| ---- | ------------- | ---- | --------- | ------------- |
| 1    | no win in 200 | 39%  | 39%       | 0.0214        |
| 2    | no win in 200 | 32%  | 32%       | 0.0345        |
| 3    | no win in 200 | 34%  | 34%       | 0.0236        |
| 4    | no win in 200 | 37%  | 37%       | 0.0265        |
| 5    | no win in 200 | 32%  | 32%       | 0.0336        |
| 6    | no win in 200 | 37%  | 37%       | 0.0263        |

No seed wins. The curve hardly moves (jump 0.001 or less): it is too slow, not wrong.

### Every cup, Espresso settings

A throwaway sweep with the same `train`, seeds 1 to 6, counted wins for each cup:

| Cups | 0   | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  |
| ---- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Wins | 0   | 0   | 2   | 6   | 6   | 6   | 6   | 0   | 0   | 0   | 0   |

There is a sweet spot from 3 to 6 cups. At 7 the curve settles in the wrong place, about 63% of the exam right. At 9 and 10 most seeds jump once and get stuck: the loss goes to 1.285, which is the output pinned at -1 or 1 everywhere. That matches the "stuck" result in decision 003.

### Crammer broken: 5 points

| Seed | Result        | Practice | Exam | Best exam | Practice loss |
| ---- | ------------- | -------- | ---- | --------- | ------------- |
| 1    | no win in 200 | 100%     | 76%  | 78%       | 5.3e-11       |
| 2    | no win in 200 | 100%     | 78%  | 78%       | 1.2e-07       |
| 3    | no win in 200 | 100%     | 78%  | 83%       | 2.2e-08       |
| 4    | no win in 200 | 100%     | 78%  | 80%       | 2.9e-10       |
| 5    | no win in 200 | 100%     | 78%  | 80%       | 7.5e-11       |
| 6    | no win in 200 | 100%     | 76%  | 80%       | 3.4e-07       |

Every seed gets all 5 practice points right with a practice loss under 0.000001, and fails the exam.

Why 5 and not 6: the level screen shows the brain with the best exam once training ends. At 6 points that brain was an early one that had not finished memorising (on 5 of the 6 seeds it still missed 1 or 2 of the 6 practice points), so the picture did not show the cramming. A separate run of seeds 1 to 6 found that at 5 points the brain with the best exam already had every practice point right, on all 6 seeds.

### Crammer wrong fix: 10 points

| Seed | Result        | Practice | Exam | Best exam | Practice loss |
| ---- | ------------- | -------- | ---- | --------- | ------------- |
| 1    | no win in 200 | 80%      | 71%  | 76%       | 3.2e-03       |
| 2    | no win in 200 | 100%     | 73%  | 78%       | 2.9e-03       |
| 3    | no win in 200 | 90%      | 71%  | 88%       | 3.4e-03       |
| 4    | no win in 200 | 80%      | 68%  | 85%       | 4.1e-03       |
| 5    | no win in 200 | 80%      | 71%  | 80%       | 3.3e-03       |
| 6    | no win in 200 | 100%     | 73%  | 80%       | 3.0e-03       |

A little more practice is not enough.

### Crammer fixed: 20 and 40 points

| Seed | 20 points  | Practice | Practice loss | 40 points | Practice | Practice loss |
| ---- | ---------- | -------- | ------------- | --------- | -------- | ------------- |
| 1    | won at 100 | 65%      | 0.0094        | won at 40 | 42%      | 0.0183        |
| 2    | won at 65  | 65%      | 0.0099        | won at 50 | 45%      | 0.0178        |
| 3    | won at 55  | 50%      | 0.0095        | won at 30 | 45%      | 0.0173        |
| 4    | won at 35  | 55%      | 0.0099        | won at 35 | 45%      | 0.0173        |
| 5    | won at 85  | 65%      | 0.0094        | won at 50 | 45%      | 0.0175        |
| 6    | won at 95  | 50%      | 0.0096        | won at 55 | 45%      | 0.0176        |

6 of 6 win at both. Practice drops to about half right, because the noisy points sit off the curve and a good fit does not chase them. That is the lesson of the level.

### Every point count, Crammer settings

The same throwaway sweep, seeds 1 to 6:

| Points | 4   | 5   | 6   | 7   | 8   | 10  | 15  | 20  | 25  | 30  | 35  | 40  | 45  | 50  | 55  | 60  |
| ------ | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Wins   | 0   | 0   | 0   | 0   | 0   | 0   | 5   | 6   | 5   | 5   | 3   | 6   | 6   | 6   | 6   | 6   |

At 6 points with 32 neurons instead of 16, still 0 of 6.

## Limits of these numbers

- Six seeds per setting, one curve, one set of practice points per count.
- The win mark sits close to what noise 0.12 allows: the fixed Crammer runs win at exactly 90% on most seeds.
- The fix is not smooth in every count: 35 points won only 3 of 6 seeds. In the game one of six is enough, and every count from 15 up won at least 3 of 6.
- These are single brains. In the game six train at once and the game wins if one does.
