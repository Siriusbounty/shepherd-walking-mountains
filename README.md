# Shepherd of the Walking Mountains

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Siriusbounty/shepherd-walking-mountains/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Siriusbounty/shepherd-walking-mountains/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An original open-world game for the [make.fun best open world game bounty](https://make.fun/c/best-open-world-game-20261224-0000).

Once a year the mountains walk. Whole villages ride their shells, and the map
itself migrates across the steppe. You are the shepherd: lead your mossback
herd along the gold migration route, gather moon-grass, keep your canteen
full at rivers and wells, dodge dust devils, and ring the six season bells —
River Ford, Pine Hollow, Salt Pan, Canyon Gate, Standing Stones and the
Winter Gate — before the season turns.

## The world

- Three walking mountains — Great Mother Tuya, Young Sister Nara and Old
  Father Boro — migrate slowly across the steppe with yurt villages, prayer
  banners, pine groves and streams on their shells. The minimap and full map
  (M) track them as they move: the map migrates too.
- One continuous 3400×2400 steppe: flower steppe, river and ford bridge,
  pine hollow, white salt pan, red canyon, standing stones and the snowy
  Winter Gate, joined by a worn migration road with camps and wells.
- A herd of nine mossbacks follows your trail; call them in with SPACE.
  Ringing a bell needs two moon-grass bundles and at least four of the herd
  near the stones.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no external assets.

| Input | Action |
| --- | --- |
| WASD / arrow keys | Walk / drive |
| SHIFT | Hurry on foot, gallop the cart |
| F | Ride or step down from the painted steppe cart |
| E | Ring the season bell |
| SPACE | Call the herd to your trail |
| Mouse click | Set a waypoint |
| M | Migration map |
| P | Pause |
| R | Restart the migration |

## Layout

- `game/index.html` + `game/style.css` — the static game shell
- `game/src/world-data.js` — route, river, bells, walking mountains, camps
- `game/src/terrain.js` — pre-rendered steppe, biomes, river and road
- `game/src/quests.js` — season bells, moon-grass, canteen, dust devils, herd
- `game/src/render-world.js` — walking mountains, villages, shepherd, cart
- `game/src/render-hud-map.js` — task card, minimap, compass, full map
- `game/src/audio.js` — generated WebAudio wind, bells and herd calls
- `game/src/main.js` — loop, movement, camera, input, shot staging
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
- `screenshots/` — four real browser renders; the first is the cover

Run the hand-in locally with Node 22.18+:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots: `1-cover.jpg` (Great Mother, herd, cart and the Pine Hollow
task), `2-salt-pan-cart.jpg` (driving the steppe cart), `3-migration-map.jpg`
(the full map with walking mountains) and `4-winter-gate-home.jpg` (the herd
home, all six bells rung).

MIT licensed. All art, names, sounds and code are original.
