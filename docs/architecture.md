# Architecture

Fix the AI is a static web app with no backend. There are no accounts and no database. Neural networks and training are hand-written, with no ML library. This page describes the planned design. Folders marked (planned) do not exist yet.

## Layers

Each layer may only use the layers above it in this table. The ML, Worlds and Levels layers are pure TypeScript with no browser code, so the same code runs in the game, in tests and in CI.

| Layer   | Folder         | Job                                                                                    | May use         |
| ------- | -------------- | -------------------------------------------------------------------------------------- | --------------- |
| ML      | `src/ml/`      | Networks, evolution strategy, gradient descent, seeded random. A port of `reference/`. | nothing         |
| Worlds  | `src/sim/`     | Rules of each world, for example the parking lot                                       | nothing         |
| Levels  | `src/levels/`  | Level format, loading, each world's rules for the trainer, the shared trainer          | ML, Worlds      |
| Workers | `src/workers/` | Run the trainer off the main thread                                                    | Levels          |
| UI      | `src/ui/`      | Home, level screen, score graph, Learn pages, level maker                              | Workers, Levels |

Other folders in the plan:

- `reference/`: the Python ML reference, its pytest tests and the golden JSON files it produces.
- `levels/`: one JSON file per level.
- `learn/`: one JSON file per concept, shown by the Learn page.
- `scripts/` (planned): headless level checker.
- `docs/`: this architecture page and the ML decision notes.

## Contracts

The contracts are the shared shapes that layers use to talk to each other. Their exact shapes live in `src/levels/types.ts` and `src/ui/level/views.ts`.

- **World:** what the shared trainer needs from one world. In Python a world is a plain module with `LAYER_SIZES`, `new_start(random, settings)`, `play(weights, start, settings)` and `exam_starts(settings)`. In TypeScript it is `World<Start>` in `src/levels/worlds/<world>.ts`, the same four things plus `winAt`:
  - `layerSizes`: the brain's shape.
  - `newStart(random, settings)`: a fresh practice start, whatever one attempt begins from, map included.
  - `play(weights, start, settings)`: plays one attempt from a copy of the start and returns `{ score, success }`. The score is the points earned under the player's settings. Success is whether the goal was met.
  - `examStarts(settings)`: the fixed starts of the Test, made from a fixed seed so every player gets the same Test. For worlds with maps these are maps never seen in practice.
  - `winAt`: the share of exam starts that must succeed to pass.
- **Trainer:** `train(world, settings, seed, rounds, report)` in `reference/trainer.py` and `src/levels/trainer.ts`, the same evolution strategy for every world. Every 5 rounds, up to 200, it checks the brain on 60 fixed practice starts and reports the round, the average score, the share of successes and the weights. It stops early once 95% of those succeed, after at least 20 rounds. `exam(world, weights, settings)` plays each exam start once and returns true or false for each.
- **Brain:** `src/ml/network.ts` turns inputs into outputs using one flat list of weights and a list of layer sizes. It is a pair of functions, so it has no entry in the contracts file.
- **Level:** data only, never code. Holds the name, the home page `order`, the world, the goal, the starting (broken) settings, the controls (one slider each: label, hint, range), the words for the sliders' heading and for a success, and the character's lines (`broken`, `fixed`, one per behaviour word, and an optional `failedTest`).
- **World view:** `src/ui/level/worlds/<world>.tsx` exports `view`: the `View` component, an optional `behaviour(weights)` word for the character's line, and the brain's input and output names. `View` gets `weights`, `settings`, `speed` (1, 2 or 4 ticks per frame), `testing` and `onTested`. While not testing it replays the brain on practice starts over and over. When `testing` turns true it plays each exam start once, in order, marks each pass or fail, then calls `onTested` with one result per exam start. It judges each start the way the world's `play` does, so what you watch is what is counted.
- **Worker messages:** the screen sends the world's name, the settings and a seed. The worker sends back `progress` messages and then `done`. To stop early, the screen ends the worker.

## Practice, then Test

1. Practice. The level screen sends the player's settings to 6 workers. Each trains its own brain with a different seed and reports every 5 rounds. The screen reveals at most one new report every 100 ms, so even a world that trains in a blink shows its graph growing. The graph and the world show the newest brain while training and the best one after.
2. When training ends or is stopped, the player can Train again or press Test.
3. Test. The view plays the exam starts once each while the player watches. The level is passed when the share of passes is at least the world's `winAt`. Stars count how many times Train was pressed (once: 3, two or three times: 2, more: 1) and are saved only on a passed Test. A brain that only learned its practice maps fails here.

## Adding a world

Every list is found from file names, so a new level in a new world adds files and edits none:

| File                                | What it holds                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `reference/<world>.py`              | The rules in Python, with `LAYER_SIZES`, `new_start`, `play` and `exam_starts` |
| `reference/test_<world>.py`         | Its tests, including the check that its golden file is up to date              |
| `reference/make_golden_<world>.py`  | Writes `reference/golden/<world>.json` with `GOLDEN_DIR` and `write_json`      |
| `src/sim/<world>.ts`                | The rules, ported number for number                                            |
| `src/levels/worlds/<world>.ts`      | `export const world: World<...>`, checked against the golden file in a test    |
| `src/ui/level/worlds/<world>.tsx`   | `export const view: WorldView`                                                 |
| `levels/<id>.json`                  | The level, with `"world": "<world>"` and its `order` on the home page          |
| `learn/<concept>.json`              | Its Learn page                                                                 |
| `src/ui/learn/pictures/<world>.tsx` | `export const pictures`: the Learn page drawings, by name                      |
| `src/ui/home/art/<id>.tsx`          | The home page card picture, as the file's default export                       |

The golden helpers `GOLDEN_DIR`, `write_json` and `same` live in `reference/golden_files.py`. A world's staleness test is the same three lines as those in `reference/test_golden.py`: build the data fresh, load the saved JSON, and assert `same(saved, fresh)`. `reference/make_golden.py` and `reference/test_golden.py` only cover the shared pieces (random numbers, network, evolution strategy, gradient descent, the parking lot and the trainer).

A new level in an existing world needs only `levels/<id>.json`, plus its Learn page and card art if they are new.

## Design rules

- Everything random takes a seed, so any run can be replayed and tested.
- Levels are data. A shared or player-made level is validated before it loads and can never run code.
- No layer reaches around another. The UI never calls the ML directly.

## Python reference and TypeScript port

Every ML piece is written in plain Python with NumPy, in `reference/`. It is then ported to TypeScript in `src/ml/`. Golden tests prove that both give the same numbers: Python writes inputs and outputs to `reference/golden/`, and the TypeScript tests must reproduce them. Run `python3 reference/make_golden.py` (and a world's own `make_golden_<world>.py`) after changing the Python. Any ML change starts in Python, and the TypeScript port follows.

## Code rules

- Write the minimum code that does the job. No options or abstractions that current levels do not use.
- Generalize only when a second use exists.
- Add a dependency only in the stage that needs it, and only if writing it by hand would be longer or riskier.
- Keep the Python reference readable: plain functions, clear names, one idea per line, a short comment for each step of the math.
- Keep changes surgical. Each pull request does one thing.
- Each piece has a stated "done" check, such as a test or a measurement, before it is written.
