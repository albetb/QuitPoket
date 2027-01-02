// The effects of the run ("Spedizione", run.js, docs/idea-roguelike.md), pure data: the catalysts found while playing, by rarity, and the
// powers of the enemies. None of them is in the collection. In a battle hand.js plays them by their hooks, explained in catalysts.js;
// those that change the run instead (coins, prices, offers, the fire) have no hook: run.js asks for them by id.
// Some are the ones of the collection, as they are (OLD): with decks of RUN.deck cards the others make little sense.
//
// rarity: 0-4 as the cards'; 4, Legendary, only from the bosses. num: the number in its text. run: true, it does nothing in a battle.
// age: it works after that many battles won with it (own.age, run.js battleOf). Names and texts: 'catalyst.<id>' and '.text';
// for a power of the enemies also 'cats.foe.<id>'. Symbols: ui/runart.js.
import { addEffects } from './catalysts.js';
import { total } from './hand.js';
import { EPIC, LEGEND } from './cards.js';

const good = c => c && (c.rarity === EPIC || c.rarity === LEGEND);

export const RELICS = [
  // Common: small, or good only for some cards.
  { id: 'scintilla', rarity: 0, num: 2, lasts: true, plus: x => x.turn < 2 },
  { id: 'sedimento', rarity: 0, num: 11, lasts: true, plus: x => x.turn >= 10 },
  { id: 'battito', rarity: 0, plus: x => x.att && x.stat === 'heart' },
  { id: 'vizio', rarity: 0, plus: x => x.att && x.stat === 'addict' },
  { id: 'gene', rarity: 0, plus: x => x.stat === 'repro' },
  { id: 'scorza', rarity: 0, plus: x => !x.att && x.card?.rarity === 0 },
  { id: 'spiccioli', rarity: 0, num: 4, run: true },
  { id: 'tessera', rarity: 0, num: 25, run: true },
  // Uncommon.
  { id: 'riscatto', rarity: 1, lasts: true, plus: x => x.mem.lost > 0 },
  { id: 'fiato', rarity: 1, num: 3, lasts: true, plus: x => x.left <= 3 },
  { id: 'retrogusto', rarity: 1, ties: x => !x.att },
  { id: 'brace', rarity: 1, plus: x => !x.att && !!x.card?.up?.length },
  { id: 'purezza', rarity: 1, plus: x => x.att && x.card?.rarity === 1 },
  { id: 'ruota', rarity: 1, num: 3, lasts: true, plus: x => x.turn % 3 === 2 },
  { id: 'setaccio', rarity: 1, run: true },
  { id: 'doppiofondo', rarity: 1, num: 3, run: true },
  { id: 'interessi', rarity: 1, num: 10, run: true },
  // Rare.
  { id: 'testardo', rarity: 2, keep: true },
  { id: 'antidoto', rarity: 2, immune: () => true },
  { id: 'risveglio', rarity: 2, num: 2, wake: x => x.att ? 0 : 2 },
  { id: 'concentrato', rarity: 2, plus: x => !!x.card?.up?.includes(x.stat) },
  { id: 'reagente', rarity: 2, num: 6, plus: x => x.att && x.own?.cats >= 6 },
  { id: 'stagionatura', rarity: 2, num: 4, age: 4, plus: x => !x.att && x.own?.age.stagionatura >= 4 },
  { id: 'mantice', rarity: 2, run: true },
  // Epic.
  { id: 'vita', rarity: 3, run: true },
  { id: 'insegna', rarity: 3, plus: x => good(x.card) && x.card.up?.length > 0 },
  { id: 'corrosione', rarity: 3, num: 7, less: x => x.turn >= 6 },
  { id: 'tuttofare', rarity: 3, num: 3, plus: x => x.card && Object.values(x.card.stats).filter(v => v > 0).length >= 3 },
  { id: 'tiratura', rarity: 3, run: true },
  { id: 'alchimia', rarity: 3, run: true },
  // Legendary: weaker than the best powers of the enemies, or nobody would lose any more.
  { id: 'corazza', rarity: 4, plus: x => !x.att },
  { id: 'freno', rarity: 4, num: 2, less: x => x.mem.run >= 2 },
  { id: 'miccia', rarity: 4, num: 3, lasts: true, plus: x => x.turn < 3 },
  { id: 'clone', rarity: 4, run: true },
  { id: 'filosofale', rarity: 4, num: 3, wake: x => x.att ? 0 : 3 },
  { id: 'nobilta', rarity: 4, plus: x => x.att && good(x.card) },
  { id: 'spegnimento', rarity: 4, run: true },
];

/** Those of the collection that the player can find here too, each with a rarity. */
export const OLD = { inalazione: 0, soglia: 0, latenza: 0, filtro: 1, residuo: 1, miscela: 2, reazione: 2 };

/** The powers only the enemies have. main: a boss's own. */
export const POWERS = [
  { id: 'veleno', num: 5, less: x => x.turn >= 4 },
  { id: 'furia', plus: x => x.att },
  // The bosses' own.
  { id: 'vampata', main: true, num: 3, lasts: true, plus: x => x.turn < 3 ? 2 : 0 },
  { id: 'scorta', main: true, num: 6, run: true },
  { id: 'abitudine', main: true, less: x => x.att && x.mem.used[x.stat] > 0 },
  { id: 'laccio', main: true, num: 2, halt: m => m.run % 2 === 0 },
  { id: 'valanga', main: true, num: 3, lasts: true, plus: x => Math.min(3, x.mem.run) },
  { id: 'ruggine', main: true, less: x => !!x.card?.up?.length },
  { id: 'tetto', main: true, num: 4, lid: () => 4 },
  { id: 'ladro', main: true, ties: () => true },
];

addEffects([...RELICS, ...POWERS]);

const own = new Map(RELICS.map(c => [c.id, c]));
/** The rarity of a catalyst of the run; undefined for what is not one. */
export const rarityOf = id => own.get(id)?.rarity ?? OLD[id];
/** Every catalyst the player can find, by rarity. */
export const ALL = [...Object.keys(OLD), ...own.keys()];
/** What changes the run and not the battle: its symbol is not shown there. */
export const onlyRun = id => !!(own.get(id) ?? POWERS.find(p => p.id === id))?.run;
/** After how many battles won with it a catalyst works; 0: at once. */
export const ageOf = id => own.get(id)?.age || 0;
/** The strongest of some cards: the highest total, the rarest if equal. */
export const strongest = cards => cards.reduce((a, c) => (total(c) - total(a) || c.rarity - a.rarity) > 0 ? c : a);
