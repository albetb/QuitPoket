// The Sfida tab's data, pure: decks, battles won and their packs. Kept in game.duel (saved and backed up with the
// game; created on first use, so older games need no new GAME_VERSION). Rules in docs/modalita-sfida.md.
//
// game.duel = {
//   decks,   // [[cardId x DECK_SIZE], ...] saved decks, at most MAX_DECKS (the id says the version too: cards.js)
//   names,   // ['name' | '', ...] the decks' names, same order ('' = the default "Mazzo N")
//   sel,     // index of the deck used in battle
//   won,     // battles won so far (they are won in order: battle i is open when i <= won)
//   daily,   // 'YYYY-MM-DD' of the last daily boss pack
//   seen,    // { tab, deck, learn, redo, pvp, tie }: explanations already shown ('tutorial': the old rules' one)
//   v,       // 2: the decks are of the "Mano di 3" (8 cards); missing in games from before
//   redo,    // true: the first battle gives its pack once more (whoever had won it with the old rules)
// }
import { DECK_SIZE, MAX_DECKS, BATTLE_PACKS, DECK_NAME_MAX, MAX_EXTRA, POWER_TIERS } from './appsettings.js';
import { BATTLES, BOSS } from './enemies.js';
import { baseId, copies } from './cards.js';
import { nextKey } from './util.js';

export function duelOf(g) {
  g.duel ??= { decks: [], names: [], sel: 0, won: 0, daily: '', seen: {}, v: 2 };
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

/** DECK_SIZE different cards, all owned, each in one version only. */
export const validDeck = (g, ids) =>
  ids.length === DECK_SIZE && new Set(ids.map(baseId)).size === DECK_SIZE && ids.every(id => copies(g, id) > 0);

/** A deck's power: the sum of every statistic of its cards (byId: id -> card; unknown ids count 0). */
export const deckPower = (ids, byId) => ids.reduce((s, id) => s + Object.values(byId(id)?.stats || {}).reduce((a, v) => a + v, 0), 0);

/** The rarity (0 = Common … 4 = Legendary) whose colour a deck of this power takes. */
export const powerTier = n => POWER_TIERS.filter(min => n >= min).length;

/** A deck name as saved: trimmed, spaces collapsed, at most DECK_NAME_MAX characters ('' = the default name). */
export const cleanName = s => [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, DECK_NAME_MAX).join('').trim();

/**
 * Save deck ids, named `name`, at index i (null = a new one). Returns its index, or -1 if it is not valid or there is
 * no room.
 */
export function saveDeck(g, i, ids, name = '') {
  const d = duelOf(g);
  if (!validDeck(g, ids)) return -1;
  if (i === null || i === undefined) {
    if (d.decks.length >= MAX_DECKS) return -1;
    i = d.decks.push([...ids]) - 1;
  } else d.decks[i] = [...ids];
  d.names[i] = cleanName(name);
  d.sel = i;
  return i;
}

export function deleteDeck(g, i) {
  const d = duelOf(g);
  d.decks.splice(i, 1);
  d.names.splice(i, 1);
  if (d.sel >= d.decks.length) d.sel = Math.max(0, d.decks.length - 1);
}

/** The deck used in battle, or null. */
export function battleDeck(g) {
  const d = duelOf(g), ids = d.decks[d.sel];
  return ids && validDeck(g, ids) ? ids : null;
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
