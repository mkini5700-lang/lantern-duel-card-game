// Lantern Duel entry point: input (mouse + keyboard), the Mothmother's animated turn,
// event juice (floaters, shake, sound), stage scaling, and the ?shot= screenshot scenes.

import { SUITS, cardById } from './cards.js';
import {
  aiNextAction, burnCard, createGame, effectiveCost, endTurn, favoredSuit, playCard, validTarget,
} from './engine.js';
import { hideOverlay, renderEnd, renderGame, renderTitle } from './render.js';
import { floater, lanternRain, shakeStage, sfx, toggleMute } from './fx.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let wick = 'emberwick';
let s = createGame(seed, wick);
const ui = { selected: null, selectedKind: null, targetSide: null, burnMode: false, hint: '', cursorLane: 1 };
let aiTimer = null;

function hintFor() {
  if (s.phase === 'over') return s.winner === 'you' ? 'Dawn breaks. Duel again?' : 'Relight and try again.';
  if (s.turn === 'foe') return 'The Mothmother is choosing… watch her lanes.';
  if (ui.burnMode) return 'Burn mode: click a hand card to trade it for +1 Oil.';
  if (ui.selected !== null) {
    const card = cardById(s.you.hand[ui.selected].id);
    if (card.kind === 'spirit') return `${card.name}: click a glowing lane to play it (←→ + Enter works too).`;
    if (card.target === 'none') return `${card.name}: click it again or press Enter to cast.`;
    if (card.target === 'enemy-any') return `${card.name}: click an enemy spirit, or the Mothmother herself.`;
    return `${card.name}: click a highlighted spirit to target it.`;
  }
  const fav = SUITS[favoredSuit(s)];
  return `Your turn. The Flame favors ${fav.glyph} ${fav.name} (−1 Oil, +1 ATK). ` +
    'Pick a card, burn one for Oil, or end turn to strike.';
}

function paint() {
  ui.selectedKind = ui.selected !== null && s.you.hand[ui.selected]
    ? cardById(s.you.hand[ui.selected].id).kind : null;
  ui.targetSide = null;
  if (ui.selectedKind === 'spell') {
    const t = cardById(s.you.hand[ui.selected].id).target;
    ui.targetSide = t === 'own-spirit' ? 'you' : t === 'none' ? null : 'foe';
  }
  ui.hint = hintFor();
  renderGame(s, ui);
  document.querySelectorAll('.lane').forEach((el, i) => {
    el.style.filter = i === ui.cursorLane && ui.selectedKind === 'spirit' ? 'brightness(1.25)' : '';
  });
  const status = document.getElementById('status');
  status.textContent = `Round ${s.round}. Your Glow ${s.you.glow}, Mothmother Glow ${s.foe.glow}. ${ui.hint}`;
  if (s.phase === 'over') {
    renderEnd(s);
    if (s.winner === 'you') lanternRain(document.getElementById('rain'), 30);
  }
}

const anchorFor = (ev) => {
  if (ev.lane !== undefined && ev.side) {
    return document.querySelector(`[data-side="${ev.side}"][data-lane="${ev.lane}"]`);
  }
  if (ev.side) return document.querySelector(`[data-glow="${ev.side}"]`);
  return null;
};

/** Turn engine events into juice after each action, then clear the queue. */
function drainEvents() {
  for (const ev of s.events.splice(0)) {
    if (ev.type === 'hit') { floater(anchorFor(ev), `-${ev.amount}`, ''); sfx('hit'); }
    if (ev.type === 'glow' && ev.amount < 0) {
      floater(anchorFor(ev), `${ev.amount}♥`, ''); shakeStage(); sfx('hit');
    }
    if (ev.type === 'glow' && ev.amount > 0) { floater(anchorFor(ev), `+${ev.amount}♥`, 'good'); sfx('heal'); }
    if (ev.type === 'resonance') {
      floater(document.getElementById('resonance-panel'), `RESONANCE ×${ev.chain}`, 'chain');
      sfx('resonance');
    }
    if (ev.type === 'play-spirit' || ev.type === 'play-spell') sfx('play');
    if (ev.type === 'burn') { floater(document.getElementById('burn-btn'), '+1 OIL', 'oil'); sfx('burn'); }
    if (ev.type === 'attack') floater(anchorFor(ev), `${ev.amount}⚔${ev.adv ? ' suit!' : ''}`, 'oil');
    if (ev.type === 'over') sfx(ev.winner === 'you' ? 'win' : 'lose');
  }
}

function afterAction() {
  paint();
  drainEvents();
  if (s.phase === 'play' && s.turn === 'foe' && !aiTimer) {
    aiTimer = setTimeout(aiStep, 780);
  }
}

/** The Mothmother acts one visible decision at a time, then ends her turn. */
function aiStep() {
  aiTimer = null;
  if (s.phase !== 'play' || s.turn !== 'foe') return;
  const act = aiNextAction(s);
  if (act) act();
  else endTurn(s, 'foe');
  paint();
  drainEvents();
  if (s.phase === 'play' && s.turn === 'foe') aiTimer = setTimeout(aiStep, 720);
}

function startGame() {
  clearTimeout(aiTimer); aiTimer = null;
  s = createGame(seed + Math.floor(Math.random() * 0) + (params.has('seed') ? 0 : Date.now() % 100000), wick);
  s.phase = 'play';
  ui.selected = null; ui.burnMode = false;
  hideOverlay();
  sfx('turn');
  paint();
}

function selectHand(index) {
  if (s.phase !== 'play' || s.turn !== 'you' || !s.you.hand[index]) return;
  if (ui.burnMode) {
    if (burnCard(s, 'you', index)) { ui.burnMode = false; ui.selected = null; afterAction(); }
    return;
  }
  const card = cardById(s.you.hand[index].id);
  if (effectiveCost(s, 'you', card) > s.you.oil) {
    ui.hint = `${card.name} costs ${effectiveCost(s, 'you', card)} Oil — burn a card or wait for a favored round.`;
    paint(); return;
  }
  if (ui.selected === index && card.kind === 'spell' && card.target === 'none') {
    if (playCard(s, 'you', index, null, null)) { ui.selected = null; afterAction(); }
    return;
  }
  ui.selected = ui.selected === index ? null : index;
  sfx('select');
  paint();
}

function clickLane(side, lane) {
  if (ui.selected === null || s.turn !== 'you') return;
  const card = cardById(s.you.hand[ui.selected].id);
  if (card.kind === 'spirit' && side === 'you') {
    if (playCard(s, 'you', ui.selected, lane, null)) { ui.selected = null; afterAction(); }
  } else if (card.kind === 'spell') {
    const target = { side, lane };
    if (validTarget(s, 'you', card, target) && playCard(s, 'you', ui.selected, null, target)) {
      ui.selected = null; afterAction();
    }
  }
}

document.getElementById('stage').addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (e.target.closest('#foe-panel') && ui.selected !== null && s.turn === 'you') {
    const card = cardById(s.you.hand[ui.selected].id);
    const target = { side: 'foe', glow: true };
    if (card.kind === 'spell' && validTarget(s, 'you', card, target) &&
        playCard(s, 'you', ui.selected, null, target)) {
      ui.selected = null; afterAction(); return;
    }
  }
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'wick') { wick = el.dataset.wick; s = createGame(seed, wick); renderTitle(wick); paintTitleBehind(); }
  if (action === 'start' || action === 'restart') startGame();
  if (action === 'hand') selectHand(Number(el.dataset.index));
  if (action === 'lane' || action === 'spirit') clickLane(el.dataset.side, Number(el.dataset.lane));
  if (action === 'burn' && s.turn === 'you' && !s.you.burned) {
    ui.burnMode = !ui.burnMode; ui.selected = null; paint();
  }
  if (action === 'end' && s.turn === 'you' && s.phase === 'play') {
    ui.selected = null; ui.burnMode = false;
    endTurn(s, 'you');
    sfx('turn');
    afterAction();
  }
});

document.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (s.phase === 'title' || s.phase === 'over') {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startGame(); }
    return;
  }
  if (s.turn !== 'you') return;
  if (/^[1-8]$/.test(key)) selectHand(Number(key) - 1);
  else if (e.key === 'ArrowLeft') { ui.cursorLane = Math.max(0, ui.cursorLane - 1); paint(); }
  else if (e.key === 'ArrowRight') { ui.cursorLane = Math.min(2, ui.cursorLane + 1); paint(); }
  else if (key === 'b' && !s.you.burned) { ui.burnMode = !ui.burnMode; ui.selected = null; paint(); }
  else if (e.key === 'Escape') { ui.selected = null; ui.burnMode = false; paint(); }
  else if (e.key === 'Enter' && ui.selected !== null) {
    const card = cardById(s.you.hand[ui.selected].id);
    if (card.kind === 'spirit') {
      const lane = s.you.lanes[ui.cursorLane] ? s.you.lanes.findIndex((l) => !l) : ui.cursorLane;
      if (lane >= 0) clickLane('you', lane);
    } else if (card.target === 'none') selectHand(ui.selected);
    else {
      const side = card.target === 'own-spirit' ? 'you' : 'foe';
      const lane = s[side].lanes[ui.cursorLane] ? ui.cursorLane
        : s[side].lanes.findIndex((l) => l);
      if (lane >= 0) clickLane(side, lane);
      else if (card.target === 'enemy-any' &&
               playCard(s, 'you', ui.selected, null, { side: 'foe', glow: true })) {
        ui.selected = null; afterAction();
      }
    }
  } else if (e.key === ' ') {
    e.preventDefault();
    ui.selected = null; ui.burnMode = false;
    endTurn(s, 'you'); afterAction();
  }
});

/** Keep the 1280x720 stage fitted to the window, letterboxed. */
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  document.getElementById('stage').style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function paintTitleBehind() {
  const keep = s.phase;
  s.phase = 'play'; paint(); s.phase = keep;
  renderTitle(wick);
}

// Boot: a ?shot= scene for screenshots, otherwise the title over a fresh table.
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, s);
  ui.selected = staged.selected;
  if (shot === 'title') { paintTitleBehind(); }
  else paint();
} else {
  paintTitleBehind();
}

// Test hook: the headless play-test reads state and clicks the real buttons/cards.
window.LANTERN = { state: () => s, ui: () => ui, start: startGame };
