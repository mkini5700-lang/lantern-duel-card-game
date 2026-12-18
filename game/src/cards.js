// Lantern Duel card pool: four suits told apart by colour AND shape, twenty original cards.
// Ember burns Thorn, Thorn drinks Tide, Tide douses Ember; Moon is wild and resonates with all.

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a3c', deep: '#7a2d10', beats: 'thorn' },
  tide:  { name: 'Tide',  glyph: '●', color: '#3fb9ff', deep: '#0d3d63', beats: 'ember' },
  thorn: { name: 'Thorn', glyph: '◆', color: '#4fd97b', deep: '#14532a', beats: 'tide' },
  moon:  { name: 'Moon',  glyph: '☾', color: '#c39bff', deep: '#3d2566', beats: null },
};
export const FLAME_CYCLE = ['ember', 'tide', 'thorn']; // the Great Lantern's rotating hunger

// kind: 'spirit' (goes to a lane, atk/hp) or 'spell' (one-shot, needs a target or not).
// kw: swift = attacks the turn it lands · guard = absorbs all spill · thorns = reflects 1 ·
//     mend = heal your Glow 2 on play · draw = draw a card on play.
export const CARD_POOL = [
  { id: 'cinder-koi',    name: 'Cinder Koi',    suit: 'ember', cost: 1, kind: 'spirit', atk: 2, hp: 1, kw: ['swift'],        art: 'koi',    text: 'Swift. A spark that swims upstream.' },
  { id: 'ash-moth',      name: 'Ash Moth',      suit: 'ember', cost: 2, kind: 'spirit', atk: 3, hp: 2, kw: [],               art: 'moth',   text: 'It circles every flame but its own.' },
  { id: 'kiln-fox',      name: 'Kiln Fox',      suit: 'ember', cost: 3, kind: 'spirit', atk: 4, hp: 3, kw: [],               art: 'fox',    text: 'Fired clay, warm to the touch.' },
  { id: 'ember-giant',   name: 'Ember Giant',   suit: 'ember', cost: 5, kind: 'spirit', atk: 6, hp: 6, kw: [],               art: 'giant',  text: 'The kiln learned to walk.' },
  { id: 'puddle-knight', name: 'Puddle Knight', suit: 'tide',  cost: 1, kind: 'spirit', atk: 1, hp: 3, kw: ['guard'],        art: 'knight', text: 'Guard. Small puddle, brave heart.' },
  { id: 'rain-heron',    name: 'Rain Heron',    suit: 'tide',  cost: 2, kind: 'spirit', atk: 2, hp: 3, kw: ['draw'],         art: 'heron',  text: 'On play: draw a card.' },
  { id: 'bubble-eel',    name: 'Bubble Eel',    suit: 'tide',  cost: 3, kind: 'spirit', atk: 3, hp: 4, kw: ['mend'],         art: 'eel',    text: 'On play: heal your Glow 2.' },
  { id: 'tide-turtle',   name: 'Tide Turtle',   suit: 'tide',  cost: 4, kind: 'spirit', atk: 3, hp: 7, kw: ['guard'],        art: 'turtle', text: 'Guard. The river carries its house.' },
  { id: 'bramble-cat',   name: 'Bramble Cat',   suit: 'thorn', cost: 1, kind: 'spirit', atk: 2, hp: 2, kw: ['thorns'],       art: 'cat',    text: 'Thorns 1. Pet at your own risk.' },
  { id: 'thorn-pixie',   name: 'Thorn Pixie',   suit: 'thorn', cost: 2, kind: 'spirit', atk: 2, hp: 2, kw: ['swift'],        art: 'pixie',  text: 'Swift. Wings like rose leaves.' },
  { id: 'reed-stag',     name: 'Reed Stag',     suit: 'thorn', cost: 3, kind: 'spirit', atk: 4, hp: 4, kw: [],               art: 'stag',   text: 'Antlers of woven reed and light.' },
  { id: 'moss-giant',    name: 'Moss Giant',    suit: 'thorn', cost: 5, kind: 'spirit', atk: 5, hp: 8, kw: ['thorns'],       art: 'giant',  text: 'Thorns 1. Older than the bridge.' },
  { id: 'moon-moth',     name: 'Moon Moth',     suit: 'moon',  cost: 2, kind: 'spirit', atk: 2, hp: 2, kw: ['draw'],         art: 'moth',   text: 'Wild suit. On play: draw a card.' },
  { id: 'dream-owl',     name: 'Dream Owl',     suit: 'moon',  cost: 3, kind: 'spirit', atk: 3, hp: 3, kw: ['swift'],        art: 'owl',    text: 'Wild suit. Swift.' },
  { id: 'eclipse-cat',   name: 'Eclipse Cat',   suit: 'moon',  cost: 4, kind: 'spirit', atk: 5, hp: 4, kw: [],               art: 'cat',    text: 'Wild suit. Half shadow, half shine.' },
  { id: 'snuff',         name: 'Snuff',         suit: 'ember', cost: 2, kind: 'spell',  atk: 0, hp: 0, kw: [],               art: 'flame',  text: 'Deal 3 to a spirit, or 2 to the foe’s Glow.', target: 'enemy-any' },
  { id: 'gust',          name: 'Gust of Reeds', suit: 'tide',  cost: 2, kind: 'spell',  atk: 0, hp: 0, kw: [],               art: 'wave',   text: 'Return an enemy spirit to its hand.', target: 'enemy-spirit' },
  { id: 'bloomlight',    name: 'Bloomlight',    suit: 'thorn', cost: 1, kind: 'spell',  atk: 0, hp: 0, kw: [],               art: 'bloom',  text: 'Your spirit gets +1 ATK and heals 3.', target: 'own-spirit' },
  { id: 'mirror-moon',   name: 'Mirror Moon',   suit: 'moon',  cost: 3, kind: 'spell',  atk: 0, hp: 0, kw: [],               art: 'moon',   text: 'Your spirit copies the strongest enemy ATK/♥.', target: 'own-spirit' },
  { id: 'lantern-burst', name: 'Lantern Burst', suit: 'moon',  cost: 4, kind: 'spell',  atk: 0, hp: 0, kw: [],               art: 'burst',  text: 'Deal 2 to every enemy spirit.', target: 'none' },
];
export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// The three Wicks: a relic you pick on the title screen, one small rule that bends your deck.
export const WICKS = [
  { id: 'emberwick', suit: 'ember', name: 'Emberwick', text: 'Your first Ember spirit each turn enters with +1 ATK.' },
  { id: 'tidewick',  suit: 'tide',  name: 'Tidewick',  text: 'Your first Tide card each turn heals your Glow 1.' },
  { id: 'moonwick',  suit: 'moon',  name: 'Moonwick',  text: 'Start with +1 card. Moon cards always resonate.' },
];

// Three lanes, each with a readable home bonus.
export const LANES = [
  { id: 'reed',   name: 'Reed Shallows', bonus: 'Tide +1 ATK',   bonusSuit: 'tide' },
  { id: 'bridge', name: 'Stone Bridge',  bonus: 'Guard +2♥',  bonusGuard: true },
  { id: 'gate',   name: 'Moon Gate',     bonus: 'Moon +1 ATK',   bonusSuit: 'moon' },
];

/** A 24-card deck: cheap spirits twice, the rest once, shuffled with the seeded rng. */
export function makeDeck(rng) {
  const ids = [];
  for (const c of CARD_POOL) {
    ids.push(c.id);
    if (c.cost <= 2) ids.push(c.id);
  }
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids.slice(0, 24);
}

/** Mulberry32: tiny seeded rng so a ?seed= game (and every screenshot) is reproducible. */
export function seededRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
