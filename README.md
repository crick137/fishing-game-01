# fishing-game-01

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/crick137/fishing-game-01/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/crick137/fishing-game-01/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Sunset Pier — A Day's Fishing.** A complete 2D fishing game in a desktop browser: cast a line into the lake, wait for a bite, fight the fish on the reel without snapping the line, log every catch, spend the earnings in the tackle shop, and watch the sun set on a day whose worth is counted in the log.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain HTML, CSS and ES modules under `game/`, all sound synthesised with WebAudio.

## How to play

- **Click the water** (or press **SPACE**) to cast. **← →** move along the pier.
- When the bobber dips and **!** appears, **click / SPACE** to hook the fish.
- **HOLD mouse / SPACE** to reel in — ease off before the tension meter hits red or the line snaps.
- Six species swim below, from Bluegill to the rare Golden Koi. Bigger fish fight harder and pay more.
- Press **B** for the tackle shop: better bait, braided line, a fast reel, sonar, and a golden lure.
- The day lasts 3 minutes. When the sun sets, the log totals what the day was worth. Press **R** to fish another day.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/main.js` — state, input, update loop
- `game/src/config.js` — species, shop, world constants
- `game/src/fish.js` — fish behaviour: swim, approach, bite, fight, flee
- `game/src/render.js` — all drawing: sky, water, pier, angler, rod, HUD, log, shop
- `game/src/audio.js` — synthesised sound effects (WebAudio, no files)
- `game/src/shop.js` — tackle shop and catch log
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cast|catch|shop|start&seed=1`)
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — 4 real renders of the game's own code

---

<sub>Entered on [make.fun](https://make.fun/?ref=crick137&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
