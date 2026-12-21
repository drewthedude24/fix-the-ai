# Decision 004: the golf course and how Chip plays

Status: decided on 2026-12-20. Applies to `reference/golf.py` and `reference/train_golf.py`.

## What had to be decided

1. What a hole looks like and how a shot works.
2. What Chip senses and what he decides.
3. What the rewards count.
4. What counts as a success, and what the Test is.

## The hole

One hole seen from above, 40 wide and 22 high. A small map maker draws each hole: the tee on the left, the flag on the right (30 to 37 across), a fairway that bends through a random point, a bunker near the green and a pond somewhere on the way. Par is 3. Chip gets at most 25 strokes, so a Chip who never finishes shows it plainly.

A shot is as simple as it can be. Chip picks an aim and a power. The ball flies from 0.4 to 24 long, straight, then stops where it lands. Nothing rolls.

- Every shot wobbles: up to 8% longer or shorter, and up to 0.04 radians off line. The wobble comes from a seed stored in the hole, so the same brain on the same hole always plays the same round, here and in the browser.
- A shot from the bunker flies half as far.
- A ball landing in the pond costs the stroke and comes back to where it was.
- A ball stopping within 0.7 of the flag drops in.

Rough and trees are only drawn. They change nothing.

## What Chip senses and decides

5 numbers in: distance to the hole, in sand (0 or 1), where the pond starts and ends along the straight line to the hole (1.5 for both when no water is on the way), and strokes so far. Distances are divided by 24, strokes by 10.

2 numbers out: aim, from half a radian left of the hole to half a radian right, and power.

Brain shape 5, 8, 8, 2 (138 numbers), tanh in every layer (decision 001). It is small because the job is small: 3 or 4 good decisions per hole.

## What the rewards count

Each stroke, four named amounts. The score is the sum, over the attempt, of the player's points for each name times its amount.

| Name     | Amount each stroke                                         |
| -------- | ---------------------------------------------------------- |
| `closer` | 1 if the ball stops nearer the hole than it started, else 0 |
| `hole`   | 1 if the ball drops in                                     |
| `stroke` | 1, always                                                  |
| `water`  | 1 if the ball lands in the pond                            |

`closer` is a flat amount, not a share of the distance gained. That is the whole point of the level: a 0.4 tap earns exactly as much as a 24 drive.

## Success and the Test

Success is holed in par (3) or better. Par was strict enough: the fixed brains hole in 2 or 3 almost always, so allowing one over was not needed.

The Test is 5 holes from the map maker with seed 2026, which practice never uses. Passing takes 4 of 5 (`winAt` 0.8, as for Spinny).

## Measured results

Every run: seeds 1 to 6, the shared trainer (decision 002), 200 rounds or until 95% of the 60 check holes make par. Judged on the Test. Measured with `reference/train_golf.py`, up to 18 runs at once on a busy laptop, so the seconds are slow and rough.

### Broken: closer 10, hole 0, stroke 0, water -10

| Seed | Rounds | Test | Strokes on each exam hole | What he does                          |
| ---- | ------ | ---- | ------------------------- | ------------------------------------- |
| 1    | 200    | 0/5  | 25 25 25 25 25            | taps 0.4 every time, never holes      |
| 2    | 200    | 0/5  | 25 25 25 25 25            | taps 0.4 every time, never holes      |
| 3    | 200    | 0/5  | 24 24 24 24 24            | long shots back and forth, holes late |
| 4    | 200    | 0/5  | 25 25 25 25 25            | taps 0.4 every time, never holes      |
| 5    | 200    | 0/5  | 25 25 25 25 25            | taps, never holes                     |
| 6    | 200    | 0/5  | 25 25 25 25 25            | taps 0.4 every time, never holes      |

Every seed fails. Five of six learn to tap the ball the shortest distance 25 times: 25 closer shots, 250 points. Seed 3 found a second farm: long shots that land a bit nearer each time, holing only on stroke 24. The game shows the best of 6 brains, which is a tapper, because tapping scores highest.

### The fix: closer 0, hole 10, stroke -3, water -10

| Seed | Rounds | Test | Strokes on each exam hole |
| ---- | ------ | ---- | ------------------------- |
| 1    | 90     | 4/5  | 3 3 3 3 4                 |
| 2    | 170    | 5/5  | 3 3 3 3 3                 |
| 3    | 65     | 3/5  | 4 4 3 2 2                 |
| 4    | 95     | 5/5  | 2 3 3 3 2                 |
| 5    | 60     | 5/5  | 2 3 2 2 2                 |
| 6    | 70     | 5/5  | 3 3 3 3 3                 |

5 of 6 pass. Chip drives about 24, chips, then putts. Seed 3 reached 95% on its practice check holes but took 4 on two exam holes.

### What works and what does not (seeds 1 to 3 unless said)

| Closer | Hole | Stroke | Test passed  | What he does                                  |
| ------ | ---- | ------ | ------------ | --------------------------------------------- |
| 0      | 10   | -1     | 3 of 3 seeds | par                                           |
| 2      | 10   | -3     | 3 of 3 seeds | par                                           |
| 0      | 0    | -3     | 3 of 3 seeds | par                                           |
| 0      | 0    | -10    | 6 of 6 seeds | par                                           |
| 5      | 10   | -3     | 0 of 3 seeds | taps, 21 to 25 strokes                        |
| 10     | 0    | -10    | 0 of 3 seeds | taps, 25 strokes (a tap now earns 0, not less) |
| 10     | 10   | -10    | 0 of 3 seeds | holes, but in 12 to 17 strokes                |
| 10     | 10   | 0      | 0 of 6 seeds | taps or hops about, never holes in 25          |
| 0      | 10   | 0      | 0 of 6 seeds | holes, but in 6 to 17 strokes                  |

The rule the numbers show: the fix works when a closer shot earns less than a stroke costs (closer below the size of the stroke penalty). Then every extra stroke loses points, and the only way to stop losing is to hole out fast. The hole bonus is not needed: a stroke penalty alone works, because the attempt only ends early when the ball drops in.

The two tempting wrong fixes both fail:

- Adding a hole bonus and leaving closer at 10 (closer 10, hole 10). Chip still taps. 24 taps at 10 points beat one hole at 10.
- A hole bonus with strokes free (closer 0, hole 10, stroke 0). Chip finishes every hole, but slowly: 6 to 17 strokes, never par. Nothing tells him that more strokes are worse.

The broken and wrong-fix brains never splash much (at most 2 splashes on the 5 exam holes) and the fixed ones never did. The pond mostly matters to a tapper who walks into it.

## Limits of these numbers

- 6 seeds for the main settings, 3 for the others.
- Only where the ball lands matters. No roll, no slopes, no wind.
- The pond and bunker rarely change what a good brain does. They make the hole look like golf more than they make it hard.
- These are single brains training alone. In the game six train at once and the best one is kept.
