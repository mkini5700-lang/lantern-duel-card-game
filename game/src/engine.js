// Lantern Duel rules engine: pure state transitions, no DOM. The renderer and the AI both
// drive the same functions a human click does, so the play-test exercises the real game.
//
// The twist, in one breath: the Great Lantern hungers for one suit each round (Favored Flame:
// that suit costs 1 less Oil and its spirits enter kindled +1⚔), playing the same suit twice
// in a row builds Resonance (+1/+1, spells +1), and once a turn you may Burn a hand card
// face-down for +1 Oil. Spirits hold three lanes; at the end of your turn they strike across
// the lane, and damage past a dying blocker spills into the foe's Glow.

import { CARD_POOL, FLAME_CYCLE, LANES, SUITS, cardById, makeDeck, seededRng } from './cards.js';

export const START_GLOW = 20;
let uid = 1;

export function createGame(seed = 7, wick = 'emberwick') {
  const rng = seededRng(seed);
  const mk = (name, w) => ({
    name, wick: w, glow: START_GLOW, oil: 3, oilCap: 3,
    deck: makeDeck(rng), hand: [], lanes: [null, null, null],
    burned: false, lastSuit: null, chain: 0, wickUsed: false, fatigue: 0,
  });
  const s = {
    rng, seed, round: 1, turn: 'you', phase: 'title', winner: null,
    you: mk('You · Lantern Keeper', wick),
    foe: mk('The Mothmother', 'gloamwick'),
    log: [], events: [], stats: { played: 0, bestChain: 0, burned: 0, damage: 0 },
    foeDrewAtHalf: false,
  };
  draw(s, 'you', wick === 'moonwick' ? 6 : 5);
  draw(s, 'foe', 5);
  log(s, 'The Great Lantern is lit. First to snuff the other’s Glow wins.');
  return s;
}

export const favoredSuit = (s) => FLAME_CYCLE[(s.round - 1) % FLAME_CYCLE.length];
export const nextFavoredSuit = (s) => FLAME_CYCLE[s.round % FLAME_CYCLE.length];
export const other = (side) => (side === 'you' ? 'foe' : 'you');

/** Oil a card really costs right now: the Favored Flame gives its suit a 1-Oil discount. */
export function effectiveCost(s, side, card) {
  return Math.max(0, card.cost - (card.suit === favoredSuit(s) ? 1 : 0));
}
export const canAfford = (s, side, card) => effectiveCost(s, side, card) <= s[side].oil;

/** Does playing `suit` continue this turn's Resonance chain? Moon is wild. */
export function resonates(s, side, suit) {
  const p = s[side];
  if (!p.lastSuit) return false;
  if (suit === 'moon' || p.lastSuit === 'moon') return true;
  return suit === p.lastSuit;
}

function log(s, text) { s.log.unshift(text); s.log = s.log.slice(0, 6); }
function emit(s, ev) { s.events.push(ev); }

export function draw(s, side, n = 1) {
  const p = s[side];
  for (let i = 0; i < n; i++) {
    if (p.hand.length >= 8) { log(s, `${p.name}’s hand is full — a card drifts away.`); continue; }
    if (!p.deck.length) {
      p.fatigue += 1; p.glow -= p.fatigue;
      emit(s, { type: 'glow', side, amount: -p.fatigue, why: 'fatigue' });
      log(s, `Empty deck! ${p.name} takes ${p.fatigue} fatigue.`);
      continue;
    }
    p.hand.push({ uid: uid++, id: p.deck.pop() });
  }
  checkEnd(s);
}

/** Burn a hand card face-down for +1 Oil, once per turn: tempo now, a card poorer later. */
export function burnCard(s, side, handIndex) {
  const p = s[side];
  if (s.phase !== 'play' || s.turn !== side || p.burned || !p.hand[handIndex]) return false;
  const [gone] = p.hand.splice(handIndex, 1);
  p.burned = true; p.oil += 1;
  if (side === 'you') s.stats.burned += 1;
  emit(s, { type: 'burn', side, card: gone.id });
  log(s, `${p.name} burns a card for +1 Oil.`);
  return true;
}

/**
 * Play hand[handIndex] for `side`. Spirits need a free `lane`; spells take a `target`
 * ({side, lane} for a spirit, {side:'foe', glow:true} for Snuff-to-the-face, or null).
 * Returns true when the play was legal and resolved.
 */
export function playCard(s, side, handIndex, lane = null, target = null) {
  const p = s[side], foe = s[other(side)];
  const held = p.hand[handIndex];
  if (s.phase !== 'play' || s.turn !== side || !held) return false;
  const card = cardById(held.id);
  if (!canAfford(s, side, card)) return false;
  if (card.kind === 'spirit' && (lane === null || p.lanes[lane])) return false;
  if (card.kind === 'spell' && !validTarget(s, side, card, target)) return false;

  p.hand.splice(handIndex, 1);
  p.oil -= effectiveCost(s, side, card);
  const chain = resonates(s, side, card.suit);
  p.chain = chain ? p.chain + 1 : 1;
  p.lastSuit = card.suit;
  if (side === 'you') {
    s.stats.played += 1;
    s.stats.bestChain = Math.max(s.stats.bestChain, p.chain);
  }
  const bonus = chain ? 1 : 0; // Resonance: +1/+1 to spirits, +1 to spell numbers
  if (chain) emit(s, { type: 'resonance', side, chain: p.chain });

  // Wick triggers (first matching card of the turn).
  if (!p.wickUsed) {
    if (p.wick === 'tidewick' && card.suit === 'tide') {
      p.wickUsed = true; p.glow = Math.min(START_GLOW + 4, p.glow + 1);
      emit(s, { type: 'glow', side, amount: 1, why: 'tidewick' });
    }
  }

  if (card.kind === 'spirit') {
    const kindled = card.suit === favoredSuit(s) ? 1 : 0;
    const laneBonus = LANES[lane].bonusSuit === card.suit ? 1 : 0;
    const wickBonus = (!p.wickUsed && p.wick === 'emberwick' && card.suit === 'ember') ? 1 : 0;
    if (wickBonus) p.wickUsed = true;
    const guardHp = LANES[lane].bonusGuard && card.kw.includes('guard') ? 2 : 0;
    p.lanes[lane] = {
      uid: uid++, id: card.id, suit: card.suit,
      atk: card.atk + kindled + laneBonus + wickBonus + bonus,
      hp: card.hp + guardHp + bonus, maxHp: card.hp + guardHp + bonus,
      kw: card.kw, ready: card.kw.includes('swift'), justPlayed: true,
    };
    emit(s, { type: 'play-spirit', side, lane, card: card.id, kindled: !!kindled, chain });
    log(s, `${p.name} plays ${card.name} (${p.lanes[lane].atk}⚔/${p.lanes[lane].hp}♥)${kindled ? ' — kindled by the Flame!' : ''}${chain ? ` Resonance ×${p.chain}!` : ''}`);
    if (card.kw.includes('draw')) draw(s, side, 1);
    if (card.kw.includes('mend')) {
      p.glow = Math.min(START_GLOW + 4, p.glow + 2);
      emit(s, { type: 'glow', side, amount: 2, why: 'mend' });
    }
  } else {
    resolveSpell(s, side, card, target, bonus);
    emit(s, { type: 'play-spell', side, card: card.id, chain });
  }
  checkEnd(s);
  return true;
}

export function validTarget(s, side, card, target) {
  const foe = s[other(side)], me = s[side];
  switch (card.target) {
    case 'none': return true;
    case 'enemy-spirit': return !!target && target.side === other(side) && !!foe.lanes[target.lane];
    case 'own-spirit': return !!target && target.side === side && !!me.lanes[target.lane];
    case 'enemy-any':
      return !!target && target.side === other(side) &&
        (target.glow === true || !!foe.lanes[target.lane]);
    default: return false;
  }
}

function resolveSpell(s, side, card, target, bonus) {
  const me = s[side], foe = s[other(side)];
  const name = me.name;
  if (card.id === 'snuff') {
    if (target.glow) {
      hurtGlow(s, other(side), 2 + bonus, side);
      log(s, `${name} snuffs the foe’s Glow for ${2 + bonus}.`);
    } else {
      damageSpirit(s, other(side), target.lane, 3 + bonus, side);
      log(s, `${name}’s Snuff deals ${3 + bonus} in ${LANES[target.lane].name}.`);
    }
  } else if (card.id === 'gust') {
    const sp = foe.lanes[target.lane];
    foe.lanes[target.lane] = null;
    if (foe.hand.length < 8) foe.hand.push({ uid: uid++, id: sp.id });
    emit(s, { type: 'gust', side: other(side), lane: target.lane });
    log(s, `${name} gusts ${cardById(sp.id).name} back to hand.`);
  } else if (card.id === 'bloomlight') {
    const sp = me.lanes[target.lane];
    sp.atk += 1 + bonus; sp.hp = Math.min(sp.maxHp + 3, sp.hp + 3 + bonus); sp.maxHp += bonus;
    emit(s, { type: 'buff', side, lane: target.lane });
    log(s, `${name} blooms ${cardById(sp.id).name} to ${sp.atk}⚔/${sp.hp}♥.`);
  } else if (card.id === 'mirror-moon') {
    const sp = me.lanes[target.lane];
    const strongest = foe.lanes.filter(Boolean).sort((a, b) => b.atk - a.atk)[0];
    if (strongest) {
      sp.atk = Math.max(sp.atk, strongest.atk + bonus);
      sp.hp = Math.max(sp.hp, strongest.hp); sp.maxHp = Math.max(sp.maxHp, strongest.maxHp);
    } else { sp.atk += 2 + bonus; sp.hp += 2; sp.maxHp += 2; }
    emit(s, { type: 'buff', side, lane: target.lane });
    log(s, `${name}’s Mirror Moon makes ${cardById(sp.id).name} ${sp.atk}⚔/${sp.hp}♥.`);
  } else if (card.id === 'lantern-burst') {
    log(s, `${name} bursts the lantern — 2 to every enemy spirit!`);
    for (let lane = 0; lane < 3; lane++) if (foe.lanes[lane]) damageSpirit(s, other(side), lane, 2 + bonus, side);
  }
}

/** Damage a spirit; returns the spill past its health (0 for Guard). Handles death + Thorns. */
export function damageSpirit(s, side, lane, amount, fromSide) {
  const sp = s[side].lanes[lane];
  if (!sp) return amount;
  // Suit cycle: a spirit whose suit beats the attacker's suit shrugs off 1.
  sp.hp -= amount;
  emit(s, { type: 'hit', side, lane, amount });
  if (sp.kw.includes('thorns') && fromSide && fromSide !== side) {
    const atkLane = s[fromSide].lanes[lane];
    if (atkLane) { atkLane.hp -= 1; emit(s, { type: 'hit', side: fromSide, lane, amount: 1, thorns: true }); }
  }
  let spill = 0;
  if (sp.hp <= 0) {
    spill = sp.kw.includes('guard') ? 0 : -sp.hp;
    emit(s, { type: 'death', side, lane, card: sp.id });
    log(s, `${cardById(sp.id).name} goes out like a candle.`);
    s[side].lanes[lane] = null;
  }
  sweepDead(s);
  return spill;
}

function sweepDead(s) {
  for (const side of ['you', 'foe']) {
    s[side].lanes.forEach((sp, lane) => {
      if (sp && sp.hp <= 0) {
        emit(s, { type: 'death', side, lane, card: sp.id });
        s[side].lanes[lane] = null;
      }
    });
  }
}

export function hurtGlow(s, side, amount, fromSide) {
  s[side].glow -= amount;
  if (fromSide === 'you') s.stats.damage += amount;
  emit(s, { type: 'glow', side, amount: -amount });
  if (side === 'foe' && s.foe.glow <= 10 && !s.foeDrewAtHalf) {
    s.foeDrewAtHalf = true;
    draw(s, 'foe', 1);
    log(s, 'The Mothmother, dimmed, draws a secret card.');
  }
  checkEnd(s);
}

/** End `side`'s turn: ready spirits strike across their lanes, then the turn passes. */
export function endTurn(s, side) {
  if (s.phase !== 'play' || s.turn !== side) return false;
  const me = s[side], foe = s[other(side)];
  for (let lane = 0; lane < 3; lane++) {
    const sp = me.lanes[lane];
    if (!sp || !sp.ready) continue;
    // Suit advantage: +1⚔ when your suit beats the blocker’s suit.
    const blocker = foe.lanes[lane];
    const adv = blocker && SUITS[sp.suit].beats === blocker.suit ? 1 : 0;
    const dmg = sp.atk + adv;
    emit(s, { type: 'attack', side, lane, amount: dmg, adv: !!adv });
    if (blocker) {
      const spill = damageSpirit(s, other(side), lane, dmg, side);
      if (spill > 0) {
        hurtGlow(s, other(side), spill, side);
        log(s, `${cardById(sp.id).name} spills ${spill} into ${foe.name}’s Glow!`);
      }
    } else {
      hurtGlow(s, other(side), dmg, side);
      log(s, `${cardById(sp.id).name} strikes ${foe.name}’s Glow for ${dmg}.`);
    }
    if (s.phase !== 'play') return true;
  }
  // Hand the turn over: refill Oil, draw, wake spirits, rotate the Flame each full round.
  const next = other(side);
  if (next === 'you') {
    s.round += 1;
    if (s.round >= 8) {
      log(s, 'Night deepens — both lanterns lose 1 Glow.');
      s.you.glow -= 1; s.foe.glow -= 1;
      emit(s, { type: 'glow', side: 'you', amount: -1, why: 'night' });
      emit(s, { type: 'glow', side: 'foe', amount: -1, why: 'night' });
    }
  }
  s.turn = next;
  const p = s[next];
  p.oilCap = Math.min(7, 3 + Math.floor((s.round - 1) / 2));
  p.oil = p.oilCap;
  p.burned = false; p.lastSuit = null; p.chain = 0; p.wickUsed = false;
  p.lanes.forEach((sp) => { if (sp) { sp.ready = true; sp.justPlayed = false; } });
  draw(s, next, 1);
  log(s, `Round ${s.round} — the Flame hungers for ${SUITS[favoredSuit(s)].name} ${SUITS[favoredSuit(s)].glyph}. ${p.name} to play.`);
  checkEnd(s);
  return true;
}

export function checkEnd(s) {
  if (s.phase === 'over') return;
  if (s.foe.glow <= 0 && s.you.glow > 0) finish(s, 'you');
  else if (s.you.glow <= 0 && s.foe.glow > 0) finish(s, 'foe');
  else if (s.you.glow <= 0 && s.foe.glow <= 0) finish(s, s.you.glow >= s.foe.glow ? 'you' : 'foe');
}
function finish(s, winner) {
  s.phase = 'over'; s.winner = winner;
  emit(s, { type: 'over', winner });
  log(s, winner === 'you' ? 'Dawn breaks over the river. You win!' : 'The last lantern goes out…');
}

/**
 * The Mothmother's brain: one readable decision at a time so the UI can animate her plays.
 * Returns a thunk describing her next action, or null when she should end her turn.
 * She blocks your biggest threat, snuffs your strongest spirit, gusts your giant,
 * groups same-suit cards for Resonance, and burns her worst card when she is stuck.
 */
export function aiNextAction(s) {
  const me = s.foe, you = s.you;
  const fav = favoredSuit(s);
  const hand = me.hand.map((h, i) => ({ i, card: cardById(h.id) }))
    .filter(({ card }) => canAfford(s, 'foe', card));
  const spirits = hand.filter(({ card }) => card.kind === 'spirit');
  const emptyLanes = [0, 1, 2].filter((l) => !me.lanes[l]);

  // 1) Lethal / pressure spells first.
  const snuff = hand.find(({ card }) => card.id === 'snuff');
  if (snuff && you.glow <= 2) return () => playCard(s, 'foe', snuff.i, null, { side: 'you', glow: true });
  const burst = hand.find(({ card }) => card.id === 'lantern-burst');
  if (burst && you.lanes.filter(Boolean).length >= 2) return () => playCard(s, 'foe', burst.i, null, null);
  const gust = hand.find(({ card }) => card.id === 'gust');
  const yourGiant = you.lanes.findIndex((sp) => sp && sp.atk >= 5);
  if (gust && yourGiant >= 0) return () => playCard(s, 'foe', gust.i, null, { side: 'you', lane: yourGiant });
  if (snuff) {
    const lane = you.lanes.reduce((best, sp, l) =>
      sp && sp.hp <= 3 && (best < 0 || sp.atk > you.lanes[best].atk) ? l : best, -1);
    if (lane >= 0 && you.lanes[lane].atk >= 3) return () => playCard(s, 'foe', snuff.i, null, { side: 'you', lane });
  }

  // 2) Spirits: favored + resonance first, into the lane where you threaten most.
  if (spirits.length && emptyLanes.length) {
    spirits.sort((a, b) =>
      (resonates(s, 'foe', b.card.suit) - resonates(s, 'foe', a.card.suit)) ||
      ((b.card.suit === fav) - (a.card.suit === fav)) ||
      (b.card.atk + b.card.hp) - (a.card.atk + a.card.hp));
    const pick = spirits[0];
    const lane = emptyLanes.sort((a, b) =>
      ((you.lanes[b]?.atk ?? 0) - (you.lanes[a]?.atk ?? 0)))[0];
    return () => playCard(s, 'foe', pick.i, lane, null);
  }

  // 3) Buff her own best spirit, else burn the priciest dead card to afford something.
  const bloom = hand.find(({ card }) => card.id === 'bloomlight');
  const ownBest = me.lanes.reduce((best, sp, l) =>
    sp && (best < 0 || sp.atk > me.lanes[best].atk) ? l : best, -1);
  if (bloom && ownBest >= 0) return () => playCard(s, 'foe', bloom.i, null, { side: 'foe', lane: ownBest });
  if (!me.burned && me.hand.length > 2) {
    const stuck = me.hand.some((h) => !canAfford(s, 'foe', cardById(h.id)));
    if (stuck || !hand.length) {
      const worst = me.hand.reduce((best, h, i) =>
        cardById(h.id).cost > cardById(me.hand[best].id).cost ? i : best, 0);
      return () => burnCard(s, 'foe', worst);
    }
  }
  return null;
}

/** Run the Mothmother's whole turn at once (tests, fast-forward). */
export function aiTakeTurn(s) {
  let guard = 0;
  while (s.phase === 'play' && s.turn === 'foe' && guard++ < 24) {
    const act = aiNextAction(s);
    if (!act) break;
    act();
  }
  if (s.phase === 'play' && s.turn === 'foe') endTurn(s, 'foe');
}
