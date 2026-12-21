# Decision 004: Airball's gym, and why its broken setting does not stay broken

Status: stopped on 2026-12-20, before the level was finished. Applies to `reference/hoops.py` and `reference/train_hoops.py`.

## What was asked

Airball shoots baskets. With points only for a basket (`score` 10, `close` 0) a random brain should almost never score, so every nudge the trainer tries earns the same zero and he stays stuck: every seed must fail the Test. With points for coming down close to the rim (`close` 5 to 10) at least 5 of 6 seeds must pass.

## What was built

- The gym from the side, in metres. The ring is at 3.05 m, radius 0.23 m, the ball radius 0.12 m, both real sizes.
- One sense: the distance to the hoop, scaled to run from -1 to 1. Two outputs: launch angle (0.2 to 1.2 radians) and speed (2 to 20 metres per second). Brain shape 1, 8, 2.
- A shot is simple projectile motion in steps of 0.01 s. The two rim edges are points the ball bounces off, the backboard is a flat wall. Each bounce keeps 60% of the speed. A basket is the ball's centre coming down past the ring's height between the two edges.
- One attempt is 3 shots from one spot, 1.5 to 7.5 m out. Each shot's speed is off by up to 2%, so no two shots are the same. An attempt succeeds if at least 1 of its 3 shots goes in.
- Rewards per shot: `score` 1 for a basket. `close` is 1 minus the distance from the ring's centre where the ball first comes down past the ring's height, divided by 6 m, and 0 beyond 6 m. A shot that never gets that high counts as 6 m short. `airball` is 1 for a shot that touches neither rim nor board and misses.
- The Test: 5 spots from seed 2026: 4.23, 2.41, 3.26, 3.83 and 3.94 m.

## Measured, seeds 1 to 6, 200 rounds, final weights of each seed

| Settings                   | Test passed (of 5), seeds 1 to 6 | Seeds passing | Rounds to learn                          |
| -------------------------- | -------------------------------- | ------------- | ---------------------------------------- |
| score 10, close 0 (broken) | 0, 0, 0, 1, 3, 0                 | 0 of 6        | never                                    |
| score 10, close 5          | 5, 5, 5, 5, 5, 5                 | 6 of 6        | 40, 65, 200, 40, 20, 40                  |
| score 10, close 7          | 4, 5, 5, 4, 4, 5                 | 6 of 6        | 95, 110, 20, 85, 20, 110                 |
| score 10, close 10         | 5, 5, 5, 5, 5, 4                 | 6 of 6        | 60, 45, 165, 140, 50, 150                |
| score 0, close 10          | 5, 5, 5, 4, 5, 5                 | 6 of 6        | 30, 75, 150, 45, 45, 135                 |
| score 10, airball -10      | 0, 0, 0, 0, 0, 0                 | 0 of 6        | never: hits the rim, 15 of 15 Test shots |

Measured with `train_hoops.py`, 24 runs at once on a busy laptop, about 0.1 to 0.7 minutes each.

So on the letter of the pass marks every seed of the broken setting fails and every fix passes. The level is still not right, for two reasons.

### 1. A random brain scores about 3 shots in 100, not almost never

Over 400 random brains on 6 spots each, 3.0% of shots went in. One practice round plays about 1,150 shots, so a round almost never ties at zero. The broken brain does find baskets and moves toward them. What stops it is that a basket from one spot says nothing about which way to change the aim for the others. Its share of check spots with a basket wanders between 0% and 93% and does not settle.

### 2. The game Tests the best brain, and a lucky broken brain passes

The game trains 6 brains and keeps the best report of all of them. With broken settings the best report is seed 5 at round 15, with 93% of check spots scored, and that brain passes the Test 4 of 5. Of the 246 broken reports, 30 would pass. A player who presses Test without changing anything would win.

Spreading the Test spots across the whole range (2.05, 2.88, 4.25, 5.57, 6.79 m) made it rarer, 6 of 246 reports, but the best report still passes 5 of 5.

## What was tried, and why it does not fix this

About 40 combinations of ring size (0.18 to 0.35 m), speed range, angle range, brain shape (1-4-2 up to 1-8-8-2), wobble, success rule (1 or 2 of 3), a second sense (the last miss, or a hoop that moves up and down) and the reach of `close`. Two limits pull against each other:

- The trainer moves the brain in steps that shake its aim by roughly 0.3 to 0.5 m/s from one check to the next. To land through the ring reliably, the ring must be wide compared with the whole range of shots the brain can throw: about 3% of it or more.
- A random brain throws somewhere in that same range, so it then scores about 3% of its shots too. With 1,150 shots a round that is plenty of points to learn from.

Every combination that let the fix pass on 5 of 6 seeds also let the broken setting score, and either pass on some seeds or pass on its best report. A version of the trainer that leaves the brain alone when every try scores the same did not help, because with 3% of shots going in the tries almost never tie.

## Limits

- Six seeds per setting, and outcomes near the edge flip from seed to seed.
- The view, level file, Learn page and card art were not finished, because the broken setting does not teach the lesson it is meant to.
