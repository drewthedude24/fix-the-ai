# Decision 005: Cheddar's kitchen and how he overfits

Status: decided on 2026-12-20. Applies to `reference/kitchen.py`, `reference/train_cheddar.py`, `src/sim/kitchen.ts` and `levels/cheddar.json`.

## What had to be decided

1. The kitchen and what Cheddar senses.
2. How points add up, and what counts as finding the cheese.
3. How practice and the Test differ.
4. How to make memorising the route really be what a brain trained on one spot learns, without hiding the cheese from him.

## The kitchen

The floor is 30 by 16, seen from above. Cheddar starts just out of his hole in the left wall, at (1.2, 8), facing into the room give or take 0.3 radians. A round table (radius 3.2), two chairs (radius 1.3) and a counter along the top right block him. A rug is drawn but does not block.

There are 8 marked cheese spots. Spot 1 is the far corner, (28.3, 13.6). Practice puts the cheese at one of the first `spots` of them, picked at random each attempt. The Test puts it at each of the 8 once, in order.

Each tick he turns by up to 0.25 radians and runs at up to 0.35. If the move would overlap a wall or furniture he stays where he is and it counts as a bump. He finds the cheese when he is within 1 of it. An attempt ends when he finds it or after 150 ticks.

## What Cheddar senses

7 numbers, in this order:

1. Three whiskers at -0.7, 0 and 0.7 radians from the way he faces: distance to the nearest wall or furniture, divided by the reach (5).
2. Smell, cheese ahead and cheese to the side: the direction to the cheese relative to where he faces, times `exp(-distance / 3)`. Strong up close, faint across the room.
3. Where he is: x and y, each scaled to -1 to 1.

The smell is what lets him find cheese anywhere. His position is what lets him cheat by memorising a route. The lesson needs both.

## How points add up

One slider, `found`. An attempt earns `found` times:

- 1, plus up to 1 more for finding it quickly (1 minus the share of ticks used), if he found it.
- Otherwise 0.5 times (1 minus his closest distance to the cheese divided by 20), never below 0. This gives practice something to climb before he ever reaches the cheese.

There is no penalty. Bumping costs time, and time already costs points.

## Making memorising real

The first version gave a plain direction to the cheese with no fading (the brief's example sense). Trained with `spots` 1, seeds 1, 2 and 3 each found 6 of 8 on the Test (Python, the other seeds not run): following the smell was so easy that even a brain that only ever saw one spot learned it, and the level taught nothing. I then made the smell fade with distance and measured every seed, 200 rounds, in a TypeScript copy of the same code (with the first spot order, see below). A seed passes when it finds at least 6 of 8.

| Smell fades to a third at | `spots` 1: Test found per seed | Seeds passing | `spots` 4: Test found per seed | Seeds passing |
| ------------------------- | ------------------------------ | ------------- | ------------------------------ | ------------- |
| 6                         | 8, 8, 3, 4, 4, 6               | 3             | not run                        |               |
| 4                         | 4, 4, 4, 3, 3, 7               | 1             | 8, 7, 8, 8, 8, 8               | 6             |
| 3                         | 3, 5, 4, 3, 3, 3               | 0             | 8, 6, 8, 8, 8, 6               | 6             |
| 2.5                       | 4, 3, 4, 5, 3, 5               | 0             | 6, 6, 8, 7, 8, 8               | 6             |
| 2                         | 3, 4, 4, 5, 3, 2               | 0             | 6, 6, 4, 7, 7, 7               | 5             |

3 was chosen: the longest smell range at which `spots` 1 fails on every seed while `spots` 4 still passes on every seed. With a fade of 3 the cheese across the room is too faint to steer by, so with one spot the cheapest way to score is to learn the way to the corner from where he is. He can still smell cheese within a few steps, and with 4 or more spots no single route scores well, so practice has to teach him to follow his nose. Nothing hides the cheese: the smell is always on, it just fades.

I also reordered the spots once. With spot 2 at the top left, `spots` 2 passed on 3 seeds of 6. With spot 2 next to the far corner, at (23.5, 8.5), two practice spots on the same side teach almost nothing new, and `spots` 2 passes on 2 seeds of 6 (`spots` 3 went from 4 seeds passing to 2).

## What was measured, in Python

Each row: seeds 1 to 6, up to 200 rounds, `python3 reference/train_cheddar.py --spots S --found F --seed N`, judged on the Test (8 spots, pass at 6 of 8, `winAt` 0.75). The TypeScript port gives the same numbers, checked by the golden file.

| Settings                         | Test found per seed (of 8) | Seeds passing |
| -------------------------------- | -------------------------- | ------------- |
| `spots` 1, `found` 10 (broken)   | 3, 5, 4, 3, 3, 3           | 0 of 6        |
| `spots` 1, `found` 5 (wrong fix) | 3, 5, 4, 3, 3, 3           | 0 of 6        |
| `spots` 2, `found` 10            | 4, 3, 3, 6, 2, 6           | 2 of 6        |
| `spots` 3, `found` 10            | 6, 5, 3, 5, 6, 5           | 2 of 6        |
| `spots` 4, `found` 10 (the fix)  | 7, 6, 7, 6, 7, 7           | 6 of 6        |
| `spots` 5, `found` 10            | 6, 7, 6, 8, 7, 8           | 6 of 6        |
| `spots` 6, `found` 10            | 8, 7, 8, 8, 8, 7           | 6 of 6        |
| `spots` 7, `found` 10            | 8, 8, 6, 8, 7, 8           | 6 of 6        |
| `spots` 8, `found` 10            | 8, 8, 8, 8, 8, 8           | 6 of 6        |

The game shows one brain, the best of the 6 by practice. Picking it the same way in TypeScript, the brain shown finds 3, 3, 5, 7, 8, 8, 6 and 8 cheeses for `spots` 1 to 8, so for the player `spots` 1 to 3 fail and 4 to 8 pass.

Where the broken brain goes: over the 6 seeds it missed 27 Test cheeses. In 22 of those 27 it ended nearer the far corner than the cheese it was meant to find, most often pressed against the right-hand wall near the corner or by the sink. The cheeses it did find (besides the corner) lie on or next to its memorised route, for example (22, 14) on the way into the corner.

The wrong fixes:

- Training again with `spots` 1 gives exactly the same brains, because the game always trains seeds 1 to 6.
- Changing the points alone changes nothing that matters. The evolution strategy ranks its tries, so scaling every score by the same amount barely changes the ranking: `found` 5 gave exactly the same brains as `found` 10, and `found` 1 (TypeScript) found 3, 5, 4, 3, 4 and 2, still 0 passes. Rounding near ties explains the small difference. `found` 0 gives every try the same score, the brain only drifts, and the brain the game shows finds 0 of 8 (TypeScript).

Speed: in TypeScript, on this busy Mac running 11 trainings at once, 6 seeds trained one after another took 38 seconds for the broken settings (all stop early, around round 20 to 30) and 92 seconds for `spots` 4. In the browser the 6 seeds train in parallel: when I played it, the broken settings finished practising within about 8 seconds and `spots` 4 within about 5 seconds.

## What was not chosen

- A plain, non-fading direction to the cheese: the brain followed it even with one spot, so there was nothing to fix.
- Smell only as a single strength with no direction: a brain with no memory cannot climb a single number well, so `spots` 8 would also fail.
- A `bump` penalty: not needed. Without it the level has one points slider, which keeps the lesson about practice, not points.
- A near-corner practice spot, which would make the route shorter and the Test score lower: the brief asks for the far corner, and the long route is what the player sees him memorise.

## Limits

- With `spots` 1 the broken brain still finds 3 to 5 of 8, not 1 of 8, because some spots lie on or near its route. It fails the Test on every seed, but the note on screen rarely reads 1 of 8.
- `spots` 2 and 3 pass on 2 seeds of 6. The brain the game shows fails, but a different set of seeds could change that.
- With `spots` 8 every Test spot was also a practice spot. The Test still uses new start angles, but it is a weaker check than `spots` 4, where half the Test spots are new.
