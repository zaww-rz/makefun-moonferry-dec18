// MOONFERRY TILT — proves every number in the title: 48 cards · 4 suits · 12 charms · 9 crossings.
import assert from 'node:assert/strict';
import { SUITS, CHARMS, CROSSINGS, buildDeck, cardCost, seededRng, shuffle } from './game/src/cards.js';
import { beatsSuit, computePower, tiltAfterPlay, resolveTrick, draftChoices,
  applyCharm, defaultMods, effectiveCost, rivalHpForCrossing } from './game/src/logic.js';
import { chooseIntent } from './game/src/ai.js';

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log(`ok ${passed} - ${name}`); };
const card = (suit, value) => ({ id: `${suit}-${value}`, suit, value, cost: cardCost(value) });

// 48 cards, 4 suits × 12 values, all unique
check('deck is 48 unique cards', () => {
  const deck = buildDeck();
  assert.equal(deck.length, 48);
  assert.equal(new Set(deck.map((c) => c.id)).size, 48);
});
check('4 suits, 12 values each', () => {
  assert.equal(SUITS.length, 4);
  for (const suit of SUITS) assert.equal(buildDeck().filter((c) => c.suit === suit.id).length, 12);
});
check('energy cost is ceil(value/4), 1..3', () => {
  assert.deepEqual([1, 4, 5, 8, 9, 12].map(cardCost), [1, 1, 2, 2, 3, 3]);
});

// Suit cycle Ember>Leaf>Stone>Wave>Ember
check('suit cycle closes the loop', () => {
  assert.ok(beatsSuit('ember', 'leaf') && beatsSuit('leaf', 'stone'));
  assert.ok(beatsSuit('stone', 'wave') && beatsSuit('wave', 'ember'));
  assert.ok(!beatsSuit('leaf', 'ember') && !beatsSuit('ember', 'ember'));
});
check('suit win adds +4 power with breakdown', () => {
  const p = computePower({ card: card('ember', 9), foeCard: card('leaf', 7), tilt: 2 });
  assert.equal(p.total, 15);
  assert.equal(p.label, '9 +4 SUIT +2 TILT = 15');
});

// Tilt: heavy cards only, clamped -3..+3, signed by side
check('heavy card tilts toward its player, light card does not', () => {
  assert.equal(tiltAfterPlay(0, card('ember', 9), 'player'), 1);
  assert.equal(tiltAfterPlay(0, card('ember', 12), 'rival'), -1);
  assert.equal(tiltAfterPlay(0, card('ember', 8), 'player'), 0);
});
check('tilt clamps at -3..+3', () => {
  assert.equal(tiltAfterPlay(3, card('wave', 12), 'player'), 3);
  assert.equal(tiltAfterPlay(-3, card('wave', 12), 'rival'), -3);
});
check('favourable tilt powers only its side', () => {
  assert.equal(computePower({ card: card('stone', 5), tilt: 3, side: 'player' }).total, 8);
  assert.equal(computePower({ card: card('stone', 5), tilt: 3, side: 'rival' }).total, 5);
  assert.equal(computePower({ card: card('stone', 5), tilt: -2, side: 'rival' }).total, 7);
});

// Combos
check('STREAK +2 same suit, SEQUENCE +3 next value, they stack', () => {
  const last = card('leaf', 5);
  assert.equal(computePower({ card: card('leaf', 9), lastCard: last }).total, 11);
  assert.equal(computePower({ card: card('wave', 6), lastCard: last }).total, 9);
  assert.equal(computePower({ card: card('leaf', 6), lastCard: last }).total, 11);
});

// Damage
check('winner deals diff+2 (min 2), tie singes both for 1', () => {
  assert.deepEqual(resolveTrick(15, 7), { winner: 'player', damageToRival: 10, damageToPlayer: 0 });
  assert.equal(resolveTrick(8, 7).damageToRival, 3);
  assert.deepEqual(resolveTrick(7, 7), { winner: 'tie', damageToRival: 1, damageToPlayer: 1 });
  assert.equal(resolveTrick(5, 9).damageToPlayer, 6);
});

// 12 charms, draft pool, every charm really modifies something
check('12 charms in the pool', () => assert.equal(CHARMS.length, 12));
check('draft offers 3 distinct charms', () => {
  const picks = draftChoices(seededRng(42), []);
  assert.equal(picks.length, 3);
  assert.equal(new Set(picks.map((c) => c.id)).size, 3);
});
check('every charm changes mods or grants an instant effect', () => {
  for (const charm of CHARMS) {
    const { mods, instant } = applyCharm(defaultMods(), charm.id);
    const changed = JSON.stringify(mods) !== JSON.stringify(defaultMods())
      || instant.heal > 0 || instant.refillEnergy;
    assert.ok(changed, `${charm.id} does nothing`);
  }
});
check('charm effects are real: cheap fare, heavy anchor, moon sail', () => {
  const cheap = applyCharm(defaultMods(), 'cheap-fare').mods;
  assert.equal(effectiveCost(card('ember', 12), cheap), 2);
  const anchor = applyCharm(defaultMods(), 'heavy-anchor').mods;
  assert.equal(tiltAfterPlay(0, card('ember', 10), 'player', anchor), 2);
  const moon = applyCharm(defaultMods(), 'moon-sail').mods;
  assert.equal(resolveTrick(10, 7, moon).damageToRival, 7);
});

// 9 crossings, rival toughens
check('9 crossings, rival HP grows 24 → 56', () => {
  assert.equal(CROSSINGS, 9);
  assert.equal(rivalHpForCrossing(1), 24);
  assert.equal(rivalHpForCrossing(9), 56);
});

// Deterministic seed + AI sanity
check('seeded shuffle is deterministic and a permutation', () => {
  const a = shuffle(buildDeck(), seededRng(20261218)).map((c) => c.id);
  const b = shuffle(buildDeck(), seededRng(20261218)).map((c) => c.id);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 48);
});
check('rival intent picks a real hand index, prefers heavy late', () => {
  const hand = [card('wave', 2), card('ember', 12), card('leaf', 4)];
  const i = chooseIntent(hand, { tilt: 0, crossing: 9 }, seededRng(1));
  assert.equal(hand[i].value, 12);
});

console.log(`\nAll ${passed} MOONFERRY TILT checks passed: 48 cards · 4 suits · 12 charms · 9 crossings.`);
