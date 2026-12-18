// MOONFERRY TILT — state, input, trick flow and ?shot= staging.
import { buildDeck, shuffle, seededRng, charmById, isHeavy, CROSSINGS } from './cards.js';
import { defaultMods, computePower, resolveTrick, tiltAfterPlay, draftChoices,
  applyCharm, effectiveCost, rivalHpForCrossing, crossingScoreBonus } from './logic.js';
import { chooseIntent, recommendCard } from './ai.js';
import { cardHTML, tiltMeterHTML, hpBarHTML, particlesHTML, fanHTML, pips } from './render.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const shot = new URLSearchParams(location.search).get('shot');
let rng = seededRng(20261218);
let S = null;

function freshState() {
  return {
    screen: 'title', hp: 24, maxHp: 24, rivalHp: 24, rivalMaxHp: 24,
    score: 0, tilt: 0, trick: 0, crossing: 1, energy: 3,
    deck: [], discard: [], hand: [], rivalHand: [], intentIndex: -1,
    centerPlayer: null, centerRival: null, playerBreakdown: '', rivalBreakdown: '',
    lastCard: null, mods: defaultMods(), charms: [], draft: [],
    message: '', resolving: false, selected: 0, showRec: false, floaters: [],
  };
}

function draw(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    if (!S.deck.length) { S.deck = shuffle(S.discard, rng); S.discard = []; }
    if (S.deck.length) out.push(S.deck.pop());
  }
  return out;
}

function startRun() {
  const keepScreen = 'play';
  S = freshState(); S.screen = keepScreen;
  rng = seededRng((Date.now() % 2147483647) || 7);
  startCrossing(1, true);
}

function startCrossing(crossing, fresh = false) {
  S.crossing = crossing;
  S.rivalMaxHp = rivalHpForCrossing(crossing);
  S.rivalHp = S.rivalMaxHp;
  if (!fresh) S.hp = Math.min(S.maxHp, S.hp + 8);
  S.tilt = 0; S.trick = 0; S.energy = Math.max(3, S.mods.energyRegen + 1);
  S.deck = shuffle(buildDeck(), rng); S.discard = [];
  S.hand = draw(5); S.rivalHand = draw(5);
  S.lastCard = null; S.centerPlayer = null; S.centerRival = null;
  S.screen = 'play'; S.resolving = false;
  beginTrick(`⛴️ CROSSING ${crossing} of ${CROSSINGS} — beat the glowing rival card!`);
}

function beginTrick(message) {
  S.intentIndex = chooseIntent(S.rivalHand,
    { tilt: S.tilt, crossing: S.crossing, playerLast: S.lastCard }, rng);
  // Lantern flare: never soft-lock with an unaffordable hand.
  const costs = S.hand.map((c) => effectiveCost(c, S.mods));
  if (Math.min(...costs) > S.energy) S.energy = Math.min(...costs);
  S.showRec = S.trick === 0 && S.crossing === 1;
  S.message = message;
  render();
}

function intentCard() { return S.rivalHand[S.intentIndex] || null; }

function powerFor(card, side) {
  return computePower({ card, foeCard: side === 'player' ? intentCard() : null,
    tilt: S.tilt, side, lastCard: S.lastCard, mods: S.mods });
}

function recommendedIndex() {
  return recommendCard(S.hand, intentCard(), (card) =>
    effectiveCost(card, S.mods) <= S.energy ? powerFor(card, 'player').total : null);
}

function playCard(index) {
  if (S.screen !== 'play' || S.resolving) return;
  const card = S.hand[index]; if (!card) return;
  const cost = effectiveCost(card, S.mods);
  if (cost > S.energy) { sfx.denied(); S.message = `🔒 Not enough lantern energy — that card costs ${cost}.`; render(); return; }
  S.resolving = true;
  const rival = intentCard();
  const pPow = powerFor(card, 'player');
  const rPow = computePower({ card: rival, foeCard: card, tilt: S.tilt, side: 'rival', mods: S.mods });
  const result = resolveTrick(pPow.total, rPow.total, S.mods);
  S.energy -= cost;
  S.centerPlayer = card; S.centerRival = rival;
  S.playerBreakdown = pPow.label; S.rivalBreakdown = rPow.label;
  S.hand.splice(index, 1); S.rivalHand.splice(S.intentIndex, 1); S.intentIndex = -1;
  S.discard.push(card, rival);
  S.rivalHp -= result.damageToRival; S.hp -= result.damageToPlayer;
  if (result.winner === 'player') {
    S.score += 50 + (pPow.total - rPow.total) * 10;
    if (S.mods.healOnWin) S.hp = Math.min(S.maxHp, S.hp + S.mods.healOnWin);
    S.message = `💥 You win the trick ${pPow.total}–${rPow.total}! Rival takes ${result.damageToRival} damage.`;
    S.floaters = [{ text: `-${result.damageToRival}`, cls: '', left: '63%', top: '30%' }];
    sfx.win();
  } else if (result.winner === 'rival') {
    S.message = `🌊 Rival wins ${rPow.total}–${pPow.total}. You take ${result.damageToPlayer} damage.`;
    S.floaters = [{ text: `-${result.damageToPlayer}`, cls: '', left: '33%', top: '30%' }];
    sfx.lose();
  } else {
    S.message = `⚖️ Tie ${pPow.total}–${rPow.total}! The deck singes you both for 1.`;
    S.floaters = [{ text: '-1', cls: '', left: '33%', top: '30%' }, { text: '-1', cls: '', left: '63%', top: '30%' }];
    sfx.click();
  }
  // Heavy cards slam the deck AFTER the trick: tilt powers the NEXT one.
  const before = S.tilt;
  S.tilt = tiltAfterPlay(S.tilt, rival, 'rival', S.mods);
  S.tilt = tiltAfterPlay(S.tilt, card, 'player', S.mods);
  if ((isHeavy(card) || isHeavy(rival)) && S.tilt !== before) {
    S.message += ` ⚖ Heavy card! Deck tilts to ${S.tilt > 0 ? '+' : ''}${S.tilt}.`;
    sfx.heavy();
  } else sfx.play();
  S.lastCard = card; S.trick += 1; S.showRec = false;
  render(true);
  setTimeout(afterTrick, 1350);
}

function afterTrick() {
  S.floaters = [];
  if (S.rivalHp <= 0) {
    S.score += crossingScoreBonus(S.hp); S.screen = 'win'; sfx.win(); render(); return;
  }
  if (S.hp <= 0) { S.screen = 'loss'; sfx.lose(); render(); return; }
  S.hand.push(...draw(1)); S.rivalHand.push(...draw(1));
  S.energy = Math.min(S.mods.maxEnergy, S.energy + S.mods.energyRegen);
  S.centerPlayer = null; S.centerRival = null; S.resolving = false;
  if (S.trick % 3 === 0) {
    S.draft = draftChoices(rng, S.charms); S.screen = 'draft'; sfx.draft(); render(); return;
  }
  beginTrick(S.tilt > 0 ? `⚖ Deck leans your way: +${S.tilt} power this trick — press it!`
    : S.tilt < 0 ? `⚖ Deck leans rival-ward: rival +${-S.tilt} power — play heavy to tilt it back!`
    : '🃏 Beat the glowing rival card!');
}

function pickCharm(id) {
  const { mods, instant } = applyCharm(S.mods, id);
  S.mods = mods; S.charms.push(id);
  if (instant.heal) S.hp = Math.min(S.maxHp, S.hp + instant.heal);
  if (instant.refillEnergy) S.energy = S.mods.maxEnergy;
  S.screen = 'play'; sfx.draft();
  beginTrick(`${charmById(id).icon} ${charmById(id).name} aboard! Beat the glowing rival card!`);
}

/* ---------------- rendering ---------------- */
function boardHTML() {
  const rec = S.showRec ? recommendedIndex() : -1;
  const rivalCards = S.rivalHand.map((c, i) =>
    cardHTML(c, { size: 'rival', intent: i === S.intentIndex })).join('');
  const playerCards = S.hand.map((c, i) => {
    const cost = effectiveCost(c, S.mods);
    return cardHTML(c, { size: 'player', index: i, cost, locked: cost > S.energy,
      recommended: i === rec, selected: i === S.selected });
  }).join('');
  const center = (card, breakdown, who) => `<div class="center-slot"><div class="who">${who}</div>${
    card ? cardHTML(card, { size: 'center', breakdown }) : '<div class="empty-slot">🃏</div>'}</div>`;
  return `
  <div class="moon">🌕</div><div class="lantern left">🏮</div><div class="lantern right">🏮</div>
  ${particlesHTML()}
  <div class="board" id="board" style="transform:rotate(${(S.tilt * 1.15).toFixed(2)}deg) scale(.962)">
    <div class="deck-planks"></div>
    <header class="hud">
      <div class="brand">🌙 MOONFERRY TILT<small>48 CARDS · 4 SUITS · 12 CHARMS · 9 CROSSINGS</small></div>
      <div class="hud-stats">
        <span class="chip">⛴️ CROSSING ${S.crossing}/${CROSSINGS}</span>
        <span class="chip">🃏 TRICK ${S.trick + 1}</span>
        <span class="chip score">⭐ SCORE ${S.score}</span>
      </div>
    </header>
    <div class="banner">⚖ HEAVY CARDS TILT THE FERRY ⚖</div>
    <section class="row" style="margin-top:32px">
      <div class="side-col">${hpBarHTML('☠️ RIVAL', Math.max(0, S.rivalHp), S.rivalMaxHp, 'rival')}
        <div class="row-label">RIVAL HAND — face up, no secrets</div></div>
      ${rivalCards}
      <div class="side-col">${tiltMeterHTML(S.tilt)}</div>
    </section>
    <section class="center-zone">
      <div class="side-col">
        <div class="energy">🏮 ENERGY ${S.energy}/${S.mods.maxEnergy}<br>${pips(S.energy, S.mods.maxEnergy)}</div>
        <div class="charms-owned">${S.charms.map((id) => charmById(id).icon).join(' ') || '✨ draft a charm every 3 tricks'}</div>
      </div>
      ${center(S.centerPlayer, S.playerBreakdown, 'YOU')}
      <div class="versus">VS</div>
      ${center(S.centerRival, S.rivalBreakdown, 'RIVAL')}
      <div class="side-col">${hpBarHTML('🧑 YOU', Math.max(0, S.hp), S.maxHp, '')}
        <div class="row-label">Win = damage · heavy 9–12 tilts</div></div>
    </section>
    <div class="message">${S.showRec ? '<span class="arrow">⬇</span> PLAY A CARD — beat the glowing rival!' : S.message}</div>
    <section class="row" style="margin-top:10px">${playerCards}</section>
    <footer class="footer">
      <span class="suit-cycle">SUITS: <b style="background:#ff5a3c">🔥 Ember</b> &gt; <b style="background:#2fd35f">🍀 Leaf</b> &gt; <b style="background:#b78cff">🪨 Stone</b> &gt; <b style="background:#2ea8ff">🌊 Wave</b> &gt; <b style="background:#ff5a3c">🔥</b> (+4 power)</span>
      <span>Click / 1–5 / ←→ + Enter · R restart · same suit +2 STREAK · next value +3 SEQUENCE</span>
    </footer>
    ${S.floaters.map((f) => `<span class="floater ${f.cls}" style="left:${f.left};top:${f.top}">${f.text}</span>`).join('')}
  </div>
  ${S.screen === 'draft' ? draftHTML() : ''}`;
}

function draftHTML() {
  return `<div class="draft-overlay"><div class="draft-title">✨ DRAFT A CHARM — pick 1 of 3 ✨</div>
    <div class="draft-row">${S.draft.map((c, i) => `
      <button type="button" class="charm" data-charm="${c.id}">
        <span class="charm-icon">${c.icon}</span><span class="charm-name">${i + 1}. ${c.name}</span>
        <span class="charm-text">${c.text}</span></button>`).join('')}</div>
    <div class="controls-line">Click a charm or press 1–3 · 12 charms in the pool, effects stack</div></div>`;
}

function titleHTML() {
  return `<div class="moon">🌕</div><div class="lantern left">🏮</div><div class="lantern right">🏮</div>
  ${particlesHTML(30)}
  <section class="screen">
    <h1 class="game-title">MOONFERRY<br><span class="tilt-word">TILT</span></h1>
    <p class="tagline">⚖ <b>HEAVY CARDS TILT THE FERRY</b> — and the tilt powers your next trick ⚖</p>
    ${fanHTML()}
    <div class="how">
      <div>🃏 <b>Beat the glowing rival card</b> — its intent is face-up. Counter it!</div>
      <div>⚖ <b>Heavy 9–12 tilts the deck</b> toward you: +power next trick.</div>
      <div>✨ <b>Draft 1 of 3 charms</b> every 3 tricks · survive <b>9 crossings</b>.</div>
    </div>
    <button type="button" class="big-btn" data-action="play">▶ PLAY</button>
    <p class="controls-line">48 cards · 4 suits · 12 charms · 9 crossings — click / keys 1–5 / ←→ + Enter · R restart</p>
  </section>`;
}

function endHTML(won) {
  const final = S.crossing >= CROSSINGS;
  return `<div class="moon">🌕</div>${particlesHTML(30)}
  <section class="screen">
    <div style="font-size:84px">${won ? '⛴️🌕✨' : '🌊⛴️💦'}</div>
    <h1 class="end-title ${won ? 'win' : 'loss'}">${won ? (final ? 'ALL 9 CROSSINGS<br>CLEARED!' : 'CROSSING<br>CLEARED!') : 'THE FERRY<br>CAPSIZED'}</h1>
    <p class="end-score">⭐ SCORE ${S.score}</p>
    <p class="end-sub">${won ? `Crossing ${S.crossing} of ${CROSSINGS} done · ❤ ${Math.max(0, S.hp)} HP left · ${S.charms.length} charms aboard`
      : `You sank on crossing ${S.crossing} of ${CROSSINGS} · rival had ${Math.max(0, S.rivalHp)} HP left — play heavy earlier!`}</p>
    <button type="button" class="big-btn" data-action="${won && !final ? 'next' : 'play'}">${won && !final ? `▶ CROSSING ${S.crossing + 1}` : '↻ PLAY AGAIN'}</button>
    <p class="controls-line">Press Enter · R restarts the whole voyage</p>
  </section>`;
}

function render(shake = false) {
  app.innerHTML = S.screen === 'title' ? titleHTML()
    : S.screen === 'win' ? endHTML(true)
    : S.screen === 'loss' ? endHTML(false)
    : boardHTML();
  if (shake) document.getElementById('board')?.classList.add('shake');
}

/* ---------------- deterministic ?shot= staging ---------------- */
function stageShot(name) {
  S = freshState(); rng = seededRng(20261218);
  const card = (suit, value) => ({ id: `${suit}-${value}`, suit, value, cost: Math.ceil(value / 4) });
  if (name === 'cover') {
    Object.assign(S, { screen: 'play', hp: 18, rivalHp: 14, rivalMaxHp: 32, score: 1240,
      tilt: 2, trick: 6, crossing: 3, energy: 4, resolving: true, showRec: true,
      charms: ['iron-keel', 'underdog-lantern'],
      hand: [card('leaf', 11), card('wave', 9), card('stone', 6), card('ember', 4), card('wave', 2)],
      rivalHand: [card('stone', 8), card('wave', 12), card('ember', 5), card('leaf', 10), card('stone', 3)],
      intentIndex: 0,
      centerPlayer: card('ember', 9), centerRival: card('leaf', 7),
      playerBreakdown: '9 +4 SUIT +2 TILT = 15', rivalBreakdown: '7 = 7',
      message: '💥 Heavy Ember slams the deck your way — +2 power next trick!' });
  } else if (name === 'win') {
    Object.assign(S, { screen: 'win', hp: 16, rivalHp: 0, score: 2840, crossing: 3, charms: ['iron-keel', 'ballast'] });
  } else if (name === 'loss') {
    Object.assign(S, { screen: 'loss', hp: 0, rivalHp: 9, score: 960, crossing: 2 });
  } else { S.screen = 'title'; }
  render();
}

/* ---------------- input ---------------- */
app.addEventListener('click', (e) => {
  const charmBtn = e.target.closest('[data-charm]');
  if (charmBtn) { pickCharm(charmBtn.dataset.charm); return; }
  const actionBtn = e.target.closest('[data-action]');
  if (actionBtn) {
    if (actionBtn.dataset.action === 'next') startCrossing(S.crossing + 1);
    else startRun();
    return;
  }
  const cardBtn = e.target.closest('button.card.player');
  if (cardBtn) playCard(Number(cardBtn.dataset.index));
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') { startRun(); return; }
  if (S.screen === 'title' || S.screen === 'win' || S.screen === 'loss') {
    if (e.key === 'Enter' || e.key === ' ') {
      if (S.screen === 'win' && S.crossing < CROSSINGS) startCrossing(S.crossing + 1);
      else startRun();
    }
    return;
  }
  if (S.screen === 'draft') {
    const i = Number(e.key) - 1;
    if (S.draft[i]) pickCharm(S.draft[i].id);
    return;
  }
  if (e.key >= '1' && e.key <= '5') playCard(Number(e.key) - 1);
  else if (e.key === 'ArrowLeft') { S.selected = (S.selected + S.hand.length - 1) % S.hand.length; render(); }
  else if (e.key === 'ArrowRight') { S.selected = (S.selected + 1) % S.hand.length; render(); }
  else if (e.key === 'Enter') playCard(S.selected);
});

window.__gameState = () => ({ screen: S.screen, hp: S.hp, rivalHp: S.rivalHp, score: S.score,
  tilt: S.tilt, trick: S.trick, crossing: S.crossing, energy: S.energy,
  hand: S.hand.map((c) => c.id) });

if (shot) stageShot(shot);
else { S = freshState(); render(); }
