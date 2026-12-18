# 🌙 MOONFERRY TILT — heavy cards tilt the ferry: 48 cards · 4 suits · 12 charms · 9 crossings

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zaww-rz/makefun-moonferry-dec18/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zaww-rz/makefun-moonferry-dec18/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

![MOONFERRY TILT cover](screenshots/1-cover.jpg)

**HEAVY CARDS TILT THE FERRY.** You duel a rival ferryman across a moonlit
river. The rival's next card glows face-up — every trick is a counter-pick
decision. Slam a heavy card (9–12) and the whole deck physically tilts
toward you, powering your next trick. Draft charms, chain streaks, and
survive all 9 crossings before the ferry capsizes.

## How to play

- 🃏 **Beat the glowing rival card.** Its intent is face-up (`RIVAL WILL PLAY ↓`),
  so pick the counter: higher value, a winning suit, or a combo.
- 🔥🍀🪨🌊 **Suit cycle:** Ember > Leaf > Stone > Wave > Ember — winning suit
  adds **+4 power**. Same suit as your last card: **+2 STREAK**. Exactly one
  value higher: **+3 SEQUENCE**. Power breakdown is printed on the card,
  e.g. `9 +4 SUIT +2 TILT = 15`.
- ⚖ **Heavy cards (9–12) tilt the ferry** one step toward their player
  (meter −3…+3, deck visibly rotates, lanterns swing). Favourable tilt adds
  that much power to your next trick — and the rival tilts it back.
- 🏮 **Lantern energy:** cards cost 1–3, you regen +2 per trick (max 5).
  Unaffordable cards dim and lock.
- ❤ **Damage:** trick winner deals power difference + 2 (min 2); a tie
  singes both for 1. Both captains start at 24 HP.
- ✨ **Draft 1 of 3 charms every 3 tricks** — 12 charms (Iron Keel, Ballast,
  Heavy Anchor, Underdog Lantern…) with real, stacking modifiers.
- ⛴️ **9 crossings**, rival HP 24 → 56, cumulative score. Clear a crossing
  to sail on; hit 0 HP and **THE FERRY CAPSIZED**.

**Controls:** click a card · keys `1`–`5` · `←`/`→` + `Enter` · `R` restart.
Desktop browser, fully offline, no assets, procedural WebAudio sound.

## Every number, proven

| Claim | Proof |
|---|---|
| 48 cards | `buildDeck()` = 4 suits × values 1–12, all ids unique — `test.mjs` |
| 4 suits | Ember 🔥▲, Wave 🌊●, Leaf 🍀◆, Stone 🪨■ (colour **and** shape) |
| 12 charms | `CHARMS` pool; test applies each one and asserts a real effect |
| 9 crossings | `CROSSINGS = 9`, rival HP `24 + (n−1)×4` → 56 |
| Tilt −3…+3 | `tiltAfterPlay` clamps; heavy-only, signed by side — tested |
| Damage = diff + 2 | `resolveTrick`, min 2, tie = 1/1 — tested |
| Deterministic shots | seeded RNG (mulberry32); `?shot=cover\|title\|win\|loss` |

Run the proof: `node test.mjs` (17 checks, Node standard library only).

## Run it

```bash
# play in a browser (any static server, or open the file directly)
python3 -m http.server 8080 --directory game   # → http://localhost:8080

node test.mjs                                   # rules test suite
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the make.fun dossier
```

Screenshot staging: `game/index.html?shot=cover`, `?shot=title`,
`?shot=win`, `?shot=loss` (fixed seed, deterministic).

## Layout

```
game/index.html        entry page
game/style.css         night-ferry deck, tilting board, cards, screens
game/src/cards.js      suits, 48-card deck, 12 charms, seeded RNG
game/src/logic.js      pure rules: power, tilt, damage, draft (Node-tested)
game/src/ai.js         rival intent choice + onboarding recommendation
game/src/render.js     card / HUD / tilt-meter / particle rendering
game/src/audio.js      procedural WebAudio sfx
game/src/main.js       state, input, trick flow, ?shot= staging
test.mjs               17 assertions proving every title number
main.ts + vendor/      make.fun starter kit (dossier builder)
screenshots/           1-cover · 2-title · 3-win · 4-loss (1280×720)
```

## License

MIT © 2026 zaww-rz — see [LICENSE](LICENSE).
