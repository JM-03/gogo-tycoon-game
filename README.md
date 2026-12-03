[![make.fun](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/JM-03/gogo-tycoon-game/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/JM-03/gogo-tycoon-game/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400)

# Pasar Malam Tycoon

Build a night-market food empire, one stall at a time — an original tycoon game for the
[make.fun best tycoon game bounty](https://make.fun/bounty/best-tycoon-game-20261203-0400).

You start with $1,000 and eight empty plots on a night-market street. Buy stalls, serve
hungry customers, hire staff, upgrade — and reach **$10,000 net worth by the end of Day 30**
or the market goes dark.

## How it plays

- **Build** — click an empty plot and pick one of five original stalls: Warung Kopi ($150),
  Gerobak Mie ($350), Sate Grill ($700), Toko Roti ($1,200), Boba Bar ($2,000). Each has its
  own price, serving speed and crowd appeal.
- **Serve** — customers walk in off the street, queue at a stall, pay when served, and leave
  happy (or angry, if the queue kept them waiting past their patience).
- **Manage** — upgrade stalls to level 3 for higher prices and faster service, hire staff
  (they serve twice as fast, at $15/day each), or sell a stall to free cash.
- **Survive the nights** — every night has a mood: Festival Night brings a crowd, Rainy Night
  keeps them home, a Food Critic Visit pays 25% more. Rent ($40/day) and wages are due at
  every dawn, and the day's profit report shows exactly where the money went.
- **Win or lose** — hit $10,000 net worth by Day 30 to become a Tycoon; go bankrupt at dawn
  and the run ends.

## Play it

No build step, no network: serve `game/` with any static server and open it in a desktop
browser.

```sh
node serve.ts
# game/ is on http://localhost:8080
```

Keyboard: `1–5` build on the selected plot, `Space` ends the day early, `Esc` pauses,
`M` mutes the (synthesized, file-free) sound effects.

## Layout

- `game/` — the game itself: `index.html` plus one ES module per job under `src/`
  (`config`, `random`, `state`, `sim`, `render`, `input`, `sound`, `shots`, `main`).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four screenshots of the game itself (title, build, play, profit report).
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
