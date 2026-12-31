// The computer's opponents: 10 battles of rising difficulty, the last one a boss that changes every day.
// Pure data and helpers. Names are texts: 'enemy.<id>' and 'enemy.<id>.family'. Rules in docs/modalita-sfida.md.
//
// Every deck is written by hand (card ids from data/sostanze.tsv): each enemy is a real family of substances.
// ai: how the computer plays (hand.js, cpuAttack and cpuDefend): 'rand' at random, 'high' its highest value, 'smart'
// what is hardest to beat, defending with the cheapest card that does. The battles go by how hard they really are, from a simulation
// (tools/sim-hand.mjs; a test checks it), not by the power of the deck: a sum, blind to which statistics are rare. The
// strategy goes by the place, not the enemy: 1-3 'rand', 4-6 'high', 7-9 'smart'.
// Progress is only how many battles were won (duel.won), so reordering keeps the same battles unlocked.

// Decks of 8 ("Mano di 3", hand.js), picked with the simulator (tools/sim-hand.mjs) from the decks of 10 of the old
// rules: each without its two cards with the lowest total, but La Nube without Acroleina and Anabasina (so that it
// stays easier than the bosses), the Metalli without 36 and 17 (with 20 turns they had become easier than the
// Fabbrica) and the bosses without the two that made them hardest (docs/variante-mano.md).
// With the statistics of R11 three cards changed, the least that keeps the battles in order and leaves the bosses
// whole (the decks are to be redone in R6): the Fabbrica has ethylene oxide in place of toluene, which the sources
// have made weak; the Posacenere chromium in place of ethylene glycol and the Conte cadmium in place of butadiene,
// so that each boss has its three Legendary cards again (benzene is Epic now).
export const ENEMIES = [
  { id: 'grill', ai: 'rand', cards: [66, 60, 106, 107, 18, 71, 2, 32] },
  { id: 'tar', ai: 'rand', cards: [19, 22, 23, 37, 44, 48, 47, 77] },
  { id: 'perfume', ai: 'rand', cards: [68, 73, 27, 3, 4, 5, 61, 99] },
  { id: 'aldehydes', ai: 'high', cards: [56, 1, 98, 30, 58, 43, 57, 14] },
  { id: 'nitro', ai: 'high', cards: [86, 85, 84, 88, 91, 92, 76, 89] },
  { id: 'group1', ai: 'high', cards: [11, 13, 25, 35, 52, 62, 9, 21] },
  { id: 'factory', ai: 'smart', cards: [55, 94, 54, 100, 110, 111, 8, 81] },
  { id: 'metals', ai: 'smart', cards: [70, 79, 38, 72, 102, 28, 96, 109] },
  { id: 'cloud', ai: 'smart', cards: [33, 64, 55, 29, 69, 63, 108, 83] },
];

// The last battle: one boss a day, in turn (3 Legendary, 5 Epic or Rare each).
export const BOSSES = [
  { id: 'chimney', ai: 'smart', cards: [7, 21, 31, 33, 38, 63, 11, 14] },
  { id: 'nicotine', ai: 'smart', cards: [29, 80, 7, 9, 79, 64, 13, 14] },
  { id: 'ashtray', ai: 'smart', cards: [21, 29, 31, 56, 70, 81, 104, 36] },
  // The Count of Monte Cristo: slow poisons (arsenic, lead, mercury), the coins of the treasure (nickel), the mould of
  // the cell (aflatoxin). To be reviewed with the decks' limit of points (R6, docs/da-fare.md).
  { id: 'count', ai: 'smart', cards: [7, 21, 31, 17, 70, 79, 72, 10] },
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

/** The opponent of battle i (0-based) on day 'YYYY-MM-DD'. */
export const enemyOf = (i, dayKey) => i === BOSS ? BOSSES[bossOf(dayKey)] : ENEMIES[i];
