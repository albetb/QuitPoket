// The collection starts over, once (31/12/2026): new statistics and rarities, decks within points, catalysts. Pure, like
// packs.js. It is done when the player presses the button of its pop-up (ui/reset.js), which stays over everything until
// then, after a backup has been downloaded if they want one. g.reset says which reset a game has had, so a backup from
// before starts over too when it is loaded. GAME_VERSION does not change: that would start the whole game again.
import { MAX_EXTRA, WELCOME_DRY } from './appsettings.js';
import { pending, packsOpened, RESET } from './packs.js';
import { BATTLES } from './enemies.js';
import { duelOf } from './duel.js';

/** The game is from before the reset. */
export const resetDue = g => (g.reset || 0) < RESET;

/** The packs opened, given back to open again, but one for each battle won: winning it again gives it once more. */
export function packsBack(g) {
  const won = Math.min(BATTLES, Math.max(0, g.duel?.won || 0)), had = g.extra || 0;
  return Math.max(0, Math.min(MAX_EXTRA, had + packsOpened(g) - won) - had);
}

/** Nothing opened yet: there is nothing to start over, only the guarantees of the new players to give. */
export const nothingToReset = g => !packsOpened(g) && !Object.keys(g.coll).length;
export function skipReset(g) {
  g.dry = WELCOME_DRY;
  g.reset = RESET;
}

/**
 * Cards, dust, decks and battles from zero, the packs opened to open again. The timer goes on as it was, with the packs it
 * has waiting; cigarettes, average, Sundays, holidays and events taken are not touched. Returns the packs given back.
 */
export function resetGame(g) {
  const back = packsBack(g), wait = pending(g), seen = { ...g.duel?.seen };
  g.extra = (g.extra || 0) + back;
  g.earned = g.lastSeenEarned = wait;
  g.opened = g.xOpened = 0;
  Object.assign(g, { coll: {}, alt: {}, seen: {}, dust: {} });
  delete g.topGiven;     // the welcome Legendary card of before
  delete g.saleSeen;     // the alternative cards on sale (sale.js): to be earned, and told, again
  delete g.duel;
  // The explanations already read stay read, but the deck's: the points are new.
  delete seen.deck;
  duelOf(g).seen = seen;
  skipReset(g);
  return back;
}
