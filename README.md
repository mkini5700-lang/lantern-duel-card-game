# lantern-duel-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/mkini5700-lang/lantern-duel-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mkini5700-lang/lantern-duel-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Lantern Duel** — a card duel on the night river. You are the Lantern Keeper; across the
water waits the Mothmother. Hold three lanes (Reed Shallows, Stone Bridge, Moon Gate) with
spirits from four suits — ▲ Ember, ● Tide, ◆ Thorn, ☾ Moon — and snuff her ♥20 Glow to zero
before she snuffs yours.

The twist is the Great Lantern hanging over the table: every round it hungers for one suit
(the **Favored Flame** — that suit costs 1 less Oil and its spirits enter kindled with +1 ATK,
and next round's hunger is shown so you can plan your hand around the rotation). Playing the
same suit twice in a row builds **Resonance** (+1/+1 to spirits, +1 to spells; Moon is wild),
and once a turn you may **Burn** a hand card face-down for +1 Oil — tempo now, a card poorer
later. Damage past a dying blocker spills into the foe's Glow, suits beat each other in a
cycle (▲ burns ◆, ◆ drinks ●, ● douses ▲), lanes grant home bonuses, and before the duel you
pick one of three **Wicks**, a small relic that bends your deck. The Mothmother blocks your
biggest threat, snuffs your strongest spirit, gusts your giant back to hand, groups her suits
for Resonance, and burns when stuck; from round 8 the night deepens and both lanterns dim.

Static files, no build step, no network: open `game/index.html` in desktop Chrome.
Mouse or keyboard (1–8 pick a card, ←→ choose a lane, Enter play, B burn, Space end turn,
M mute). Sound is synthesized with WebAudio; all art is hand-drawn inline SVG.

## Run it

```sh
# play: serve game/ with any static server, e.g.
python3 -m http.server -d game 8080   # then open http://localhost:8080

# hand in (copies game/ + screenshots/ to the output dir, writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) preflights the entry against the gate's caps,
copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`), and writes
`/output/dossier.json` with `buildDossier` from the vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` + `game/style.css` — the night-river table
- `game/src/cards.js` — suits, the 20-card pool, Wicks, lanes, seeded deck builder
- `game/src/engine.js` — pure rules: Favored Flame, Resonance, Burn, lane combat, the Mothmother AI
- `game/src/render.js` — title, table, both hands, Glow totals, win/loss screens
- `game/src/art.js` — hand-drawn SVG card art and portraits
- `game/src/fx.js` — WebAudio blips, damage floaters, shake, lantern rain
- `game/src/main.js` — mouse/keyboard input, the AI's animated turn, screenshot scenes
- `game/src/shots.js` — `?shot=title|mid|win|loss` scenes the screenshots were taken from
- `screenshots/` — 4 PNG renders of the game itself (cover first: mid-duel)
- `NOTES.md` — iteration and play-test log

---

<sub>Entered on [make.fun](https://make.fun/?ref=yjkvqd23&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
