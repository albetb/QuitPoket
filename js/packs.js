// Pack timer engine. Pure: it works on a `game` object and a context, so it can be tested in Node.
//
// Rules (see "Tracker collezione di carte.md"):
//  - without smoking a pack arrives every BASE_H hours (4 a day);
//  - each cigarette pushes the timer back by DAY_PENALTY_H / average (12 h / average);
//  - a past day with nothing recorded costs DAY_PENALTY_H, refunded if marked smoke-free
//    or replaced by the real count;
//  - penalties are charged when they are recorded, never rewrite the past, and can leave
//    the timer in debt (progress below zero);
//  - at most MAX_PENDING packs wait unopened: the clock stops, but penalties still add debt;
//  - packs already earned are never taken back.
//
// game = {
//   v, start, last,      // version, game start and last tick (ms)
//   prog,                // hours of progress toward the next pack (can be negative)
//   earned, opened,      // packs earned / opened since the start
//   charged,             // {'YYYY-MM-DD': {n, est}} what each day has been charged so far
//   dust, coll,          // dust balance, {cardId: copies owned}
//   seen,                // {cardId: 0} cards obtained and not yet looked at
//   topGiven,            // the welcome top-rarity card has been given
//   lastSeenEarned,      // `earned` the last time the packs tab was shown
// }
// ctx = { charge(dayKey, nowMs) -> {n, est}, media }

import { HOUR, key, nextKey, nextMidnight } from './util.js';

export const BASE_H = 6;
export const MAX_PENDING = 4;
export const DAY_PENALTY_H = 12;
export const WELCOME_PACKS = 5;   // can exceed MAX_PENDING: the clock waits until fewer than 4 are left
export const GAME_VERSION = 2;

export const pending = g => g.earned - g.opened;
export const penaltyPerCig = media => DAY_PENALTY_H / Math.max(1, media);

const hoursOf = (c, media) => c.est ? DAY_PENALTY_H : c.n * penaltyPerCig(media);
const same = (a, b) => a.n === b.n && !!a.est === !!b.est;

export function newGame(now, ctx) {
  const g = {
    v: GAME_VERSION, start: now, last: now, prog: 0,
    earned: WELCOME_PACKS, opened: 0,
    charged: {}, dust: 0, coll: {}, seen: {},
    topGiven: false, lastSeenEarned: 0,
  };
  // Cigarettes already smoked today, before the game existed, are not charged.
  g.charged[key(now)] = ctx.charge(key(now), now);
  return g;
}

/** Turn whole packs of progress into packs, while there is room. */
function settle(g) {
  while (g.prog >= BASE_H && pending(g) < MAX_PENDING) { g.prog -= BASE_H; g.earned++; }
}

/** Let time pass from g.last to `to`, with no other event in between. */
function advance(g, to) {
  let dt = (to - g.last) / HOUR;
  g.last = Math.max(g.last, to);
  settle(g);
  while (dt > 0 && pending(g) < MAX_PENDING) {
    const need = BASE_H - g.prog;
    if (dt < need) { g.prog += dt; dt = 0; }
    else { dt -= need; g.prog = 0; g.earned++; }
  }
  // Time spent with MAX_PENDING packs waiting is lost: the clock is stopped.
}

/** Charge (or refund) every day whose state changed since it was last charged. */
function reconcile(g, now, ctx) {
  const today = key(now);
  for (let k = key(g.start); k <= today; k = nextKey(k)) {
    const want = ctx.charge(k, now);
    const had = g.charged[k] || { n: 0, est: false };
    if (same(want, had)) continue;
    g.prog -= hoursOf(want, ctx.media) - hoursOf(had, ctx.media);
    g.charged[k] = { n: want.n, est: !!want.est };
  }
  settle(g);
}

/**
 * Bring the game up to `now`: run the clock day by day (so a day that ends unrecorded is
 * charged at its midnight), then charge whatever changed. Call after every change and
 * periodically.
 */
export function tick(g, now, ctx) {
  while (g.last < now) {
    const m = nextMidnight(g.last);
    if (m > now) { advance(g, now); break; }
    advance(g, m);
    reconcile(g, m, ctx);
  }
  reconcile(g, now, ctx);
  return g;
}

/** Hours until the next pack, or null when the clock is stopped by MAX_PENDING. */
export function hoursToNext(g) {
  if (pending(g) >= MAX_PENDING) return null;
  return BASE_H - g.prog;
}

/** Take one pack off the pending count. Returns false if there is none. */
export function takePack(g) {
  if (pending(g) <= 0) return false;
  g.opened++;
  settle(g);
  return true;
}
