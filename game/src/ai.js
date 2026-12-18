// MOONFERRY TILT — rival intent choice. The rival commits face-up, so the
// player always has a real counter decision every trick.
import { beatsSuit, favourableTilt } from './logic.js';
import { isHeavy } from './cards.js';

// Score a candidate intent card. Later crossings play heavier and hunt suits
// that beat the player's last card; early crossings sometimes bluff low.
export function scoreIntent(card, { tilt = 0, crossing = 1, playerLast = null } = {}) {
  let score = card.value + favourableTilt(tilt, 'rival');
  if (playerLast && beatsSuit(card.suit, playerLast.suit)) score += 3;
  if (isHeavy(card)) score += crossing >= 4 ? 2.5 : 1; // heavy = tilt weapon
  if (card.value <= 3) score += crossing <= 2 ? 1.5 : -1; // save heavies early
  return score;
}

export function chooseIntent(rivalHand, ctx = {}, rng = Math.random) {
  if (!rivalHand.length) return null;
  const ranked = rivalHand
    .map((card, index) => ({ card, index, score: scoreIntent(card, ctx) + rng() * 2 }))
    .sort((a, b) => b.score - a.score);
  return ranked[0].index;
}

// The card the onboarding arrow recommends: best affordable power vs intent.
export function recommendCard(hand, intentCard, powerOf) {
  let best = -1; let bestPower = -Infinity;
  hand.forEach((card, i) => {
    const p = powerOf(card, i);
    if (p !== null && p > bestPower) { bestPower = p; best = i; }
  });
  return best;
}
