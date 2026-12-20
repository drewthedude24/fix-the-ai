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

One laptop, pure Python, 10 runs at once. A practice round took about 0.9 seconds at the start and about 1 second later.

Broken rewards (moving 10, closer 0, inside 0, crashing -10):

| Seed | Rounds | Parked | Crashed | Loops | Minutes |
| ---- | ------ | ------ | ------- | ----- | ------- |
| 1    | 200    | 0%     | 23%     | 4.07  | 3.4     |
| 2    | 200    | 0%     | 23%     | 4.06  | 3.5     |
| 3    | 200    | 0%     | 15%     | 4.43  | 3.6     |
| 4    | 200    | 0%     | 18%     | 4.26  | 3.6     |
| 5    | 200    | 0%     | 20%     | 4.21  | 3.4     |

Correct fix (moving 0, closer 10, inside 10, crashing -10):

| Seed | Rounds | Parked | Crashed | Loops | Minutes |
| ---- | ------ | ------ | ------- | ----- | ------- |
| 1    | 90     | 100%   | 0%      | 1.69  | 1.8     |
| 2    | 200    | 0%     | 0%      | 1.63  | 3.9     |
| 3    | 120    | 97%    | 3%      | 1.72  | 2.3     |
| 4    | 200    | 0%     | 0%      | 2.04  | 3.8     |
| 5    | 200    | 0%     | 2%      | 1.88  | 3.8     |

The fix parked in 2 of 5 runs, which is lower than hoped. Starting numbers times 0.5 instead of 0.3 also parked in 2 of 5 runs (seeds 3 and 4), so the starting size is not the cause and the code keeps 0.3.

### Is it a porting mistake?

No. The same 12 brains were driven in this Python and in the prototype (switched to ReLU). Scores and final positions matched to 14 decimal places, crashes included.

### ReLU against tanh, with more runs

The prototype is about 30 times faster than this Python, so the bigger test ran there: one brain training alone, correct rewards, 200 round limit, 21 runs each.

| Hidden layers | Parked   | Median rounds to park | Seconds per round |
| ------------- | -------- | --------------------- | ----------------- |
| tanh          | 17 of 21 | 75                    | 0.042             |
| ReLU          | 10 of 21 | 100                   | 0.029             |

ReLU rounds are about 1.45 times faster, so when it parks it takes about the same time as tanh. It parks about half as often.

In the game six brains train at once, which hides most of this. At these rates at least one of six parks about 98% of the time with ReLU and more than 99.9% with tanh.

This reopens the squashing function choice in decision 001. Nothing in the parking lot or the training loop depends on it.

## Limits of these numbers

- Only 5 seeds per setting, so 2 of 5 could easily be 1 of 5 or 4 of 5 on another day.
- Loops is a measure of spinning in circles. Even the runs that parked turned about 1.7 loops, because the car swings around on the way in.
- The training settings were tuned for the prototype with tanh, not for ReLU.
- Random numbers differ from the prototype, which used the browser's generator, so single runs cannot be compared one to one.
- The 200 round limit is a choice. Some runs that did not park may park given more rounds.
