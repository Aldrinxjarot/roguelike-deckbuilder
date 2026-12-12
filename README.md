# Glass Harbor — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Aldrinxjarot/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Aldrinxjarot/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty [best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

You are the **Lantern Keeper**, climbing nine harbor steps with a deck of
tide-magic. Read each enemy's **intent**, spend your **Energy**, draft cards
and relics from a branching **map** of battles, elites, shops, rest sites,
treasure and strange tides — and relight **The Drowned Lighthouse** at the
top, or join it.

## Play

The game is static files with no build step and no network requests:

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

or serve `game/` with any static HTTP server and open `index.html` in a
desktop browser. Add `?seed=your-word` for a reproducible harbor, or
`?shot=combat|map|reward|boss` to stage the screenshot scenes.

## Controls

- **Mouse**: click a card; attacks then ask you to click a target enemy.
- **Keyboard**: `1`–`0` play/select cards, `←`/`→` + `Enter` choose a target,
  `Space`/`E` end turn, `Esc` cancel, `D` view deck, `H` help.

## What's inside

- A complete run: branching 9-step map ending in a boss, card rewards
  (draft 1 of 3 or skip), elites, a shop (buy cards/relics, remove a card),
  rest sites (heal or upgrade), treasure relics, and choice events.
- 35 original cards (attacks, skills, powers; common/uncommon/rare, all
  upgradeable), 12 relics, 11 enemy kinds with readable intent patterns.
- Statuses that combine into plans: **Soaked** (+50% damage taken),
  **Dimmed** (−25% damage dealt), **Frail**, **Burn**, **Might**, Block,
  Exhaust and Retain.
- Seeded runs (same seed = same harbor), a saved run you can continue,
  synthesized sound (no audio files), and original SVG portraits drawn in code.

## Layout

- `game/` — the playable game (`index.html`, `styles.css`, `src/*.js` split
  by job: cards, enemies, relics, map generation, combat math, art, audio).
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (cover first).
- `serve.ts` — local static server. `shots.json` — screenshot scenes.

## License

MIT — see `LICENSE`.
