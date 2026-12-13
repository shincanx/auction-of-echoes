# Auction of Echoes

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/shincanx/auction-of-echoes/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/shincanx/auction-of-echoes/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder built for [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600):
**bid your own memories in a haunted auction house.**

Every card is a remembered moment — a first dance, an unsent letter, rain at a
funeral. Enemies declare their intents *and their price*: spend Resolve to
**outbid** an intent and negate it, or steal the bidder's Block and Strength
for yourself. **Echo** cards replay the last memory you played; **Forget**
cards exhaust memories from your hand for Resolve and fresh draws. Draft new
lots after every fight, collect relics (Ivory Gavel, Ledger of Names, Mirror
Compact…), face rival bidders who outbid your guard, and finally confront
**the Auctioneer**, who is selling Lot No. 1 tonight: your own name.

## Play

Static files, no build step, no network. Serve `game/` with any static HTTP
server and open it in desktop Chrome:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Mouse, or keys `1`–`9` to play cards, `E` / `Space` to end the turn.
Click a bidder to target them; click **Outbid** under an intent to buy it.

## Layout

- `game/index.html` + `game/style.css` — art-deco gold-on-black stage
- `game/src/cards.js` — the memory-card pool and relics
- `game/src/world.js` — auction-house map, bidders, elites, the Auctioneer
- `game/src/combat.js` — bidding / echo / forget combat engine
- `game/src/render.js` — every screen (map, combat, draft, shop, rest…)
- `game/src/main.js` — run orchestration and input
- `game/src/audio.js` — WebAudio gavel knocks and echo bells, no assets
- `main.ts` — hand-in program: copies `game/` + `screenshots/` out and
  writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (combat, map, draft, boss)

## License

MIT — see `LICENSE`.
