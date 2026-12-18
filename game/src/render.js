// MOONFERRY TILT — DOM rendering: cards, tilted deck, HUD, screens.
import { suitById, isHeavy } from './cards.js';
import { effectiveCost } from './logic.js';

export const pips = (n, max = 5) =>
  Array.from({ length: max }, (_, i) => `<span class="pip${i < n ? ' on' : ''}">●</span>`).join('');

export function cardHTML(card, { size = 'player', locked = false, intent = false, recommended = false,
  selected = false, index = -1, cost = null, breakdown = '' } = {}) {
  const suit = suitById(card.suit);
  const shownCost = cost ?? card.cost;
  const classes = ['card', size, `suit-${card.suit}`, isHeavy(card) ? 'heavy' : '',
    locked ? 'locked' : '', intent ? 'intent' : '', recommended ? 'recommended' : '',
    selected ? 'selected' : ''].join(' ');
  return `<button type="button" class="${classes}" data-index="${index}"
      style="--suit:${suit.color};--soft:${suit.soft}"
      aria-label="${suit.name} ${card.value}, cost ${shownCost}">
    ${intent ? '<span class="intent-tag">RIVAL WILL PLAY ▼</span>' : ''}
    ${recommended ? '<span class="rec-tag">▶ PLAY THIS</span>' : ''}
    <span class="card-top"><span class="shape">${suit.shape}</span><span class="suit-icon">${suit.icon}</span></span>
    <span class="card-value">${card.value}</span>
    <span class="card-suit">${suit.name.toUpperCase()}</span>
    ${isHeavy(card) ? '<span class="heavy-tag">⚖ HEAVY · TILTS</span>' : ''}
    <span class="card-cost" title="energy cost">${'◆'.repeat(shownCost)}<em>${shownCost}</em></span>
    ${locked ? '<span class="lock">🔒</span>' : ''}
    ${breakdown ? `<span class="breakdown">${breakdown}</span>` : ''}
    ${index >= 0 && size === 'player' ? `<span class="key-hint">${index + 1}</span>` : ''}
  </button>`;
}

export function tiltMeterHTML(tilt) {
  const cells = [-3, -2, -1, 0, 1, 2, 3].map((v) =>
    `<span class="tilt-cell${v === tilt ? ' needle' : ''}${v > 0 ? ' you' : v < 0 ? ' rival' : ''}">${v > 0 ? '+' + v : v}</span>`).join('');
  const label = tilt > 0 ? `TILT +${tilt} → YOUR POWER +${tilt}` : tilt < 0 ? `TILT ${tilt} → RIVAL POWER +${-tilt}` : 'DECK LEVEL';
  return `<div class="tilt-meter"><div class="tilt-label">⚖ ${label}</div><div class="tilt-cells">${cells}</div></div>`;
}

export function hpBarHTML(label, hp, max, cls) {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hp ${cls}"><span class="hp-label">${label}</span>
    <span class="hp-track"><span class="hp-fill" style="width:${pct}%"></span></span>
    <span class="hp-num">❤ ${hp}/${max}</span></div>`;
}

// Deterministic lantern-firefly particles (fixed positions, no layout shift).
export function particlesHTML(count = 26) {
  let html = '<div class="particles" aria-hidden="true">';
  for (let i = 0; i < count; i++) {
    const x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 100, s = 3 + (i % 4) * 2, d = (i % 7) * 0.6;
    html += `<span style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-delay:${d}s"></span>`;
  }
  return html + '</div>';
}

export function fanHTML() {
  const fan = [
    { suit: 'ember', value: 12, cost: 3 }, { suit: 'wave', value: 10, cost: 3 },
    { suit: 'leaf', value: 11, cost: 3 }, { suit: 'stone', value: 9, cost: 3 },
    { suit: 'ember', value: 7, cost: 2 },
  ];
  return `<div class="fan">${fan.map((c, i) =>
    `<div class="fan-card" style="transform:rotate(${(i - 2) * 11}deg) translateY(${Math.abs(i - 2) * 14}px)">${cardHTML(c, { size: 'fan' })}</div>`).join('')}</div>`;
}

export { effectiveCost };
