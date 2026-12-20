# Fix the AI

Fix the AI is a free browser game. Each mini level has a cute AI that learned the wrong thing. You change what the AI is rewarded for, press Train, and watch a real neural network retrain live in your browser.

**Status:** early development. The game is not playable yet.

## Run it locally

You need Node 22.

```bash
npm install
npm run dev
```

Other commands:

```bash
npm test
npm run lint
npm run format
npm run build
```

The ML is written first in Python, in `reference/`. To run its tests:

```bash
pip install -r reference/requirements.txt
pytest reference
```

## How it's organized

The game is split into layers. The neural network and training code will be plain TypeScript with no browser code, so it runs the same way in the game, in tests and in CI. See [docs/architecture.md](docs/architecture.md) for the layers and the contracts.

## License

MIT. See [LICENSE](LICENSE).
