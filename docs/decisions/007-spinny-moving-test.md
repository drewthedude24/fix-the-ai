# Decision 007: Spinny's Test moves the lot

Status: decided on 2026-12-20. Applies to `reference/parking_lot.py` and its TypeScript port. Replaces the last paragraph of decision 002, where the Test was 5 new starts on the same lot.

## What had to be decided

The owner asked for Spinny's Test to move the cones, the parking spot and the blue car each time, to see whether he learned to park or only learned one lot. That raised two questions:

1. How a lot is moved, so that it still makes sense and can still be won.
2. Whether Spinny practises in one lot or in moved lots.

## What changed

- A start is now a car plus the lot it drives in. The lot holds the spot's centre, the blue car's box and the two cones. Everything that used the fixed constants reads them from the car's lot instead.
- The old lot is kept as `STANDARD_LOT`.
- `new_lot(random)` moves the spot, the blue car and the cones up or down together, by the same random amount, at most 2.5 either way. Moving them together keeps the way into the spot clear, nothing overlapping and everything inside the lot. Spinny still starts on the left, where nothing can be.
- Practice and the Test both use `new_start`: a new lot, then a car in it. The Test's 5 starts come from the fixed seed 2026, which practice never uses.
- The 12 senses and the brain shape did not change. The senses already measure the spot from Spinny's point of view, and the rays already see wherever the cones and the blue car are.

## How it was measured

Each run trains one brain with the shared trainer for up to 200 rounds, with seeds 1 to 6, as the game's six workers do. Two settings:

- Broken: moving 10, closer 0, inside 0, crashing -10.
- Fix: moving 0, closer 10, inside 10, crashing -10.

Each brain was judged two ways:

- **Final brain:** the brain each seed ended with. It passes when it parks in at least 4 of the 5 Test lots, the level's `winAt` of 0.8.
- **Game's pick:** the brain the game Tests. If one brain stops early at 95% practice success at round R, the pick is the best of the six reports at round R; otherwise the best of the six brains at round 200. Best means the highest practice success, ties by score. This assumes the six workers run at the same speed.

"50 new lots" is the share of 50 more moved lots (seed 999) that the brain parks in. It is a bigger sample than the 5-lot Test.

Pure Python on a busy laptop, 12 runs at once, so minutes are only a rough guide.

## Results with the chosen lots (moved up or down)

### (a) Practice in the standard lot only, Test in moved lots

Fix:

| Seed | Rounds | Practice parked | Test   | 50 new lots | Minutes |
| ---- | ------ | --------------- | ------ | ----------- | ------- |
| 1    | 140    | 100%            | 5 of 5 | 90%         | 4.8     |
| 2    | 80     | 100%            | 5 of 5 | 72%         | 2.3     |
| 3    | 105    | 100%            | 5 of 5 | 74%         | 3.6     |
| 4    | 110    | 100%            | 4 of 5 | 74%         | 3.7     |
| 5    | 105    | 100%            | 5 of 5 | 70%         | 3.4     |
| 6    | 200    | 0%              | 0 of 5 | 0%          | 7.0     |

Final brains passing: 5 of 6. Game's pick: seed 2 at round 80, Test 5 of 5, 72% of 50 new lots.

Broken: all 6 seeds ran 200 rounds, parked 0% in practice, 0 of 5 in the Test and 0% of 50 new lots. Game's pick: Test 0 of 5.

### (b) Practice in a new moved lot every start, Test in moved lots (chosen)

Fix:

| Seed | Rounds | Practice parked | Test   | 50 new lots | Minutes |
| ---- | ------ | --------------- | ------ | ----------- | ------- |
| 1    | 140    | 98%             | 5 of 5 | 92%         | 4.8     |
| 2    | 165    | 95%             | 5 of 5 | 94%         | 5.4     |
| 3    | 145    | 95%             | 5 of 5 | 98%         | 4.8     |
| 4    | 80     | 95%             | 5 of 5 | 98%         | 2.6     |
| 5    | 200    | 87%             | 5 of 5 | 84%         | 5.9     |
| 6    | 200    | 0%              | 0 of 5 | 0%          | 5.1     |

Final brains passing: 5 of 6. Game's pick: seed 4 at round 80, Test 5 of 5, 98% of 50 new lots.

Broken: all 6 seeds ran 200 rounds, parked 0% in practice, 0 of 5 in the Test and 0% of 50 new lots. Game's pick: Test 0 of 5.

Seed 6 never learns to park with the fix, in either design. It did not learn in the standard lot before this change either (decision 002 measured seeds 1 to 5 only).

## Why (b)

Both designs pass the Test with the fix and fail it with the broken settings. (b) was chosen because its brains cope with far more new lots: 84% to 98% of 50 new lots, against 70% to 90% for brains that practised in one lot. It stops at the same round (80) under the game's rule, so training is no slower. And the Test then checks what practice taught: parking in a lot that moves, not one lot by heart.

In the browser, with the fix, training took about 7 seconds and stopped at round 80, and the Test passed 5 of 5, in each of three tries.

## What was not chosen: moving everything anywhere

The first lot maker moved each thing on its own: the spot anywhere from x 18 to 26 and y 5.5 to 10.5, the blue car above or below it, and each cone anywhere between the start and the spot, away from the way in. Same measurements, same seeds, judged by the game's rule:

| Design                                | Practice parked, final brains | Test, final brains | 50 new lots, final brains | Game's pick, Test |
| ------------------------------------- | ----------------------------- | ------------------ | ------------------------- | ----------------- |
| (a) fix, practice in the standard lot | 100% (seeds 1 to 5), 0% (6)   | 0 of 5 for all 6   | 0% to 14%                 | 0 of 5            |
| (b) fix, practice in moved lots       | 5% to 43%                     | 0 or 1 of 5        | 6% to 32%                 | 0 of 5            |
| (a) and (b) broken                    | 0%                            | 0 of 5             | 0%                        | 0 of 5            |

**Spinny memorised his lot.** After practising in the standard lot, five brains parked 100% of the time there, and every one of them parked in 0 of the 5 moved lots. On 50 more moved lots they parked 2% to 14% of the time, mostly by crashing. They had learned one route, not how to park.

Practising in lots moved that much did not fix it within 200 rounds: no brain got past 47% in practice at any report. So that design could not be won.

To find out which change made it hard, each change was tried alone, with the TypeScript port (the code the game runs) and the same seeds. These are exploration numbers, made with a slightly different random sequence than the final code:

| Practised and Tested with only this moved                 | Brains reaching 95% in practice | Final brains passing |
| --------------------------------------------------------- | ------------------------------- | -------------------- |
| Cones anywhere                                            | 0 of 6                          | 3 of 6               |
| Blue car above or below the spot                          | 0 of 6                          | 0 of 6               |
| Spot moved up or down                                     | 3 of 6                          | 4 of 6               |
| Spot, blue car and cones up or down together (chosen)     | 6 of 6                          | 6 of 6               |
| The same, plus left or right by up to 1                   | 4 of 6                          | 4 of 6               |
| The same, plus left or right by up to 3                   | 2 of 6                          | 2 of 6               |
| Moved up or down together, each cone also jiggled up to 1 | 2 of 6                          | 3 of 6               |

A longer attempt (250 ticks instead of 150) with everything moved anywhere was also tried: still no brain got past 45% in practice.

Brains that practised only in the standard lot passed a Test in lots moved up or down and also left or right (up to 3) in 0 of 6 cases, and a Test in lots moved only up or down in 5 of 6 cases.

## Limits

- Only 6 seeds per setting, the same 6 the game uses. Seed 6 fails with the fix in every design.
- The moved lots move only up and down. A Spinny that passes this Test may still fail in a lot moved left or right, as the table above shows. Bigger moves would need a bigger brain, more rounds or a different trainer, which this change does not touch.
- The Test is 5 lots. On 50 lots the best fixed brains still miss 2% to 16%.
- The game's pick assumes the six workers run at the same speed. In the browser a fast worker can stop the others a little earlier or later.
- Python and TypeScript agree to 9 decimals for the first rounds (the golden files), but long runs drift apart in the last digits, so a single seed can end differently. Seed 4 stopped at round 80 in both.
