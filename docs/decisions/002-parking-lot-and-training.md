# Decision 002: the parking lot and how Spinny trains

Status: decided on 2026-12-20. Applies to `reference/parking_lot.py`, `reference/es.py` and `reference/train_spinny.py`.

## What had to be decided

1. What Spinny senses.
2. How rewards add up.
3. When a car counts as parked.
4. The training settings.

All of it copies the throwaway prototype, so the TypeScript port can be checked against this Python.

## What Spinny senses

12 numbers, in this order:

1. Seven distances to the nearest wall, parked car or cone, one per ray. The rays point at -90, -45, -20, 0, 20, 45 and 90 degrees from the way the car faces. Each distance is divided by the ray reach (8), so it runs from 0 to 1.
2. How far the spot is ahead of the car, divided by 10.
3. How far the spot is to the side of the car, divided by 10.
4. The sine of the car's angle.
5. The cosine of the car's angle.
6. The car's speed, divided by 4.

## How rewards add up

Each tick, the car does four named things and each has an amount. The score is the sum, over the whole attempt, of the player's points for that name times the amount.

| Name       | Amount each tick                                                                      |
| ---------- | ------------------------------------------------------------------------------------- |
| `moving`   | absolute speed divided by 40                                                          |
| `closer`   | 0.1 times how much nearer the spot got during the tick                                |
| `inside`   | 0.1 times how much of the car is inside the lines, only while stopped and not crashed |
| `crashing` | 1 on the tick the car crashes, otherwise 0                                            |

An attempt is 150 ticks of 0.1 seconds and ends early on a crash. The broken starting state is moving 10, closer 0, inside 0, crashing -10. The fix is moving 0, closer 10, inside 10, crashing -10.

## When Spinny counts as parked

All three at once: stopped (speed under 0.3), not crashed, and more than 0.9 of the car's length inside the spot's lines.

## Training settings

- Brain shape 12, 16, 16, 2 (decision 001), 514 numbers, starting as bell-curve numbers times 0.3.
- Each practice round: 32 random nudges, each tried added and subtracted (64 tries), noise 0.1.
- Every try drives from the same 6 fresh start positions. Its score is the total over those 6.
- The 64 scores become ranks from -0.5 to 0.5. The brain moves toward the nudges with the best ranks.
- The move is an Adam step of size 0.1 (beta 0.9 and 0.999).
- Every 5 rounds the brain is tested on 60 fixed starts.
- Win at 95% parked after at least 20 rounds. Give up after 200 rounds.

## Measured results

One laptop, pure Python, tanh in every layer (decision 001), 10 runs at once. A practice round took about 2 seconds.

Broken rewards (moving 10, closer 0, inside 0, crashing -10):

| Seed | Rounds | Parked | Crashed | Loops | Minutes |
| ---- | ------ | ------ | ------- | ----- | ------- |
| 1    | 200    | 0%     | 22%     | 4.12  | 6.5     |
| 2    | 200    | 0%     | 27%     | 3.89  | 6.2     |
| 3    | 200    | 0%     | 15%     | 4.43  | 6.6     |
| 4    | 200    | 0%     | 0%      | 4.96  | 7.1     |
| 5    | 200    | 0%     | 20%     | 4.21  | 6.3     |

Correct fix (moving 0, closer 10, inside 10, crashing -10):

| Seed | Rounds | Parked | Crashed | Loops | Minutes |
| ---- | ------ | ------ | ------- | ----- | ------- |
| 1    | 140    | 100%   | 0%      | 1.60  | 5.1     |
| 2    | 80     | 100%   | 0%      | 0.92  | 2.7     |
| 3    | 105    | 100%   | 0%      | 1.64  | 3.8     |
| 4    | 110    | 100%   | 0%      | 1.25  | 3.8     |
| 5    | 105    | 100%   | 0%      | 1.37  | 3.6     |

With the broken rewards Spinny never parked and turned about 4 loops. With the fix he parked in 5 of 5 runs.

### With ReLU, before the switch

The same five fix runs with ReLU in the hidden layers parked in 2 of 5. That is what led to the bigger ReLU against tanh test in decision 001.

### Is this Python faithful to the prototype?

Yes. The same 12 brains were driven in this Python and in the prototype. Scores and final positions matched to 14 decimal places, crashes included. That check was run while both still used ReLU.

## Limits of these numbers

- Only 5 seeds per setting.
- Loops is a measure of spinning in circles. Even the runs that parked turned about 1 to 1.6 loops, because the car swings around on the way in.
- Random numbers differ from the prototype, which used the browser's generator, so single runs cannot be compared one to one.
- The 200 round limit is a choice.
- These are single brains training alone. In the game six train at once and the best one is kept.

## Update: one trainer for every world, and a Test

The trainer used to be wired to the parking lot. Every new world uses the same evolution strategy, so `train` now takes the world as its first argument. A world gives four things: its brain shape, a way to make a fresh practice start, a way to play one attempt and say whether it succeeded, and a fixed list of exam starts. The loop, its constants and the order of its random draws did not change, so `reference/golden/trainer.json` still matches without being rebuilt.

Two names changed to keep "test" for the new Test step: the 60 fixed starts checked every 5 rounds are now called check starts, and the 95% at which training stops is `STOP_AT_SUCCESS`. Reaching it ends practice. It no longer wins the level.

Winning now takes a Test: `exam` plays a fixed handful of starts the brain did not practise on, and the level is passed when enough of them succeed. For Spinny the exam is 5 new starts on the same lot, from a fixed seed, and 4 of 5 must park. Moving the cones and the bay for the Test is a later piece.

`train_spinny.py` no longer prints the crashed and loops columns, because the trainer now reports only the score and the share of successes. It prints the Test result after training instead.
