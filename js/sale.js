// What can be made with dust beyond the missing cards: once a collection is finished, its alternative cards; once it has
// all of those too, its secret card. Pure. Each collection (set) by itself: its cards, its catalysts, its dust.
// Nothing on the screen says so before it is true (ui/album.js, ui/odds.js, ui/sale.js).
import { CATALYSTS_ON } from './appsettings.js';
import { ALT, SECRET, VERSION, FIRST_SET, setOf, baseId, copies, otherVersions } from './cards.js';
import { catalystShare } from './duel.js';

const altsLeft = (g, catalog, set) => otherVersions(catalog).some(c => c.ver === ALT && setOf(c) === set && !copies(g, c.id));

/**
 * The highest version of the cards of `set` that can be made: 0 (only the missing normal cards), ALT (every normal card
 * of the collection found and every catalyst of it bought) or SECRET (every alternative card of it, too).
 */
export function saleLevel(g, catalog, set = FIRST_SET, on = CATALYSTS_ON) {
  const cards = catalog.filter(c => setOf(c) === set);
  if (!cards.length || cards.some(c => !copies(g, c.id))) return 0;
  if (on) { const { n, of } = catalystShare(g, set); if (n < of) return 0; }
  return altsLeft(g, catalog, set) ? ALT : SECRET;
}

/** What the button over `card` makes: the card, if missing; over one you have, its next version, if it can be made and is
 *  missing (the alternative over the normal one, the secret over the alternative one); otherwise null. */
export function offerOn(g, catalog, card, on = CATALYSTS_ON) {
  if (!copies(g, card.id)) return card.ver ? null : card;
  const ver = (card.ver || 0) + 1, next = otherVersions(catalog).find(c => c.id === baseId(card.id) + ver * VERSION);
  return next && !copies(g, next.id) && ver <= saleLevel(g, catalog, setOf(card), on) ? next : null;
}

/** The collection whose alternative cards can now be made and whose pop-up has not been shown, or null. */
export const saleNews = (g, catalog, on = CATALYSTS_ON) =>
  [...new Set(catalog.map(setOf))].find(set => !g.saleSeen?.[set] && saleLevel(g, catalog, set, on) === ALT) ?? null;
export const markSale = (g, set) => { g.saleSeen = { ...g.saleSeen, [set]: true }; };
