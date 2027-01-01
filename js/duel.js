// The Sfida tab's data, pure: decks, battles won and their packs. Kept in game.duel (saved and backed up with the
// game; created on first use, so older games need no new GAME_VERSION). Rules in docs/modalita-sfida.md.
//
// game.duel = {
//   decks,   // [[cardId x DECK_SIZE], ...] saved decks, at most MAX_DECKS (the id says the version too: cards.js)
//   names,   // ['name' | '', ...] the decks' names, same order ('' = the default "Mazzo N")
//   sel,     // index of the deck used in battle
//   won,     // battles won so far (they are won in order: battle i is open when i <= won)
//   daily,   // 'YYYY-MM-DD' of the last daily boss pack
//   seen,    // { tab, deck, learn, redo, pvp, tie, cats }: explanations already shown ('tutorial': the old rules' one)
//   v,       // 3: decks of the "Mano di 3" (8 cards) and within DECK_POINTS points; missing in games from before
//   redo,    // true: the first battle gives its pack once more (whoever had won it with the old rules)
//   cats,    // ['filtro', ...] the catalysts bought (catalysts.js); missing until the first
//   deckCats, // [['filtro', ...], ...] those of each deck, same order as decks; missing until a deck is given some
// }
// The functions of the catalysts take the switch as their last parameter, for the tests: the app leaves the default.
import { DECK_SIZE, MAX_DECKS, BATTLE_PACKS, DECK_BAR_STEP, DECK_NAME_MAX, MAX_EXTRA, POWER_TIERS, RARITY_COST, DECK_POINTS, CATALYSTS_ON, CATALYST_SLOTS } from './appsettings.js';
import { BATTLES, BOSS } from './enemies.js';
import { STATS, STAT_MAX, baseId, copies, dustIn, addDust, FIRST_SET } from './cards.js';
import { CATALYSTS, catalystOf } from './catalysts.js';
import { nextKey } from './util.js';

export function duelOf(g) {
  g.duel ??= { decks: [], names: [], sel: 0, won: 0, daily: '', seen: {}, v: 3 };
  const d = g.duel;
  d.names ??= [];
  // A game from before the "Mano di 3": its decks of 10 lose their last 2 cards, and whoever had won the first
  // battle can win it again for a pack, with the new tutorial (docs/modalita-sfida.md).
  if (!d.v) {
    d.decks = d.decks.map(ids => ids.slice(0, DECK_SIZE));
    if (d.won) d.redo = true;
    d.v = 2;
  }
  return d;
}

/** The ids of the cards owned, each version by itself. */
export const ownedIds = g => Object.keys({ ...g.coll, ...g.alt }).map(Number).filter(id => copies(g, id) > 0);

/** How many different cards can be put together in a deck: two versions of a card count as one. */
export const deckable = g => new Set(ownedIds(g).map(baseId)).size;

/** What a deck costs: RARITY_COST of each card's rarity (an unknown card counts 0; a version costs as the normal card). */
export const deckCost = (ids, byId) => ids.reduce((s, id) => s + (RARITY_COST[byId(id)?.rarity] ?? 0), 0);

/** A deck within the points: over DECK_POINTS it cannot go into battle (the editor says so, nothing is lost). */
export const fitsPoints = (ids, byId) => deckCost(ids, byId) <= DECK_POINTS;

/** The points this deck has left: what its next card may cost. At 0 the Commons, which are free, still fit. */
export const roomFor = (ids, byId) => DECK_POINTS - deckCost(ids, byId);

/** Whether a card fits the points left by the deck `ids`: (id) => true/false. A card already in it, or another version of
 *  one (it takes its place, at the same cost), always does. The places are not looked at: a full deck has its own no. */
export function fitting(ids, byId) {
  const room = roomFor(ids, byId), mine = new Set(ids.map(baseId));
  return id => mine.has(baseId(id)) || deckCost([id], byId) <= room;
}

/** DECK_SIZE different cards, all owned, each in one version only, within DECK_POINTS points. */
export const validDeck = (g, ids, byId) =>
  ids.length === DECK_SIZE && new Set(ids.map(baseId)).size === DECK_SIZE && ids.every(id => copies(g, id) > 0)
  && fitsPoints(ids, byId);

/** The cards of a deck, rarest first; of the same rarity, in the order they were picked (the order they are saved in). */
export const byRarity = (ids, byId) => ids.map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity);

/** A deck's power: the sum of every statistic of its cards (byId: id -> card; unknown ids count 0). */
export const deckPower = (ids, byId) => ids.reduce((s, id) => s + Object.values(byId(id)?.stats || {}).reduce((a, v) => a + v, 0), 0);

/** What a deck is made of: for each statistic (in the order of STATS) how long its bar is, from 0 (none) to STAT_MAX, a step every
 *  DECK_BAR_STEP points of all its cards together. The points, not their share of the power: that made a weak deck look strong in the
 *  little it has. */
export const deckBars = (ids, byId) => STATS.map(({ id }) =>
  Math.min(STAT_MAX, Math.ceil(ids.reduce((s, c) => s + (byId(c)?.stats[id] || 0), 0) / DECK_BAR_STEP)));

/** The rarity (0 = Common … 4 = Legendary) whose colour a deck of this power takes. */
export const powerTier = n => POWER_TIERS.filter(min => n >= min).length;

/** A deck name as saved: trimmed, spaces collapsed, at most DECK_NAME_MAX characters ('' = the default name). */
export const cleanName = s => [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, DECK_NAME_MAX).join('').trim();

/* ---- catalysts ---- */
/** The catalysts bought, those this version of the app knows. */
export const ownedCatalysts = g => {
  const l = duelOf(g).cats;
  return Array.isArray(l) ? [...new Set(l)].filter(id => catalystOf(id)) : [];
};

/** Of the catalysts of a collection: { n: how many are bought, of: how many there are, spent: the share of the dust they all
 *  cost already spent on them, 0-1 }. */
export function catalystShare(g, set = FIRST_SET) {
  const all = CATALYSTS.filter(c => c.set === set), own = ownedCatalysts(g), mine = all.filter(c => own.includes(c.id));
  const cost = l => l.reduce((s, c) => s + c.price, 0);
  return { n: mine.length, of: all.length, spent: all.length ? cost(mine) / cost(all) : 0 };
}

/** Buy a catalyst, once, with the dust of its collection. Returns false if it cannot be. */
export function buyCatalyst(g, id, on = CATALYSTS_ON) {
  const c = catalystOf(id);
  if (!on || !c || ownedCatalysts(g).includes(id) || dustIn(g, c.set) < c.price) return false;
  addDust(g, -c.price, c.set);
  const d = duelOf(g);
  d.cats = [...(Array.isArray(d.cats) ? d.cats : []), id];
  return true;
}

/** Catalysts a deck can have: owned, different, at most CATALYST_SLOTS (fewer or none is fine). */
export const validCatalysts = (g, cats) =>
  cats.length <= CATALYST_SLOTS && new Set(cats).size === cats.length && cats.every(id => ownedCatalysts(g).includes(id));

/** The catalysts of deck i, as the editor starts from them: a list of its own, only what is valid (a backup can hold anything). */
export function deckCatalysts(g, i) {
  const own = ownedCatalysts(g), l = duelOf(g).deckCats?.[i];
  return Array.isArray(l) ? [...new Set(l)].filter(id => own.includes(id)).slice(0, CATALYST_SLOTS) : [];
}

/** The catalysts the player brings into battle: those of the deck used; none while the switch is off. */
export const battleCatalysts = (g, on = CATALYSTS_ON) => on ? deckCatalysts(g, duelOf(g).sel) : [];

/** One list for each deck, none where there was nothing (decks from before the catalysts). */
const alignCats = d => { d.deckCats = d.decks.map((_, i) => Array.isArray(d.deckCats?.[i]) ? d.deckCats[i] : []); };

/**
 * Save deck ids, named `name`, at index i (null = a new one), with its catalysts `cats` (null: those it had). The editor
 * keeps its own list of both until here, so leaving without saving changes neither. Returns its index, or -1 if it is
 * not valid (nothing is saved) or there is no room.
 */
export function saveDeck(g, i, ids, byId, name = '', cats = null, on = CATALYSTS_ON) {
  const d = duelOf(g);
  if (!on) cats = null;
  if (!validDeck(g, ids, byId) || (cats && !validCatalysts(g, cats))) return -1;
  const isNew = i === null || i === undefined;
  if (isNew && d.decks.length >= MAX_DECKS) return -1;
  if (cats || d.deckCats) alignCats(d);
  if (isNew) i = d.decks.push([...ids]) - 1;
  else d.decks[i] = [...ids];
  if (d.deckCats) d.deckCats[i] = cats ? [...cats] : d.deckCats[i] || [];
  d.names[i] = cleanName(name);
  d.sel = i;
  return i;
}

export function deleteDeck(g, i) {
  const d = duelOf(g);
  if (d.deckCats) { alignCats(d); d.deckCats.splice(i, 1); }
  d.decks.splice(i, 1);
  d.names.splice(i, 1);
  if (d.sel >= d.decks.length) d.sel = Math.max(0, d.decks.length - 1);
}

/**
 * Decks saved before the points (R6): each loses its dearest cards (on equal cost the last of the list) until it is
 * within DECK_POINTS. It keeps the others and stays as a deck of fewer than DECK_SIZE cards, which `validDeck` does
 * not let into battle: its owner fills it again in the editor, as a deck that is not ready. Done once (duel.v = 3),
 * at the start, when the catalogue is there (main.js): nothing else in the app speaks of decks over the points.
 * Returns true if the game has to be saved.
 */
export function fitDecks(g, byId) {
  const d = duelOf(g);
  if (d.v >= 3) return false;
  d.v = 3;
  d.decks = d.decks.map(ids => {
    const left = [...ids];
    while (!fitsPoints(left, byId)) {
      let out = 0;
      for (let i = 1; i < left.length; i++) if (deckCost([left[i]], byId) >= deckCost([left[out]], byId)) out = i;
      left.splice(out, 1);
    }
    return left;
  });
  return true;
}

/** The deck used in battle, or null (fewer than 8 cards, or over the points). */
export function battleDeck(g, byId) {
  const d = duelOf(g), ids = d.decks[d.sel];
  return ids && validDeck(g, ids, byId) ? ids : null;
}

/** Battle i can be played. */
export const isOpen = (d, i) => i <= d.won && i < BATTLES;

/** Every battle won at least once. */
export const allWon = d => d.won >= BATTLES;

/**
 * What winning battle i today would give: 'first' (first win; the first battle once more with redo), 'daily' (the
 * boss, once a day after its first win), 'done' (the boss, today's pack taken), 'none' (an earlier battle already
 * won), 'locked'.
 */
export function rewardState(d, i, dayKey) {
  if (!isOpen(d, i)) return 'locked';
  if (i === d.won || (i === 0 && d.redo)) return 'first';
  if (i !== BOSS) return 'none';
  // Or the day after: a pack taken between midnight and 4, when the day still ended at midnight, is that of the day to come.
  return d.daily === dayKey || d.daily === nextKey(dayKey) ? 'done' : 'daily';
}

/** Record a win of battle i on dayKey. Returns the extra packs given (added to game.extra). */
export function winBattle(g, i, dayKey) {
  const d = duelOf(g), r = rewardState(d, i, dayKey);
  if (r === 'first' && i === d.won) d.won++;
  else if (r === 'first') d.redo = false;
  if (r !== 'first' && r !== 'daily') return 0;
  if (i === BOSS) d.daily = dayKey;
  g.extra = Math.min(MAX_EXTRA, (g.extra || 0) + BATTLE_PACKS);
  return BATTLE_PACKS;
}
