// MOONFERRY TILT — card, suit and charm data. Pure data, no DOM.

export const SUITS = [
  { id: 'ember', name: 'Ember', icon: '🔥', shape: '▲', color: '#ff5a3c', soft: '#ffd9cf' },
  { id: 'wave',  name: 'Wave',  icon: '🌊', shape: '●', color: '#2ea8ff', soft: '#d3ecff' },
  { id: 'leaf',  name: 'Leaf',  icon: '🍀', shape: '◆', color: '#2fd35f', soft: '#d2f7dc' },
  { id: 'stone', name: 'Stone', icon: '🪨', shape: '■', color: '#b78cff', soft: '#eadfff' },
];

export const suitById = (id) => SUITS.find((s) => s.id === id);

// Suit cycle: Ember > Leaf > Stone > Wave > Ember.
export const BEATS = { ember: 'leaf', leaf: 'stone', stone: 'wave', wave: 'ember' };

export const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const HEAVY_MIN = 9; // values 9-12 are heavy and tilt the ferry
export const CROSSINGS = 9;

export const cardCost = (value) => Math.ceil(value / 4); // 1-4→1, 5-8→2, 9-12→3
export const isHeavy = (card) => card.value >= HEAVY_MIN;

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const value of VALUES) {
      deck.push({ id: `${suit.id}-${value}`, suit: suit.id, value, cost: cardCost(value) });
    }
  }
  return deck; // 4 suits × 12 values = 48 unique cards
}

// 12 charms. kind/effect are implemented as real modifiers in logic.js.
export const CHARMS = [
  { id: 'iron-keel',        icon: '⚓', name: 'Iron Keel',        text: 'Heal 6 HP now' },
  { id: 'lantern-oil',      icon: '🪔', name: 'Lantern Oil',      text: '+1 max energy, refill energy' },
  { id: 'ember-heart',      icon: '❤️‍🔥', name: 'Ember Heart',    text: 'Suit-win bonus +2 power' },
  { id: 'streak-sail',      icon: '⛵', name: 'Streak Sail',      text: 'Same-suit STREAK +2 more' },
  { id: 'sequence-compass', icon: '🧭', name: 'Sequence Compass', text: 'SEQUENCE bonus +2 more' },
  { id: 'ballast',          icon: '⚖️', name: 'Ballast',          text: 'Tilt gives +1 extra power' },
  { id: 'heavy-anchor',     icon: '🪝', name: 'Heavy Anchor',     text: 'Your heavy cards tilt twice as hard' },
  { id: 'tide-mender',      icon: '🌙', name: 'Tide Mender',      text: 'Heal 1 HP every trick you win' },
  { id: 'cheap-fare',       icon: '🎟️', name: 'Cheap Fare',       text: 'Heavy cards cost 1 less energy' },
  { id: 'second-wind',      icon: '💨', name: 'Second Wind',      text: 'Energy regen +1 per trick' },
  { id: 'underdog-lantern', icon: '🏮', name: 'Underdog Lantern', text: '+3 power vs a higher-value card' },
  { id: 'moon-sail',        icon: '🌕', name: 'Moon Sail',        text: 'Winning tricks deal +2 damage' },
];

export const charmById = (id) => CHARMS.find((c) => c.id === id);

// Deterministic seeded RNG (mulberry32) so ?shot= staging and tests repeat exactly.
export function seededRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(cards, rng) {
  const out = [...cards];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
