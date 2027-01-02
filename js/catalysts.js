// The catalysts (N3, docs/catalizzatori.md): the passive modifiers of a deck, at most CATALYST_SLOTS each. Pure data:
// what each one does is told by its hooks, and hand.js plays them. Numbers and prices are in appsettings.js, which also
// has the switch, CATALYSTS_ON: whoever takes the catalysts of a deck, an enemy or a QR asks it (duel.js, enemies.js, pvp.js).
//
// An effect is for its side only; a rule (rule: true) holds for both, whoever has it, and once if both have it.
// id: for ever (it is in the saves); n: its number in the QR of a battle, 1-255, for ever too; set: the collection it
// belongs to, whose dust pays for it.
//
// The hooks. x = { stat, att (the card attacks), turn (turns played), limit (turns of the game), mem (what is
// remembered of the card's side: newMem) }. A value goes through them in this order, whatever the slots: floor, plus,
// less, then 0-STAT_MAX, cap. A printed 0 never gets there: it stays 0.
//   floor(x)      the least a card of its side is worth
//   plus(x)       true: +1 to a card of its side
//   less(x)       true: -1 to a card of the other side (x is that card's)
//   cap(x)        the most a card is worth
// The comparison, on the values changed:
//   beats(v, w)   1 if v wins against w whatever the numbers, -1 if it loses, 0 if it does not say
//   near(stat)    true: its side's card with one point less ties
//   defTies       ties go to the defender
// The game:
//   legal(x)      false: no attack with that statistic
//   turns         how many the game lasts
//   swap          the attack changes side every turn
//   back          the first pot its side loses gives back the card it had put there first
// Only those of the run (relics.js) use these; x has also card (the card, null when only a value is asked), left (the cards its
// side has in all) and own (what its side brought from outside the battle: run.js battleOf). plus and less may be a number of points.
//   wake(x)       what a printed 0 is worth for its side (the only way a 0 counts)
//   immune(x)     true: the -1 of the other side do not touch its cards
//   lid(x)        the most a card of the other side is worth (x is that card's)
//   ties(x)       true: its side wins the ties
//   keep          a tie does not pass the attack, if its side attacked
//   halt(mem)     true: the other side, that has just won a turn, does not attack next (mem is the other side's)
// On the screen (hand.js lasting):
//   lasts         true: its plus asks only for the moment of the game, not for the statistic nor for who attacks, so its
//                 symbol stays lit for as long as it holds
import { CATALYST_PRICES, CATALYST_NUM as N } from './appsettings.js';
import { STATS, STAT_MAX, FIRST_SET } from './cards.js';
import { t } from './i18n.js';

export const CATALYSTS = [
  // Effects, by how hard they are to understand.
  { id: 'inalazione', n: 1, plus: x => !x.att && x.stat === 'lungs' },
  { id: 'combustione', n: 2, lasts: true, plus: x => x.turn < N.combustione },
  { id: 'bioaccumulo', n: 3, lasts: true, plus: x => x.turn >= x.limit - N.bioaccumulo },
  { id: 'filtro', n: 4, less: x => x.att && x.stat === 'cancer' },
  { id: 'soglia', n: 5, floor: x => x.att && (x.stat === 'cancer' || x.stat === 'lungs') ? N.soglia : 0 },
  { id: 'latenza', n: 6, near: stat => stat === 'cancer' },
  { id: 'reazione', n: 7, lasts: true, plus: x => x.mem.run >= N.reazione },
  { id: 'miscela', n: 8, plus: x => x.att && !x.mem.used[x.stat] },
  { id: 'residuo', n: 9, back: true },
  // Rules.
  { id: 'emivita', n: 10, rule: true, turns: N.emivita },
  { id: 'equilibrio', n: 11, rule: true, defTies: true },
  { id: 'respiro', n: 12, rule: true, swap: true },
  { id: 'saturazione', n: 13, rule: true, cap: x => x.stat === 'cancer' ? N.saturazione : STAT_MAX },
  { id: 'assuefazione', n: 14, rule: true, legal: x => x.mem.row.stat !== x.stat || x.mem.row.n < N.assuefazione },
  { id: 'ormesi', n: 15, rule: true, beats: (v, w) => v === 1 && w === STAT_MAX ? 1 : v === STAT_MAX && w === 1 ? -1 : 0 },
].map(c => ({ rule: false, set: FIRST_SET, price: CATALYST_PRICES[c.id], ...c }))
  .sort((a, b) => a.price - b.price); // the order of the list: by price, the cheapest first (equal ones as above)

const byId = new Map(CATALYSTS.map(c => [c.id, c])), byNumber = new Map(CATALYSTS.map(c => [c.n, c]));
/** The catalyst with this id, or with this number in the QR; undefined if there is none. */
export const catalystOf = id => byId.get(id);
export const catalystNo = n => byNumber.get(n);

// The effects that are not in the collection: those of the run and of its enemies (relics.js). A battle plays them, but they cannot be
// bought, put in a deck or sent in a QR: those ask catalystOf().
const more = new Map();
export const addEffects = list => { for (const c of list) more.set(c.id, { rule: false, ...c }); };
/** Any effect a battle can play, by id. */
export const effectOf = id => byId.get(id) ?? more.get(id);

/** What a game remembers of a side: turns won in a row, attacks with each statistic, its last attacks
 *  with the same statistic (row: which one and how many, whatever the other side does in between), the card of Residuo given back; turns lost in a row. */
export const newMem = () => ({ run: 0, lost: 0, used: Object.fromEntries(STATS.map(s => [s.id, 0])), row: { stat: null, n: 0 }, back: false });

/** Its name and what it does, in the language of the app. */
export const catalystName = id => t('catalyst.' + id);
export const catalystText = id => t('catalyst.' + id + '.text', { n: N[id] ?? more.get(id)?.num });
