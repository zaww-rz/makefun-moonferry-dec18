// MOONFERRY TILT — pure rules. No DOM: Node imports this file for test.mjs.
import { BEATS, CHARMS, isHeavy } from './cards.js';

export const TILT_MIN = -3;
export const TILT_MAX = 3;
export const clampTilt = (tilt) => Math.max(TILT_MIN, Math.min(TILT_MAX, tilt));

export function defaultMods() {
  return {
    suitBonus: 4,      // power when your suit beats the rival suit
    streakBonus: 2,    // same suit as your last card
    sequenceBonus: 3,  // value exactly last value + 1
    tiltBonus: 0,      // extra power on top of favourable tilt
    heavyTilt: 1,      // tilt steps your heavy card shifts
    healOnWin: 0,
    heavyDiscount: 0,
    energyRegen: 2,
    maxEnergy: 5,
    underdogBonus: 0,
    winDamageBonus: 0,
  };
}

export const beatsSuit = (a, b) => BEATS[a] === b;

// Tilt is signed: positive leans toward YOU, negative toward the rival.
// A heavy card (9-12) slams its side of the deck down for the NEXT trick.
export function tiltAfterPlay(tilt, card, side, mods = defaultMods()) {
  if (!isHeavy(card)) return clampTilt(tilt);
  const steps = side === 'player' ? mods.heavyTilt : 1;
  return clampTilt(tilt + (side === 'player' ? steps : -steps));
}

export function favourableTilt(tilt, side) {
  return side === 'player' ? Math.max(0, tilt) : Math.max(0, -tilt);
}

export function effectiveCost(card, mods = defaultMods()) {
  return Math.max(1, card.cost - (isHeavy(card) ? mods.heavyDiscount : 0));
}

// Full power breakdown, e.g. parts: ["9", "+4 SUIT", "+2 TILT"] → total 15.
export function computePower({ card, foeCard, tilt = 0, side = 'player', lastCard = null, mods = defaultMods() }) {
  const parts = [`${card.value}`];
  let total = card.value;
  if (foeCard && beatsSuit(card.suit, foeCard.suit)) {
    total += mods.suitBonus; parts.push(`+${mods.suitBonus} SUIT`);
  }
  const lean = favourableTilt(tilt, side);
  if (lean > 0) {
    const bonus = lean + (side === 'player' ? mods.tiltBonus : 0);
    total += bonus; parts.push(`+${bonus} TILT`);
  }
  if (side === 'player' && lastCard) {
    if (card.suit === lastCard.suit) { total += mods.streakBonus; parts.push(`+${mods.streakBonus} STREAK`); }
    if (card.value === lastCard.value + 1) { total += mods.sequenceBonus; parts.push(`+${mods.sequenceBonus} SEQUENCE`); }
  }
  if (side === 'player' && foeCard && card.value < foeCard.value && mods.underdogBonus > 0) {
    total += mods.underdogBonus; parts.push(`+${mods.underdogBonus} UNDERDOG`);
  }
  return { total, parts, label: `${parts.join(' ')} = ${total}` };
}

// Winner deals (power difference + 2), minimum 2. A tie singes both for 1.
export function resolveTrick(playerPower, rivalPower, mods = defaultMods()) {
  if (playerPower === rivalPower) return { winner: 'tie', damageToRival: 1, damageToPlayer: 1 };
  if (playerPower > rivalPower) {
    return { winner: 'player', damageToRival: Math.max(2, playerPower - rivalPower + 2) + mods.winDamageBonus, damageToPlayer: 0 };
  }
  return { winner: 'rival', damageToRival: 0, damageToPlayer: Math.max(2, rivalPower - playerPower + 2) };
}

// Draft: 3 distinct charms from the 12-charm pool (owned ones may repeat-stack
// only if the pool runs dry; normally unowned first).
export function draftChoices(rng, ownedIds = []) {
  const fresh = CHARMS.filter((c) => !ownedIds.includes(c.id));
  const pool = fresh.length >= 3 ? fresh : CHARMS;
  const bag = [...pool];
  const picks = [];
  while (picks.length < 3 && bag.length) {
    picks.push(bag.splice(Math.floor(rng() * bag.length), 1)[0]);
  }
  return picks;
}

// Apply a charm's lasting modifier. Instant effects (heal/refill) are
// returned so main.js can apply them to live HP/energy.
export function applyCharm(mods, charmId) {
  const next = { ...mods };
  const instant = { heal: 0, refillEnergy: false };
  switch (charmId) {
    case 'iron-keel': instant.heal = 6; break;
    case 'lantern-oil': next.maxEnergy += 1; instant.refillEnergy = true; break;
    case 'ember-heart': next.suitBonus += 2; break;
    case 'streak-sail': next.streakBonus += 2; break;
    case 'sequence-compass': next.sequenceBonus += 2; break;
    case 'ballast': next.tiltBonus += 1; break;
    case 'heavy-anchor': next.heavyTilt += 1; break;
    case 'tide-mender': next.healOnWin += 1; break;
    case 'cheap-fare': next.heavyDiscount += 1; break;
    case 'second-wind': next.energyRegen += 1; break;
    case 'underdog-lantern': next.underdogBonus += 3; break;
    case 'moon-sail': next.winDamageBonus += 2; break;
    default: throw new Error(`unknown charm ${charmId}`);
  }
  return { mods: next, instant };
}

export const rivalHpForCrossing = (crossing) => 24 + (crossing - 1) * 4;
export const crossingScoreBonus = (hp) => 500 + Math.max(0, hp) * 10;
