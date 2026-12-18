# Lantern Duel — build, iteration and play-test notes

## The game in one paragraph

A three-lane card duel against the Mothmother (AI). Four suits told apart by colour and
shape (▲ Ember, ● Tide, ◆ Thorn, ☾ Moon), 20 original cards, ♥20 Glow each, Oil as the
resource. Three interlocking twists: the **Favored Flame** (the Great Lantern hungers for a
rotating suit each round — that suit costs −1 Oil and its spirits enter +1 ATK, next round's
hunger is previewed), **Resonance** (same suit twice in a row = +1/+1, Moon wild), and
**Burn** (discard a hand card face-down for +1 Oil, once a turn). Lane bonuses, a suit-beats
cycle (+1 ATK into a beaten blocker), spill damage past dying blockers (Guard absorbs it),
keywords (Swift/Guard/Thorns/Mend/Draw), a pre-duel choice of three Wicks (relics), Oil
escalation 3→7, and from round 8 both lanterns lose 1 Glow a round so duels always end.

## Iteration log

1. First render: title already strong, but the mid-duel shot exposed real problems — spirit
   art cropped by flex shrink, card names hidden under the suit tag, Oil pips overflowing the
   player panels, the ⚔ glyph unreadable at thumbnail size, win-screen lantern rain looking
   like coloured blobs, and the title showing the table ghosting through.
2. Fixes: fixed-height art windows with `slice` cropping, suit tag moved to its own line
   under the name, wider panels + smaller pips, ATK spelled out on stat badges and card
   text, smaller/softer rain lanterns, opaque title backdrop, hand shifted so the selected
   card no longer covers the Oil count, log panel moved clear of the player panel.
3. Screenshot staging (`game/src/shots.js`) builds each scene through the engine's own
   `playCard`, so kindled/lane/Resonance numbers in the cover shot are the rules' numbers,
   not painted on. Cover = mid-duel (round 5, Tide favored, Resonance ×2 live, a Thorn
   Pixie selected with its target lane glowing), then title, win, loss.
4. Screenshots are real headless-Chromium renders at 1280×720, palette-quantized to PNG
   under the 256 KiB cap (120–211 KiB each) with no visible quality loss.

## Play-test (headless Chromium, real CDP mouse clicks on the actual cards/buttons)

- Keyboard smoke: Enter starts, `1` + → + Enter plays a spirit to a lane, Space ends turn. ✓
- Greedy autopilot (reads state, clicks hand card → lane/target → End Turn), seed 7:
  **win in round 7, Glow 2–0**, 9 cards played, best Resonance ×2, 20 Glow damage dealt. ✓
- Passive player (only End Turn), seed 7: **loss in round 3, Glow 0–20** — doing nothing
  is punished fast; blocking matters. ✓
- Balance sim (same greedy brain vs the Mothmother in the pure engine, 60 seeds, all three
  Wicks): **41/60 wins (68%)**, average 6.4 rounds. A thinking human should do better than
  the greedy bot; the duel is tense but winnable, and the round-8 night rule prevents stalls.
- Console errors across every run: **0**.
- `MAKEFUN_OUTPUT_DIR=<tmp> node main.ts` run twice: outputs byte-identical (`diff -r`
  clean), dossier.json 970,614 bytes, game/ + 4 screenshots copied. No network references
  anywhere under `game/` (grep for http/fetch/XHR: none).

## AI notes

The Mothmother makes one readable decision at a time (animated in the UI): lethal Snuff to
the face, Lantern Burst into a full board, Gust on your 5+ ATK spirit, Snuff on a killable
threat, then spirits grouped for Resonance and the Favored Flame into the lane where you
threaten most, Bloomlight on her best spirit, and Burn when stuck. She also draws a secret
card the first time her Glow drops to 10.
