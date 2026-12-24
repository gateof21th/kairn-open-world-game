[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/gateof21th/kairn-open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/gateof21th/kairn-open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Emberfall Vale — Relight the Valley

An open-world game in one valley. Five beacons went dark at dusk: cross meadow, pinewood, dunes, lake shore and snow — on foot or aboard the sail-driven wind-cart — gather ember shards, relight every beacon, and come home to Emberwick Village for the Lantern Festival.

The valley is one continuous 5200×3800 world with a road network, a river and stone bridge, Glassmere Lake, Frostpeak, a smoking caldera, villages, named folk, deer, foxes, goats and crabs, a day/night cycle, weather, a compass with a quest marker, a minimap, a full map, and synthesized WebAudio music and chimes. No build step, no network, no libraries: plain Canvas 2D and ES modules.

## How to play

- **Enter / click** — begin
- **W A S D / arrows** — walk (or drive the wind-cart)
- **Shift** — sprint (stamina bar, bottom-left)
- **E** — interact: relight a beacon (2 ember shards), ride / leave the wind-cart, talk to folk
- **Space** — hop
- **M** — full map of the valley
- **N** — toggle day / night
- **Mouse click** — ping a route to that spot; the lantern aims where you walk

Follow the golden dashed route and the compass flame to the nearest dark beacon, or ignore both and wander: shards hide off-road in every biome, every landmark is labelled in the world and on the map, and first arrival at each landmark earns its one-line story. Talk to the folk — Mira, Old Tam, Pip, Sella, Bram, Noor, Fenn and Wren each know something about the road ahead. Deer, foxes, goats and crabs share the valley and would rather you kept a polite distance.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html` in a desktop browser. It plays fully offline.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — world data: beacons, landmarks, roads, river, quest text
- `game/src/world.js` — seeded world generation: biomes, props, folk, creatures, shards
- `game/src/render.js` — the painterly valley: terrain, landmarks, figures, weather, day/night
- `game/src/hud.js` — title, quest tracker, compass, minimap, full map
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — synthesized WebAudio theme, wind and chimes
- `game/src/main.js` — game loop and rules
- `screenshots/` — four real renders of the game (cover first): the road to Windmill Hill, the wind-cart at Glassmere Lake, the full valley map, and the Lantern Festival at night. `shots.json` lists the `?shot=` staging states that reproduce them
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts` — hand-in and local serving
