# Architecture

Fix the AI is a static web app with no backend. There are no accounts and no database. Neural networks and training are hand-written, with no ML library. This page describes the planned design. Folders marked (planned) do not exist yet.

## Layers

Each layer may only use the layers above it in this table. The ML, Worlds and Levels layers are pure TypeScript with no browser code, so the same code runs in the game, in tests and in CI.

| Layer   | Folder         | Job                                                                                    | May use         |
| ------- | -------------- | -------------------------------------------------------------------------------------- | --------------- |
| ML      | `src/ml/`      | Networks, evolution strategy, gradient descent, seeded random. A port of `reference/`. | nothing         |
| Worlds  | `src/sim/`     | Rules of each world: parking lot, curve learner, picture sorter                        | nothing         |
| Levels  | `src/levels/`  | Level format, loading, win rules, the trainer that joins a level, a world and the ML   | ML, Worlds      |
| Workers | `src/workers/` | Run the trainer off the main thread                                                    | Levels          |
| UI      | `src/ui/`      | Home, level screen, score graph, Learn pages, level maker                              | Workers, Levels |

Other folders in the plan:

- `reference/`: the Python ML reference, its pytest tests and the golden JSON files it produces.
- `levels/`: one JSON file per level.
- `learn/`: one JSON file per concept, shown by the Learn page.
- `scripts/` (planned): headless level checker.
- `docs/`: this architecture page and the ML decision notes.

## Contracts

The contracts are the shared shapes that layers use to talk to each other. Their exact shapes live in `src/levels/types.ts`.

- **World:** the rules of one world, as plain functions in `src/sim/`. `src/sim/parkingLot.ts` is a direct port of `reference/parking_lot.py`. A level names its world with `world`. Two lookups turn that name into code: `TRAINERS` in `src/levels/trainers.ts` (the trainer and the share of tests that must succeed to win) and `VIEWS` in `src/ui/level/views.ts` (what the player sees, and the brain's layer sizes and input and output names).
- **Brain:** `src/ml/network.ts` turns inputs into outputs using one flat list of weights and a list of layer sizes. Any trainer can change the weights. It is a pair of functions, so it has no entry in the contracts file.
- **Trainer progress:** every 5 rounds, up to 200, the trainer tests the brain and reports the round number, the average score, the share of tests that succeeded, and the weights. A round is whatever unit of practice the world chooses.
- **Level:** data only, never code. Holds the name, the world, the goal, the starting (broken) settings, the controls (one slider each: label, hint, range), the words for the sliders' heading and for a successful test, and the character's lines.
- **Worker messages:** the screen sends the world's name, the settings and a seed. The worker sends back `progress` messages and then `done`. To stop early, the screen ends the worker.

## What happens when the player presses Train

1. The level screen sends the level and the player's settings to several workers.
2. Each worker trains its own brain with a different random seed and reports every few rounds.
3. The screen keeps the best brain so far, updates the score graph and brain view, and lets that brain drive on the canvas.
4. Training ends when the win rule is met or the round limit is reached. The result decides the stars and the character's line.

## Design rules

- Everything random takes a seed, so any run can be replayed and tested.
- Levels are data. A shared or player-made level is validated before it loads and can never run code.
- A new level in an existing world needs no code, only a JSON file. A new world needs its rules in `src/sim/`, a trainer entry in `src/levels/trainers.ts` and a view entry in `src/ui/level/views.ts`.
- No layer reaches around another. The UI never calls the ML directly.

## Python reference and TypeScript port

Every ML piece is written in plain Python with NumPy, in `reference/`. It is then ported to TypeScript in `src/ml/`. Golden tests prove that both give the same numbers: Python writes inputs and outputs to `reference/golden/`, and the TypeScript tests must reproduce them. Run `python3 reference/make_golden.py` after changing the Python. Any ML change starts in Python, and the TypeScript port follows.

## Code rules

- Write the minimum code that does the job. No options or abstractions that current levels do not use.
- Generalize only when a second use exists.
- Add a dependency only in the stage that needs it, and only if writing it by hand would be longer or riskier.
- Keep the Python reference readable: plain functions, clear names, one idea per line, a short comment for each step of the math.
- Keep changes surgical. Each pull request does one thing.
- Each piece has a stated "done" check, such as a test or a measurement, before it is written.
