# Decision 006: Brick, punished into playing it safe

Status: decided on 2026-12-20. Applies to `reference/hoops.py`, `reference/pick_hoops.py`, `levels/brick.json` and `learn/playing-it-safe.json`.

## What was decided

The gym stays exactly as the first plan built it (below). Only the story changed. The robot is now **Brick**, and the broken setting is a big penalty for an airball, a shot that touches neither rim nor backboard:

- Broken: `score` 10, `close` 0, `airball` -10. A brick off the rim or board costs nothing, so he learns to throw hard at the backboard, every time.
- The fix: pay for coming down close to the rim, and make an airball cost little or nothing: `score` 10, `close` 5 to 10, `airball` 0 or -1.
- Success for one attempt is unchanged: at least 1 of its 3 shots goes in. `winAt` stays 0.8, so 4 of the 5 Test spots. These were kept because the first plan's measurements already showed them working for the fix, and the broken setting already fails under them.

Not chosen: changing the ring, the shot ranges, the wobble, the bounce or the success rule. Each was tried (see "What was tried" below) and none made the broken setting look better on screen without making the fix worse.

## The game Tests its best report, not each final brain

The game trains seeds 1 to 6 together. When one brain's practice success reaches 95% after round 20, it stops the others. Afterwards it shows and Tests the report with the highest practice success seen in any brain at any round, ties going to the higher score (`src/workers/useTraining.ts`, `history.ts`, `LevelScreen.tsx`). `reference/pick_hoops.py` trains the six seeds and picks the same way. Its one approximation: when a brain stops early, it assumes the others had reached the same round.

Measured with `pick_hoops.py`, 200 rounds, Test of 5 spots. "Final brains" is each seed's own last brain on the Test, out of 5.

| Settings (score, close, airball) | Final brains on the Test, seeds 1 to 6 | Final brains passing | Brain the game picks          | Its Test     | Its 15 Test shots: made, bricked, airballed |
| -------------------------------- | -------------------------------------- | -------------------- | ----------------------------- | ------------ | ------------------------------------------- |
| 10, 0, -10 (broken)              | 0, 0, 0, 0, 0, 0                       | 0 of 6               | seed 5, round 0, practice 12% | 0 of 5, fail | 0, 0, 15                                    |
| 10, 0, -7                        | 0, 0, 0, 0, 0, 0                       | 0 of 6               | seed 3, round 5, 13%          | 0 of 5, fail |                                             |
| 10, 0, -5                        | 0, 0, 1, 0, 0, 0                       | 0 of 6               | seed 3, round 20, 28%         | 3 of 5, fail |                                             |
| 10, 0, -3                        | 0, 0, 0, 0, 0, 0                       | 0 of 6               | seed 3, round 20, 15%         | 0 of 5, fail |                                             |
| 10, 0, -2                        |                                        | 0 of 6               | seed 3, round 25, 58%         | 5 of 5, pass |                                             |
| 10, 0, -1                        | 0, 0, 0, 0, 3, 0                       | 0 of 6               | seed 5, round 160, 85%        | 4 of 5, pass |                                             |
| 10, 0, 0 (score only)            | 0, 0, 0, 1, 3, 0                       | 0 of 6               | seed 5, round 15, 93%         | 4 of 5, pass | 10, 5, 0                                    |
| 10, 1, -10                       | 0, 0, 1, 0, 1, 0                       | 0 of 6               | seed 3, round 90, 90%         | 5 of 5, pass |                                             |
| 10, 3, -10                       | 0, 0, 5, 3, 5, 0                       | 2 of 6               | seed 3, round 20, 95%         | 5 of 5, pass |                                             |
| 10, 5, -10                       | 0, 0, 0, 4, 1, 0                       | 1 of 6               | seed 4, round 200, 97%        | 4 of 5, pass | 8, 7, 0                                     |
| 10, 10, -10                      | 5, 1, 2, 5, 3, 0                       | 2 of 6               | seed 5, round 15, 100%        | 5 of 5, pass | 11, 4, 0                                    |
| 10, 3, -5                        |                                        | 4 of 6               | seed 4, round 15, 98%         | 5 of 5, pass |                                             |
| 10, 5, -2                        |                                        | 3 of 6               | seed 4, round 10, 100%        | 5 of 5, pass |                                             |
| 10, 7, -2                        | 5, 1, 5, 0, 5, 5                       | 4 of 6               | seed 5, round 20, 98%         | 5 of 5, pass |                                             |
| 10, 10, -2                       |                                        | 4 of 6               | seed 5, round 20, 95%         | 5 of 5, pass |                                             |
| 10, 5, -1 (fix)                  | 5, 2, 5, 5, 4, 5                       | 5 of 6               | seed 3, round 35, 98%         | 5 of 5, pass |                                             |
| 10, 7, -1 (fix)                  | 5, 5, 5, 1, 5, 4                       | 5 of 6               | seed 5, round 20, 97%         | 5 of 5, pass | 12, 3, 0                                    |
| 10, 10, -1 (fix)                 |                                        | 6 of 6               | seed 5, round 20, 100%        | 5 of 5, pass |                                             |
| 10, 5, 0 (fix)                   | 5, 5, 5, 5, 5, 5                       | 6 of 6               | seed 3, round 10, 100%        | 5 of 5, pass | 10, 5, 0                                    |
| 10, 7, 0 (fix)                   | 4, 5, 5, 4, 4, 5                       | 6 of 6               | seed 5, round 20, 98%         | 4 of 5, pass |                                             |
| 10, 10, 0 (fix)                  |                                        | 6 of 6               | seed 2, round 45, 98%         | 5 of 5, pass |                                             |
| 0, 10, -10                       | 5, 0, 5, 5, 5, 5                       | 5 of 6               | seed 4, round 25, 95%         | 5 of 5, pass |                                             |

Blank cells were not printed by the run that measured that row. Every row is one run of six seeds on a busy laptop, about 1 to 2.5 minutes for six seeds at once.

What this shows, plainly:

- **Broken fails, both ways.** Every final brain bricks all 15 Test shots, and none of the 246 reports the game could pick passes the Test.
- **The fix passes, both ways**, for `close` 5 to 10 with `airball` 0 or -1: 5 or 6 final brains of 6, and the game's pick passes. At `airball` -2 only 3 or 4 final brains of 6 pass. So the range that works is `airball` 0 to -1.
- **Halving the penalty fails.** With `close` 0, a penalty of -3 or more (-3, -5, -7, -10) fails both ways. This is the tempting wrong fix the level relies on.
- **Score only is unreliable, as the first plan found.** No final brain passes, and most final brains airball nearly every Test shot. But one lucky report (seed 5, round 15) passes, so the game passes it. Penalties of -1 and -2 with `close` 0 behave the same way. The level's text never claims this fails or works.
- **Keeping -10 and raising close mostly still fails, but the game passes it.** Only 0 to 2 final brains of 6 pass, and at `close` 5 four of them still brick all 15 shots. Yet some brain is good for a while, so the game's pick passes. In this game, paying for close shots is the bigger half of the fix. The Learn page says so in "What we simplified".

## A problem only a shared change can fix

After the broken training, the brain the game shows and Tests is seed 5 at **round 0**: the untrained brain. Its random aim happens to sink a shot from 12% of the check spots, while every trained brain bricks and sinks from 0 to 3%. So the player watches Brick brick during training, but once it ends he airballs (the Test: 0 made, 0 bricked, 15 airballed) and his line is the "guessing" one. The Test still fails, so the level cannot be passed untouched, but what the player sees at rest is not the lesson.

Eight changes to the world were measured with the broken setting: ring radius 0.2 m, spots 2 to 8 m, wobble 4%, hand height 1.3 m, bounce 0.5, top speed 30 m/s, 2 of 3 shots to pass, and a wider angle range with top speed 30 m/s. In seven the picked report still came from round 0 to 10. In the eighth the pick came from round 25 and passed the Test 4 of 5, which is worse.

Measured with a copy of the pick that skips reports before round 20 (`MIN_ROUNDS`, the round before which training may not stop): broken picks seed 3, round 30, which bricks all 15 Test shots and fails. The fix (10, 7, -1) still picks seed 5, round 20 and passes 5 of 5. Score only picks seed 5, round 65 and passes 5 of 5. -10 with close 10 picks seed 4, round 75 and passes 5 of 5.

The shared change would be one line in `LevelScreen.tsx`, choosing `shown` only from reports with `round >= MIN_ROUNDS` when any exist. It was not made, because the brief forbids editing shared files.

## Limits

- Six seeds per setting, the same six the game uses, so the game repeats these numbers exactly, except where a brain stops early and the timing of the others differs.
- One sense, the distance. The gym is flat and seen from the side.

## The first plan: Airball, rewards that are too rare

Kept as the record of what was built and measured first. The gym and its numbers are unchanged since.

Status: stopped on 2026-12-20, before the level was finished. Applies to `reference/hoops.py` and `reference/train_hoops.py`.

### What was asked

Airball shoots baskets. With points only for a basket (`score` 10, `close` 0) a random brain should almost never score, so every nudge the trainer tries earns the same zero and he stays stuck: every seed must fail the Test. With points for coming down close to the rim (`close` 5 to 10) at least 5 of 6 seeds must pass.

### What was built

- The gym from the side, in metres. The ring is at 3.05 m, radius 0.23 m, the ball radius 0.12 m, both real sizes.
- One sense: the distance to the hoop, scaled to run from -1 to 1. Two outputs: launch angle (0.2 to 1.2 radians) and speed (2 to 20 metres per second). Brain shape 1, 8, 2.
- A shot is simple projectile motion in steps of 0.01 s. The two rim edges are points the ball bounces off, the backboard is a flat wall. Each bounce keeps 60% of the speed. A basket is the ball's centre coming down past the ring's height between the two edges.
- One attempt is 3 shots from one spot, 1.5 to 7.5 m out. Each shot's speed is off by up to 2%, so no two shots are the same. An attempt succeeds if at least 1 of its 3 shots goes in.
- Rewards per shot: `score` 1 for a basket. `close` is 1 minus the distance from the ring's centre where the ball first comes down past the ring's height, divided by 6 m, and 0 beyond 6 m. A shot that never gets that high counts as 6 m short. `airball` is 1 for a shot that touches neither rim nor board and misses.
- The Test: 5 spots from seed 2026: 4.23, 2.41, 3.26, 3.83 and 3.94 m.

### Measured, seeds 1 to 6, 200 rounds, final weights of each seed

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

#### 1. A random brain scores about 3 shots in 100, not almost never

Over 400 random brains on 6 spots each, 3.0% of shots went in. One practice round plays about 1,150 shots, so a round almost never ties at zero. The broken brain does find baskets and moves toward them. What stops it is that a basket from one spot says nothing about which way to change the aim for the others. Its share of check spots with a basket wanders between 0% and 93% and does not settle.

#### 2. The game Tests the best brain, and a lucky broken brain passes

The game trains 6 brains and keeps the best report of all of them. With broken settings the best report is seed 5 at round 15, with 93% of check spots scored, and that brain passes the Test 4 of 5. Of the 246 broken reports, 30 would pass. A player who presses Test without changing anything would win.

Spreading the Test spots across the whole range (2.05, 2.88, 4.25, 5.57, 6.79 m) made it rarer, 6 of 246 reports, but the best report still passes 5 of 5.

### What was tried, and why it does not fix this

About 40 combinations of ring size (0.18 to 0.35 m), speed range, angle range, brain shape (1-4-2 up to 1-8-8-2), wobble, success rule (1 or 2 of 3), a second sense (the last miss, or a hoop that moves up and down) and the reach of `close`. Two limits pull against each other:

- The trainer moves the brain in steps that shake its aim by roughly 0.3 to 0.5 m/s from one check to the next. To land through the ring reliably, the ring must be wide compared with the whole range of shots the brain can throw: about 3% of it or more.
- A random brain throws somewhere in that same range, so it then scores about 3% of its shots too. With 1,150 shots a round that is plenty of points to learn from.

Every combination that let the fix pass on 5 of 6 seeds also let the broken setting score, and either pass on some seeds or pass on its best report. A version of the trainer that leaves the brain alone when every try scores the same did not help, because with 3% of shots going in the tries almost never tie.

### Limits of the first plan

- Six seeds per setting, and outcomes near the edge flip from seed to seed.
- The view, level file, Learn page and card art were not finished, because the broken setting does not teach the lesson it is meant to.
