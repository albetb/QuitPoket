// The shared pieces of the card battle, pure: seeded random numbers, the shuffle, the statistics a card can attack with,
// and the odds the 'smart' computer plays by. The rules are in hand.js (the "Mano di 3", docs/variante-mano.md).
import { STATS, STAT_MAX } from './cards.js';

const IDS = STATS.map(s => s.id);

/** Seeded random numbers in [0, 1) (mulberry32): the same seed gives the same sequence. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy (Fisher-Yates). */
export function shuffle(a, rnd) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The statistics the attacker can pick: those above 0, or cancer alone on a card with none. */
export function options(card) {
  const o = IDS.filter(k => (card.stats[k] || 0) > 0);
  return o.length ? o : ['cancer'];
}

/**
 * For the 'smart' computer: odds[stat][v] = share of the catalogue that value v of stat beats.
 * A 3 in heart beats most cards (almost all have 0), a 3 in cancer far fewer.
 */
export function winOdds(catalog) {
  const odds = {};
  for (const k of IDS) {
    odds[k] = Array.from({ length: STAT_MAX + 1 }, (_, v) => catalog.filter(c => (c.stats[k] || 0) < v).length / catalog.length);
  }
  return odds;
}
