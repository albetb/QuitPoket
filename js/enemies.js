// The computer's opponents: 10 battles of rising difficulty, the last one a boss that changes every day.
// Pure data and helpers. Names are texts: 'enemy.<id>' and 'enemy.<id>.family'. Rules in docs/modalita-sfida.md.
//
// Every deck is written by hand (card ids from data/sostanze.tsv): each enemy is a real family of substances.
// ai: how the computer plays (hand.js, cpuAttack and cpuDefend): 'rand' at random, 'high' its highest value, 'smart'
// what is hardest to beat, defending with the cheapest card that does. The battles go by how hard they really are, from a simulation
// (tools/sim-hand.mjs; a test checks it), not by the power of the deck: a sum, blind to which statistics are rare. The
// strategy goes by the place, not the enemy: 1-3 'rand', 4-6 'high', 7-9 'smart'.
// cats: its catalysts (catalysts.js), picked to help that way of playing and that deck, and to be guessed from the name:
// battles 1-4 none, 5-6 one, 7-8 two, 9 and the bosses three (the reasons and the numbers in docs/catalizzatori.md).
// Read them with catalystsOf(), which gives none while the switch is off.
// Progress is only how many battles were won (duel.won), so reordering keeps the same battles unlocked.
import { CATALYSTS_ON } from './appsettings.js';

// Decks of 8 ("Mano di 3", hand.js), each worth at most DECK_POINTS points and the bosses BOSS_POINTS (R6: a card
// costs RARITY_COST of its rarity, so the strong cards need weak ones beside them). Picked with the simulator
// (`node tools/sim-hand.mjs pick`, which tries every deck of the family within the points) so that the player's wins
// fall from one battle to the next, with a target for each: a test checks the order.
// Each enemy keeps its family of substances (docs/modalita-sfida.md). What the points changed, beyond cutting the
// dearest cards: the Aldeidi lost Ammoniaca and Diacetile (the deck is now only carbonyls of burnt sugar); the Gruppo 1
// holds five certain carcinogens and three cheap ones (styrene, catechol, quinoline); the Metalli hold
// six metals, and the other two places go to the nitrosamines of the nitrate fertiliser, from the same soil; the bosses
// keep two Legendary cards at most, with weak cards to pay for them. From the Fabbrica on, picked again for the 16 points of now
// (`node tools/sim-catalysts.mjs foes`: the wins of 16 good decks, then of the three of sim-hand).
export const ENEMIES = [
  { id: 'grill', ai: 'rand', cards: [66, 60, 106, 107, 18, 71, 2, 32] },
  { id: 'tar', ai: 'rand', cards: [19, 22, 23, 37, 44, 48, 47, 77] },
  { id: 'perfume', ai: 'rand', cards: [68, 73, 27, 3, 4, 5, 61, 99] },
  { id: 'aldehydes', ai: 'high', cards: [56, 1, 98, 41, 58, 6, 57, 4] },
  { id: 'nitro', ai: 'high', cards: [86, 85, 84, 88, 91, 92, 76, 89], cats: ['filtro'] },
  { id: 'group1', ai: 'high', cards: [21, 35, 104, 10, 103, 96, 34, 101], cats: ['latenza'] },
  { id: 'factory', ai: 'smart', cards: [105, 110, 8, 81, 40, 55, 53, 49], cats: ['soglia', 'inalazione'] },
  { id: 'metals', ai: 'smart', cards: [36, 38, 28, 96, 109, 108, 92, 91], cats: ['bioaccumulo', 'filtro'] },
  { id: 'cloud', ai: 'smart', cards: [64, 69, 63, 83, 14, 56, 82, 57], cats: ['inalazione', 'soglia', 'latenza'] },
];

// The last battle: one boss a day, in turn. Each keeps its story: Don Ciminiera the gases you breathe (carbon
// monoxide, acrolein, benzene, hydrazine, ammonia, hydrogen cyanide), Baronessa Nicotina the three tobacco alkaloids (nicotine, anabasine,
// nornicotine) and what is said to help them (ammonia, acetaldehyde),
// Lord Posacenere the heavy ash (cadmium, lead, polonium, selenium) and what burns with it (formaldehyde), the Count the slow poisons (arsenic, lead,
// mercury, cyanide), the coins of the treasure (nickel, cobalt) and the mould of the cell (aflatoxin, coumarin).
// Each is in the gold tier of the power (POWER_TIERS) and was picked against the catalysts that beat the bosses most (docs/catalizzatori.md).
export const BOSSES = [
  { id: 'chimney', ai: 'smart', cards: [33, 7, 21, 63, 14, 83, 69, 64], cats: ['combustione', 'inalazione', 'filtro'] },
  { id: 'nicotine', ai: 'smart', cards: [80, 15, 93, 29, 64, 14, 33, 1], cats: ['assuefazione', 'latenza', 'inalazione'] },
  { id: 'ashtray', ai: 'smart', cards: [31, 70, 21, 56, 81, 96, 102, 34], cats: ['filtro', 'bioaccumulo', 'combustione'] },
  { id: 'count', ai: 'smart', cards: [17, 70, 72, 79, 10, 39, 38, 64], cats: ['bioaccumulo', 'latenza', 'reazione'] },
];

/** The catalysts an enemy plays with: none while the switch is off (on: for the tests). */
export const catalystsOf = (enemy, on = CATALYSTS_ON) => on ? enemy.cats || [] : [];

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
