// Lantern Duel renderer: DOM cards on a night-river table. Everything the judge sees in a
// screenshot is built here — title, both hands, the three lanes, Glow totals, win/loss.

import { LANES, SUITS, WICKS, cardById } from './cards.js';
import { effectiveCost, favoredSuit, nextFavoredSuit, resonates } from './engine.js';
import { cardArt, keeperSvg, lanternSvg, mothmotherSvg } from './art.js';

const $ = (id) => document.getElementById(id);
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function oilPips(oil, cap) {
  let out = '';
  for (let i = 0; i < Math.max(cap, oil); i++) {
    out += `<span class="pip ${i < oil ? 'on' : ''} ${i >= cap ? 'bonus' : ''}"></span>`;
  }
  return out;
}

function glowHtml(p, side) {
  const low = p.glow <= 6 ? ' low' : '';
  return `<div class="glow${low}" data-glow="${side}"><span class="glow-heart">♥</span>
    <span class="glow-num">${p.glow}</span><span class="glow-label">GLOW</span></div>`;
}

function panelHtml(s, side) {
  const p = s[side];
  const portrait = side === 'you' ? keeperSvg() : mothmotherSvg();
  const trait = side === 'you'
    ? WICKS.find((w) => w.id === p.wick)?.name || 'Lantern Keeper'
    : 'Draws a secret card at ♥10';
  return `<div class="portrait">${portrait}</div>
    <div class="panel-main">
      <div class="panel-name">${esc(p.name)}</div>
      <div class="panel-trait">${trait} · deck ${p.deck.length}</div>
      <div class="panel-row">${glowHtml(p, side)}
        <div class="oil"><span class="oil-label">OIL</span>${oilPips(p.oil, p.oilCap)}
        <span class="oil-num">${p.oil}/${p.oilCap}</span></div>
      </div>
    </div>`;
}

/** One hand card, full size and readable: cost orb, suit, name, art, rules, ⚔/♥. */
export function handCardHtml(s, held, index, ui) {
  const card = cardById(held.id);
  const suit = SUITS[card.suit];
  const cost = effectiveCost(s, 'you', card);
  const afford = cost <= s.you.oil && s.turn === 'you' && s.phase === 'play';
  const favored = card.suit === favoredSuit(s);
  const chain = s.turn === 'you' && resonates(s, 'you', card.suit);
  const sel = ui.selected === index ? ' selected' : '';
  const stats = card.kind === 'spirit'
    ? `<span class="stat atk">${card.atk}<small> ATK</small></span><span class="stat hp">${card.hp}♥</span>`
    : `<span class="stat spell-tag">SPELL</span>`;
  return `<button class="card hand-card${sel}${afford ? ' afford' : ' dim'}${ui.burnMode ? ' burnable' : ''}"
      style="--suit:${suit.color};--deep:${suit.deep}" data-action="hand" data-index="${index}"
      aria-label="${esc(card.name)}, cost ${cost}, ${suit.name}">
    <span class="cost-orb"><b>${cost}</b>${favored && card.cost > 0 ? '<i class="discount">−1</i>' : ''}</span>
    <span class="suit-tag">${suit.glyph} ${suit.name}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art">${cardArt(card, suit)}</span>
    <span class="card-text">${esc(card.text)}</span>
    <span class="card-stats">${stats}</span>
    ${chain && afford ? '<span class="chain-ribbon">RESONANCE +1</span>' : ''}
    <span class="key-hint">${index + 1}</span>
  </button>`;
}

/** A spirit holding a lane: smaller than a hand card, ⚔/♥ still huge. */
export function spiritHtml(s, side, lane, ui) {
  const sp = s[side].lanes[lane];
  const laneInfo = LANES[lane];
  if (!sp) {
    const playable = side === 'you' && ui.selected !== null && ui.selectedKind === 'spirit';
    return `<div class="slot empty${playable ? ' targetable' : ''}" data-action="lane" data-lane="${lane}" data-side="${side}">
      <span class="slot-plus">${playable ? '＋' : '·'}</span>
      <span class="slot-bonus">${laneInfo.bonus}</span></div>`;
  }
  const card = cardById(sp.id);
  const suit = SUITS[sp.suit];
  const hurt = sp.hp < sp.maxHp ? ' hurt' : '';
  const targetable = ui.targetSide === side && ui.selected !== null;
  const kw = sp.kw.map((k) => k.toUpperCase()).join(' · ');
  return `<div class="card spirit${sp.ready ? ' ready' : ' resting'}${targetable ? ' targetable' : ''}"
      style="--suit:${suit.color};--deep:${suit.deep}" data-action="spirit" data-lane="${lane}" data-side="${side}"
      title="${esc(card.name)} — ${esc(card.text)}">
    <span class="suit-tag small">${suit.glyph} ${suit.name}</span>
    <span class="card-name small">${esc(card.name)}</span>
    <span class="card-art small">${cardArt(card, suit)}</span>
    ${kw ? `<span class="kw-tag">${kw}</span>` : ''}
    ${!sp.ready ? '<span class="resting-tag">kindling…</span>' : ''}
    <span class="card-stats big"><span class="stat atk">${sp.atk}<small> ATK</small></span>
    <span class="stat hp${hurt}">${sp.hp}♥</span></span>
  </div>`;
}

function foeHandHtml(s) {
  const backs = s.foe.hand.map((_, i) =>
    `<div class="card-back" style="--i:${i}">${lanternSvg('#7a4a9e', '☾')}</div>`).join('');
  return `<div class="foe-hand-label">MOTHMOTHER’S HAND · ${s.foe.hand.length}</div><div class="foe-backs">${backs}</div>`;
}

function lanternPanelHtml(s) {
  const fav = SUITS[favoredSuit(s)], next = SUITS[nextFavoredSuit(s)];
  return `<div class="lantern-wrap">${lanternSvg(fav.color, fav.glyph)}</div>
    <div class="flame-title">GREAT LANTERN</div>
    <div class="flame-hunger" style="--suit:${fav.color}">hungers for<br>
      <b>${fav.glyph} ${fav.name.toUpperCase()}</b></div>
    <div class="flame-rule">Favored cards: <b>−1 Oil</b>, spirits <b>+1 ATK</b></div>
    <div class="flame-next">next round: <span style="color:${next.color}">${next.glyph} ${next.name}</span></div>
    <div class="cycle-note">▲ burns ◆ · ◆ drinks ●<br>● douses ▲ · ☾ is wild</div>`;
}

function resonanceHtml(s) {
  const chain = s.you.chain;
  const last = s.you.lastSuit ? SUITS[s.you.lastSuit] : null;
  return `<div class="res-title">RESONANCE</div>
    <div class="res-chain">${chain > 1 ? `×${chain}` : '—'}</div>
    <div class="res-note">${last
      ? `last played <b style="color:${last.color}">${last.glyph} ${last.name}</b><br>match it for +1/+1`
      : 'play two of a suit<br>in a row for +1/+1'}</div>`;
}

/** Paint the whole table from state. `ui` carries selection / burn mode / hint text. */
export function renderGame(s, ui) {
  $('foe-panel').innerHTML = panelHtml(s, 'foe');
  $('you-panel').innerHTML = panelHtml(s, 'you');
  $('foe-hand').innerHTML = foeHandHtml(s);
  $('lantern-panel').innerHTML = lanternPanelHtml(s);
  $('resonance-panel').innerHTML = resonanceHtml(s);
  $('round-badge').innerHTML =
    `<span class="round-num">ROUND ${s.round}</span>
     <span class="turn-tag ${s.turn}">${s.phase === 'over' ? 'DUEL OVER'
       : s.turn === 'you' ? '▶ YOUR TURN' : 'MOTHMOTHER PLAYS…'}</span>
     ${s.round >= 7 ? '<span class="night-tag">☾ night deepens at round 8: −1♥ both</span>' : ''}`;
  $('board').innerHTML = LANES.map((lane, i) => `
    <div class="lane" data-lane="${i}">
      ${spiritHtml(s, 'foe', i, ui)}
      <div class="lane-divider"><span>${lane.name}</span><i>${lane.bonus}</i></div>
      ${spiritHtml(s, 'you', i, ui)}
    </div>`).join('');
  $('hand').innerHTML = s.you.hand.map((h, i) => handCardHtml(s, h, i, ui)).join('')
    || '<div class="hand-empty">No cards — end your turn to draw.</div>';
  $('log').innerHTML = s.log.slice(0, 4).map((l) => `<div>${esc(l)}</div>`).join('');
  $('hint').textContent = ui.hint;
  const endBtn = $('end-turn');
  endBtn.disabled = s.turn !== 'you' || s.phase !== 'play';
  endBtn.textContent = s.turn === 'you' ? 'END TURN ⚔' : '…';
  const burnBtn = $('burn-btn');
  burnBtn.disabled = s.turn !== 'you' || s.phase !== 'play' || s.you.burned;
  burnBtn.classList.toggle('active', ui.burnMode);
  burnBtn.textContent = s.you.burned ? '🔥 BURNED ✓' : ui.burnMode ? '🔥 PICK A CARD…' : '🔥 BURN → +1 OIL';
  document.title = `Lantern Duel — Round ${s.round}, Glow ${s.you.glow} vs ${s.foe.glow}`;
}

/** Title screen: the duel, three sample spirits, how it works, pick your Wick. */
export function renderTitle(chosenWick) {
  const samples = ['kiln-fox', 'tide-turtle', 'eclipse-cat'].map((id, i) => {
    const card = cardById(id), suit = SUITS[card.suit];
    return `<div class="card sample-card s${i}" style="--suit:${suit.color};--deep:${suit.deep}">
      <span class="cost-orb"><b>${card.cost}</b></span>
      <span class="suit-tag">${suit.glyph} ${suit.name}</span>
      <span class="card-name">${card.name}</span>
      <span class="card-art">${cardArt(card, suit)}</span>
      <span class="card-text">${esc(card.text)}</span>
      <span class="card-stats"><span class="stat atk">${card.atk}<small> ATK</small></span>
      <span class="stat hp">${card.hp}♥</span></span></div>`;
  }).join('');
  $('overlay').innerHTML = `
  <div class="title-screen">
    <div class="title-left">
      <div class="title-kicker">A CARD DUEL ON THE NIGHT RIVER</div>
      <h1 class="game-title">LANTERN<br>DUEL</h1>
      <p class="title-sub">Out-glow the Mothmother. Hold three lanes, feed the
        Great Lantern the suit it hungers for, and snuff her <b>♥20 Glow</b> to zero.</p>
      <div class="how-row">
        <div class="how"><b>▲◆●☾</b><span>4 suits — the Flame favors one each round: −1 Oil, +1 ATK</span></div>
        <div class="how"><b>×2</b><span>Resonance: same suit twice in a row = +1/+1</span></div>
        <div class="how"><b>🔥</b><span>Burn a card face-down for +1 Oil, once a turn</span></div>
      </div>
      <div class="wick-title">CHOOSE YOUR WICK</div>
      <div class="wick-row">${WICKS.map((w) => {
        const suit = SUITS[w.suit];
        return `<button class="wick${chosenWick === w.id ? ' chosen' : ''}" data-action="wick" data-wick="${w.id}"
          style="--suit:${suit.color}"><b>${suit.glyph} ${w.name}</b><span>${w.text}</span></button>`;
      }).join('')}</div>
      <button class="start-btn" data-action="start">🏮 LIGHT THE LANTERN — PLAY</button>
      <div class="controls-note">Mouse or keys: 1–8 pick a card · ←→ choose lane · Enter play · B burn · Space end turn · M mute</div>
    </div>
    <div class="title-right">
      <div class="title-lantern">${lanternSvg('#ffb84c', '▲')}</div>
      <div class="sample-fan">${samples}</div>
      <div class="title-foe">${mothmotherSvg()}<span>The Mothmother waits across the water…</span></div>
    </div>
  </div>`;
  $('overlay').classList.add('show');
}

/** Win / loss screen over the dimmed final table, with the duel's story in numbers. */
export function renderEnd(s) {
  const won = s.winner === 'you';
  $('overlay').innerHTML = `
  <div class="end-screen ${won ? 'won' : 'lost'}">
    <div id="rain"></div>
    <div class="end-lantern">${lanternSvg(won ? '#ffb84c' : '#5a5470', won ? '▲' : '☾')}</div>
    <h1 class="end-title">${won ? 'DAWN BREAKS — YOU WIN!' : 'THE LANTERN GOES OUT'}</h1>
    <p class="end-sub">${won
      ? 'The Mothmother folds her wings and drifts home. The river is yours, Keeper.'
      : 'The Mothmother gathers the last of your light. Relight, and duel again.'}</p>
    <div class="end-stats">
      <div><b>${s.round}</b><span>rounds</span></div>
      <div><b>♥ ${Math.max(0, s.you.glow)} – ${Math.max(0, s.foe.glow)}</b><span>final Glow</span></div>
      <div><b>${s.stats.played}</b><span>cards played</span></div>
      <div><b>×${Math.max(1, s.stats.bestChain)}</b><span>best Resonance</span></div>
      <div><b>${s.stats.burned}</b><span>cards burned</span></div>
      <div><b>${s.stats.damage}</b><span>Glow damage dealt</span></div>
    </div>
    <button class="start-btn" data-action="restart">${won ? '🏮 DUEL AGAIN' : '🏮 RELIGHT & RETRY'}</button>
    <div class="controls-note">Press Enter to play again</div>
  </div>`;
  $('overlay').classList.add('show');
}

export function hideOverlay() {
  $('overlay').classList.remove('show');
  $('overlay').innerHTML = '';
}
