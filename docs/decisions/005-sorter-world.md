# Decision 005: the picture sorter and Professor Woof

Status: decided on 2026-12-20. Applies to `reference/sorter.py`, `src/sim/sorter.ts` and `src/levels/sorterTrainer.ts`.

## What had to be decided

1. What the pictures look like.
2. What Woof practises on and what he is tested on.
3. What counts as success, so that "dog for everything" cannot win.
4. The training settings, so that the broken level fails, the fix wins and the tempting wrong fix fails.

## The pictures

- A picture is 5 by 5 pixels, read row by row into 25 numbers from 0 (blank) to 1 (ink).
- A cat has two pointy ears up in the top corners. A dog has a round head on top and floppy ears hanging down at the bottom corners, with its nose between them. The middle three rows (face, eyes) are the same for both.
- Each picture is drawn with a random darkness from 0.6 to 1, then every pixel gets bell-curve speckle with spread 0.25, kept between 0 and 1. No two pictures are the same.

## Practice pile and exam

- The practice pile has two settings: `pictures` (how many) and `cats` (the percent that are cats, rounded half up). The pictures are made from the training seed.
- The exam is fixed: 10 dogs and 10 cats, taking turns, always made from seed 2026. Every brain sits the same exam, and the view shows it.

## What counts as success

- `success` is the lower of two numbers: the share of exam dogs he gets right and the share of exam cats he gets right. Answering "dog" to everything scores 1 on dogs and 0 on cats, so 0. A test checks this.
- `score` is his mark on the practice pile, in percent. This is the number he is proud of.
- Win at 0.9, after at least 20 rounds: at least 9 of 10 exam dogs and 9 of 10 exam cats.

## Training settings

- Brain shape 25, 6, 1 (tanh in every layer, decision 001), 163 numbers, starting as bell-curve numbers times 0.1.
- Targets 0.8 for cat and -0.8 for dog (decision 003). An output above 0 means "cat".
- One round is one plain gradient descent step on the whole pile (`sgd.training_step`), learning rate 0.01.
- Tested every 5 rounds. Give up after 200 rounds.

How these were picked, all with seeds 1 to 6 and up to 200 rounds:

- The first try used learning rate 0.5, 5 steps a round and starting spread 0.3. It was far too easy: the broken pile won on 5 of 6 seeds by round 25.
- Still with spread 0.3 and now one step a round, learning rate 0.1 and 0.05 still let the broken pile win on 4 of 6 seeds. At 0.02 it never won but got up to 6 of 10 exam cats on one seed. At 0.01 it got no exam cat at round 200 on any seed.
- With starting spread 0.3, the broken brains passed through a muddled stage on the way from their random start to "always dog". On seeds 1 and 3 one report scored 0.6 (for example 8 of 10 dogs and 6 of 10 cats). The level screen keeps the best brain it has seen, so after training it showed that muddled brain, not the "all dogs" one. Seen in the browser. A starting spread of 0.1 makes the first answers nearly the same for every picture, and that stage went away on seeds 1 to 6.
- With spread 0.1, learning rate 0.02 also passed all three marks and the fix won sooner (rounds 20 to 55). But run longer, the broken pile already had 9 or 10 exam cats right on 4 of 6 seeds by round 500. Learning rate 0.01 keeps a wider gap between the fix and the broken pile, so it was kept.

## Measured results

`reference/sorter.py` with the settings above, seeds 1 to 6, up to 200 rounds. Rounds is where the run stopped. The TypeScript port gave the same rounds and marks for these three settings.

Broken: 40 pictures, 5% cats (2 cats, 38 dogs). Won 0 of 6. The exam mark (`success`) was 0 at every report of every run.

| Seed | Rounds | Practice mark | Exam dogs right | Exam cats right |
| ---- | ------ | ------------- | --------------- | --------------- |
| 1    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 2    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 3    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 4    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 5    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 6    | 200    | 95%           | 10 of 10        | 0 of 10         |

Tempting wrong fix: 200 pictures, still 5% cats (10 cats, 190 dogs). Won 0 of 6. The exam mark was 0 at every report.

| Seed | Rounds | Practice mark | Exam dogs right | Exam cats right |
| ---- | ------ | ------------- | --------------- | --------------- |
| 1    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 2    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 3    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 4    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 5    | 200    | 95%           | 10 of 10        | 0 of 10         |
| 6    | 200    | 95%           | 10 of 10        | 0 of 10         |

Fix: 40 pictures, 50% cats. Won 6 of 6.

| Seed | Rounds | Practice mark | Exam dogs right | Exam cats right |
| ---- | ------ | ------------- | --------------- | --------------- |
| 1    | 55     | 95%           | 9 of 10         | 10 of 10        |
| 2    | 40     | 100%          | 10 of 10        | 10 of 10        |
| 3    | 45     | 95%           | 9 of 10         | 10 of 10        |
| 4    | 105    | 97.5%         | 10 of 10        | 9 of 10         |
| 5    | 30     | 90%           | 10 of 10        | 10 of 10        |
| 6    | 75     | 95%           | 9 of 10         | 10 of 10        |

Other piles, wins out of 6: 40 pictures with 10% cats won 0, 20% won 3, 30% won 6, 40% won 6. 200 pictures with 50% cats won 6. 20 pictures with 5% cats (1 cat) won 0.

A practice mark of 95% on the broken pile is exactly what "dog" for all 40 pictures gets: he called both practice cats "dog" too.

## Why the broken pile fails

Each step averages the slope over the whole pile. With 5% cats, 95% of every step is about dogs, so the quickest way to lower the error is to say "dog" to everything, and the cats' part of each step is small. More pictures at the same 5% keeps that share at 5%, which is why the wrong fix does not help.

## Limits of these numbers

- It is slow, not impossible. Run past the game's 200 rounds (win rule switched off, seeds 1 to 6), the broken 40-picture pile still had no exam cat right at round 500 on any seed. By round 1000 it had 9 or 10 of 10 exam cats on 4 seeds, and by round 2000 on all 6. The 200-picture pile had none at round 500, 9 or 10 on 3 seeds at round 1000 and on all 6 at round 2000. The fix wins in 30 to 105 rounds, so here the lopsided pile makes cats roughly 10 times slower to learn. Plain gradient descent does fit the few cats in the end, because the two animals never look alike. Only exam cats were recorded in these long runs, not exam dogs.
- The low learning rate was picked so that this gap shows inside 200 rounds. The level says nothing about learning rates.
- The game only uses seeds 1 to 6. On seeds 7 to 20 the broken pile never won either, but the muddled stage came back on 4 of them, with a best report of 0.1, 0.2, 0.3 and 0.4.
- One exam of 20 pictures, so marks move in steps of 10%.
- Six seeds per setting, one run each, on the owner's laptop while it was busy with other jobs. Timings from that are not reliable, so none are given here.
