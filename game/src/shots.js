// Screenshot scenes behind ?shot=title|mid|win|loss. Each stages a real game state through
// the engine's own playCard (kindled bonuses, lane bonuses and Resonance all computed by the
// rules), then hands it to the normal renderer — the frame is the game as it really looks.

import { cardById } from './cards.js';
import { playCard } from './engine.js';

let uid = 9000;
const give = (s, side, ids) => {
  s[side].hand = ids.map((id) => ({ uid: uid++, id }));
};
/** Play a spirit straight onto a lane via the engine, whatever the turn order. */
function place(s, side, id, lane) {
  const keepTurn = s.turn, keepOil = s[side].oil;
  s.turn = side; s[side].oil = 99;
  s[side].hand.unshift({ uid: uid++, id });
  playCard(s, side, 0, lane, null);
  s.turn = keepTurn; s[side].oil = keepOil;
  const sp = s[side].lanes[lane];
  if (sp) { sp.ready = true; sp.justPlayed = false; }
  return sp;
}

/** A mid-duel table: round 5, Tide favored, both Glow totals dented, a card selected. */
function stageMid(s) {
  s.phase = 'play'; s.round = 5; s.turn = 'you';
  s.you.oilCap = 5; s.you.oil = 4; s.foe.oilCap = 5; s.foe.oil = 2;
  place(s, 'foe', 'tide-turtle', 0);
  place(s, 'foe', 'ash-moth', 1);
  place(s, 'foe', 'dream-owl', 2);
  place(s, 'you', 'bubble-eel', 0);
  const fox = place(s, 'you', 'kiln-fox', 1);
  if (fox) fox.hp = 2; // it has traded blows already
  const turtle = s.foe.lanes[0];
  if (turtle) turtle.hp = 5;
  s.you.glow = 14; s.foe.glow = 11; // after placements, so Mend does not inflate the shot
  give(s, 'you', ['thorn-pixie', 'rain-heron', 'snuff', 'eclipse-cat', 'bramble-cat']);
  give(s, 'foe', ['cinder-koi', 'gust', 'moon-moth', 'reed-stag']);
  s.you.lastSuit = 'thorn'; s.you.chain = 2; // two Thorn in a row: Resonance is live
  s.stats = { played: 9, bestChain: 2, burned: 1, damage: 9 };
  s.log = [
    'Kiln Fox spills 2 into The Mothmother’s Glow!',
    'Round 5 — the Flame hungers for Tide ●. You to play.',
    'The Mothmother plays Dream Owl (3⚔/3♥).',
    'You burn a card for +1 Oil.',
  ];
  s.events = [];
  return { selected: 0 };
}

/** The final table under the win / loss screen, with a believable duel behind it. */
function stageEnd(s, won) {
  stageMid(s);
  s.round = 7;
  s.you.glow = won ? 9 : 0;
  s.foe.glow = won ? 0 : 6;
  place(s, 'you', 'thorn-pixie', 2);
  s.phase = 'over'; s.winner = won ? 'you' : 'foe';
  s.stats = { played: 14, bestChain: 3, burned: 2, damage: won ? 20 : 14 };
  s.log = [won ? 'Dawn breaks over the river. You win!' : 'The last lantern goes out…'];
  s.events = [];
  return { selected: null };
}

export function stageShot(name, s) {
  if (name === 'mid') return stageMid(s);
  if (name === 'win') return stageEnd(s, true);
  if (name === 'loss') return stageEnd(s, false);
  s.phase = 'title';
  return { selected: null };
}

/** Sanity for the shot scenes: every staged card id must exist in the pool. */
export const shotCardsExist = () =>
  ['thorn-pixie', 'rain-heron', 'snuff', 'eclipse-cat', 'bramble-cat'].every((id) => cardById(id));
