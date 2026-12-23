// The computer's opponents: 10 battles of rising difficulty, the last one a boss that changes every day.
// Pure data and helpers. Names are texts: 'enemy.<id>' and 'enemy.<id>.family'. Rules in docs/modalita-sfida.md.
//
// Every deck is written by hand (card ids from data/sostanze.tsv): each enemy is a real family of substances.
// ai: how the computer picks a statistic when it attacks (battle.js, cpuPick): 'rand' among its statistics above 0,
// 'high' its highest, 'smart' the one hardest to beat. The battles go by how hard they really are, from a simulation
// (see the doc; a test checks it), not by the power of the deck: a sum, blind to which statistics are rare. The
// strategy goes by the place, not the enemy: 1-3 'rand', 4-6 'high', 7-9 'smart'.
// Progress is only how many battles were won (duel.won), so reordering keeps the same battles unlocked.

export const ENEMIES = [
  { id: 'grill', ai: 'rand', cards: [66, 95, 59, 60, 106, 107, 18, 71, 2, 32] },
  { id: 'tar', ai: 'rand', cards: [19, 22, 23, 37, 44, 48, 42, 46, 47, 77] },
  { id: 'perfume', ai: 'rand', cards: [51, 67, 68, 73, 27, 3, 4, 5, 61, 99] },
  { id: 'nitro', ai: 'high', cards: [86, 85, 84, 88, 87, 90, 91, 92, 76, 89] },
  { id: 'aldehydes', ai: 'high', cards: [56, 1, 98, 30, 41, 58, 43, 6, 57, 14] },
  { id: 'group1', ai: 'high', cards: [11, 13, 104, 25, 10, 35, 52, 62, 9, 21] },
  { id: 'factory', ai: 'smart', cards: [105, 103, 94, 54, 100, 110, 111, 8, 81, 40] },
  { id: 'metals', ai: 'smart', cards: [36, 70, 79, 38, 72, 102, 17, 28, 96, 109] },
  { id: 'cloud', ai: 'smart', cards: [33, 64, 55, 29, 7, 69, 63, 108, 83, 15] },
];

// The last battle: one boss a day, in turn (3 Legendary, 5 Epic, 2 Rare each).
export const BOSSES = [
  { id: 'chimney', ai: 'smart', cards: [7, 21, 31, 55, 33, 38, 25, 63, 11, 14] },
  { id: 'nicotine', ai: 'smart', cards: [29, 80, 7, 1, 9, 17, 79, 64, 13, 14] },
  { id: 'ashtray', ai: 'smart', cards: [21, 29, 31, 56, 36, 70, 81, 33, 104, 54] },
];

export const BATTLES = ENEMIES.length + 1;
export const BOSS = ENEMIES.length;       // index of the last battle

// Day 0 of the boss rotation: every phone on the same calendar day meets the same boss.
const EPOCH = Date.UTC(2026, 0, 1);

/** Index in BOSSES of the boss of day 'YYYY-MM-DD'. Calendar days, not hours, so summer time never shifts it. */
export function bossOf(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const days = Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000);
  return ((days % BOSSES.length) + BOSSES.length) % BOSSES.length;
}

/** The opponent of battle i (0-based) on day 'YYYY-MM-DD'; hand: with the "Mano di 3" variant (its 8-card decks). */
export const enemyOf = (i, dayKey, hand = false) =>
  i === BOSS ? (hand ? HAND_BOSSES : BOSSES)[bossOf(dayKey)] : (hand ? HAND_ENEMIES : ENEMIES)[i];

// The "Mano di 3" variant (hand.js, docs/variante-mano.md): the same enemies with 8 cards, picked with the simulator
// (tools/sim-hand.mjs cuts): each without its two cards with the lowest total, but La Nube without Acroleina and
// Anabasina (so that it stays easier than the bosses) and the bosses without the two that make them hardest (they keep
// their 3 Legendary, and 5 Epic or Rare). The battles keep the same order of difficulty, so the same strategy by
// place; a test checks it.
export const HAND_ENEMIES = [
  { id: 'grill', ai: 'rand', cards: [66, 60, 106, 107, 18, 71, 2, 32] },
  { id: 'tar', ai: 'rand', cards: [19, 22, 23, 37, 44, 48, 47, 77] },
  { id: 'perfume', ai: 'rand', cards: [68, 73, 27, 3, 4, 5, 61, 99] },
  { id: 'nitro', ai: 'high', cards: [86, 85, 84, 88, 91, 92, 76, 89] },
  { id: 'aldehydes', ai: 'high', cards: [56, 1, 98, 30, 58, 43, 57, 14] },
  { id: 'group1', ai: 'high', cards: [11, 13, 25, 35, 52, 62, 9, 21] },
  { id: 'factory', ai: 'smart', cards: [105, 94, 54, 100, 110, 111, 8, 81] },
  { id: 'metals', ai: 'smart', cards: [70, 79, 38, 72, 102, 28, 96, 109] },
  { id: 'cloud', ai: 'smart', cards: [33, 64, 55, 29, 69, 63, 108, 83] },
];
export const HAND_BOSSES = [
  { id: 'chimney', ai: 'smart', cards: [7, 21, 31, 33, 38, 63, 11, 14] },
  { id: 'nicotine', ai: 'smart', cards: [29, 80, 7, 9, 79, 64, 13, 14] },
  { id: 'ashtray', ai: 'smart', cards: [21, 29, 31, 56, 70, 81, 104, 54] },
];
