// The Sfida tab's data, pure: decks, battles won and their packs. Kept in game.duel (saved and backed up with the
// game; created on first use, so older games need no new GAME_VERSION). Rules in docs/modalita-sfida.md.
//
// game.duel = {
//   decks,   // [[cardId x DECK_SIZE], ...] saved decks, at most MAX_DECKS
//   names,   // ['name' | '', ...] the decks' names, same order ('' = the default "Mazzo N")
//   sel,     // index of the deck used in battle
//   won,     // battles won so far (they are won in order: battle i is open when i <= won)
//   daily,   // 'YYYY-MM-DD' of the last daily boss pack
//   seen,    // { tab, deck, tutorial, pvp, tie }: explanations already shown
// }
import { DECK_SIZE, MAX_DECKS, BATTLE_PACKS, DECK_NAME_MAX, MAX_EXTRA, POWER_TIERS, HAND_DECK } from './appsettings.js';
import { BATTLES, BOSS } from './enemies.js';

export function duelOf(g) {
  g.duel ??= { decks: [], names: [], sel: 0, won: 0, daily: '', seen: {} };
  g.duel.names ??= [];
  return g.duel;
}

/** Distinct cards owned: a deck needs DECK_SIZE. */
export const ownedIds = g => Object.keys(g.coll).filter(id => g.coll[id] > 0).map(Number);

/** DECK_SIZE different cards, all owned. */
export const validDeck = (g, ids) =>
  ids.length === DECK_SIZE && new Set(ids).size === DECK_SIZE && ids.every(id => (g.coll[id] || 0) > 0);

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

/**
 * The "Mano di 3" variant is on (docs/variante-mano.md): on trial, for whoever has a deck named "admin" (any case).
 * Then every battle against the computer is played with it; renaming or deleting the deck turns it off.
 */
export const handMode = g => duelOf(g).names.some(n => n.toLowerCase() === 'admin');

/** The cards of a deck that are played: all, or with the variant the first HAND_DECK, in the deck's order. */
export const playedCards = (ids, hand) => hand ? ids.slice(0, HAND_DECK) : ids;

/** Battle i can be played. */
export const isOpen = (d, i) => i <= d.won && i < BATTLES;

/** Every battle won at least once. */
export const allWon = d => d.won >= BATTLES;

/**
 * What winning battle i today would give: 'first' (first win), 'daily' (the boss, once a day after its first win),
 * 'done' (the boss, today's pack taken), 'none' (an earlier battle already won), 'locked'.
 */
export function rewardState(d, i, dayKey) {
  if (!isOpen(d, i)) return 'locked';
  if (i === d.won) return 'first';
  if (i !== BOSS) return 'none';
  return d.daily === dayKey ? 'done' : 'daily';
}

/** Record a win of battle i on dayKey. Returns the extra packs given (added to game.extra). */
export function winBattle(g, i, dayKey) {
  const d = duelOf(g), r = rewardState(d, i, dayKey);
  if (r === 'first') d.won++;
  if (r !== 'first' && r !== 'daily') return 0;
  if (i === BOSS) d.daily = dayKey;
  g.extra = Math.min(MAX_EXTRA, (g.extra || 0) + BATTLE_PACKS);
  return BATTLE_PACKS;
}
