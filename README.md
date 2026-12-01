[![make.fun](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/yamamoto78/pirate-game-2/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/yamamoto78/pirate-game-2/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000)

# Saltwind — a pirate trading voyage

Sail the Amber Sea in your sloop *Saltwind*. Buy low, sell dear across five
ports, mind the wind, feed your crew, dodge navy frigates, and sink red
corsairs — earn **800 gold in 8 minutes** to become a Pirate Legend.

## How it plays

- **Sail:** ← → (or A / D) steer, W / S raise and lower sails. The wind is a
  real opponent: running with it is fast, beating into it is slow, and a beam
  reach sits in between. A heavy hold and a hungry crew both slow you down.
- **Trade:** press E near a port to open its trading post. Rum, silk, spice
  and timber cost different amounts at every port, and prices drift — buy low
  at Port Alvaro, sell dear at the far Gilded Isle.
- **Crew:** hire sailors at port (they want wages every minute, and food
  every 90 seconds). More crew reloads the cannons faster; a hungry crew
  reloads half as fast.
- **Fight:** click the sea (or press Space) to fire a broadside. The dashed
  cannon arc on the water shows your range and firing cone. Sink corsairs for
  salvage; sink a merchant and the navy puts a bounty on your head.
- **Shipyard:** spend gold on a bigger hold, longer guns, an ironclad hull,
  topsails, or crew quarters — and repair your hull between voyages.
- **The sea itself:** storms brew and break, wrecks float by to salvage, and
  the wind shifts every little while. Watch the wind rose and the chart.

## Win and lose

Reach 800 gold and the voyage is won. Lose your hull, or run out of time
with less than 800 gold, and the voyage is over.

## Files

- `game/` — the playable game, plain static files: `index.html` and ES
  modules under `game/src/` (one clear job each: `config`, `random`,
  `world`, `input`, `update`, `render`, `shots`, `main`).
- `screenshots/` — four real renders of the game: cover, trading post,
  broadside battle, storm at sea.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Play it locally

Serve `game/` with any static server and open `index.html`, for example:

```sh
cd game && python3 -m http.server 8321
# open http://localhost:8321/
```

No build step, no network requests, no libraries. Screenshots were staged
with `?shot=cover|trade|battle|storm&seed=1`; the playtest runs with
`?selftest=1` and reports 14/14 checks in the page.

## License

MIT — see [LICENSE](LICENSE).
