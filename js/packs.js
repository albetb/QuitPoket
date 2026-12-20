// Pack timer engine. Pure: it works on a `game` object and a context, so it can be tested in Node.
//
// Rules (see "Tracker collezione di carte.md"):
//  - without smoking a pack arrives every BASE_H hours (4 a day);
//  - a day's cigarettes push the timer back by dayPenalty(n): each one costs a little more than the
//    one before, and a day at the average costs DAY_PENALTY_H (12 h), like an unrecorded day;
//  - a past day with nothing recorded costs DAY_PENALTY_H, refunded if marked smoke-free
//    or replaced by the real count;
//  - penalties are charged when they are recorded and never rewrite the past;
//  - the timer of one pack never exceeds MAX_TIMER_H in total (BASE_H + its penalty): time
//    already passed always counts, the excess moves to the next packs, and what does not fit
//    in MAX_PENDING packs is dropped;
//  - a refund (a day marked smoke-free, a cigarette deleted) gives back at most what that day
//    actually added: penalty still waiting first, then progress (so a late fix is not punished);
//  - at most MAX_PENDING packs wait unopened: the clock stops, but penalties still count;
//  - packs already earned are never taken back.
//
// game = {
//   v, start, last,      // version, game start and last tick (ms)
//   prog,                // hours elapsed toward the next pack minus its penalty `pen` (can be negative)
//   pen, debt,           // penalty hours on the current pack (<= MAX_EXTRA_H) / waiting for the next ones
//   earned, opened,      // packs earned / opened since the start
//   charged,             // {'YYYY-MM-DD': {n, est, h}} what each day has been charged so far,
//                        //   h = hours it actually added after the caps
//   dust, coll,          // dust balance, {cardId: copies owned}
//   seen,                // {cardId: 0} cards obtained and not yet looked at
//   topGiven,            // the welcome top-rarity card has been given
//   lastSeenEarned,      // `earned` the last time the packs tab was shown
// }
// ctx = { charge(dayKey, nowMs) -> {n, est} | null (day not counted: left as it is), media }

import { HOUR, key, nextKey, nextMidnight } from './util.js';

export const BASE_H = 6;
export const MAX_PENDING = 4;
export const DAY_PENALTY_H = 12;
export const MAX_TIMER_H = 12;    // one pack never takes longer than this, penalty included
export const MAX_EXTRA_H = MAX_TIMER_H - BASE_H;
const MAX_QUEUED_H = MAX_PENDING * MAX_EXTRA_H; // penalty spread over at most MAX_PENDING packs
export const WELCOME_PACKS = 5;   // can exceed MAX_PENDING: the clock waits until fewer than 4 are left
export const GAME_VERSION = 2;

export const pending = g => g.earned - g.opened;
/**
 * Penalty hours for n cigarettes in a day. The i-th costs 12h/m * (1/2 + (i - 1/2)/m): about half the
 * flat 12h/m for the first, about 1.5x at the average, more beyond. n = m costs exactly 12 h.
 */
export function dayPenalty(n, media) {
  const m = Math.max(1, media);
  return DAY_PENALTY_H / 2 * (n / m + (n / m) ** 2);
}

const hoursOf = (c, media) => c.est ? DAY_PENALTY_H : dayPenalty(c.n, media);
const same = (a, b) => a.n === b.n && !!a.est === !!b.est;

export function newGame(now, ctx) {
  const g = {
    v: GAME_VERSION, start: now, last: now, prog: 0, pen: 0, debt: 0,
    earned: WELCOME_PACKS, opened: 0,
    charged: {}, dust: 0, coll: {}, seen: {},
    topGiven: false, lastSeenEarned: 0,
  };
  // Cigarettes already smoked today, before the game existed, are not charged.
  g.charged[key(now)] = { n: 0, est: false, ...ctx.charge(key(now), now), h: 0 };
  return g;
}

/** Games saved before the caps: the old debt becomes waiting penalty, within the caps. */
function migrate(g) {
  if (g.pen !== undefined) return;
  const d = Math.max(0, -g.prog);
  g.pen = Math.min(MAX_EXTRA_H, d);
  g.debt = Math.min(MAX_QUEUED_H - g.pen, d - g.pen);
  if (g.prog < 0) g.prog = -g.pen;
}

/** A pack is complete: start the next one, which takes its share of the waiting penalty. */
function earn(g) {
  g.prog -= BASE_H;
  g.earned++;
  const t = Math.min(MAX_EXTRA_H, g.debt);
  g.debt -= t; g.pen = t; g.prog -= t;
}

/** Add penalty hours within the caps. Returns the hours actually added. */
function penalize(g, h) {
  const now = Math.min(h, MAX_EXTRA_H - g.pen);
  g.pen += now; g.prog -= now;
  const later = Math.min(h - now, MAX_QUEUED_H - g.pen - g.debt);
  g.debt += later;
  return now + later;
}

/** Give back h hours: penalty still waiting first (the next packs' first), the rest as progress. */
function refund(g, h) {
  const d = Math.min(h, g.debt); g.debt -= d;
  const p = Math.min(h - d, g.pen); g.pen -= p;
  g.prog += h - d;
}

/** Turn whole packs of progress into packs, while there is room. */
function settle(g) {
  while (g.prog >= BASE_H && pending(g) < MAX_PENDING) earn(g);
}

/** Let time pass from g.last to `to`, with no other event in between. */
function advance(g, to) {
  let dt = (to - g.last) / HOUR;
  g.last = Math.max(g.last, to);
  settle(g);
  while (dt > 0 && pending(g) < MAX_PENDING) {
    const need = BASE_H - g.prog;
    if (dt < need) { g.prog += dt; dt = 0; }
    else { dt -= need; g.prog = BASE_H; earn(g); }
  }
  // Time spent with MAX_PENDING packs waiting is lost: the clock is stopped.
}

/** Charge (or refund) every day whose state changed since it was last charged. */
function reconcile(g, now, ctx) {
  const today = key(now);
  for (let k = key(g.start); k <= today; k = nextKey(k)) {
    const want = ctx.charge(k, now);
    if (!want) continue;                 // not counted (before the start date): no charge, no refund
    const had = g.charged[k] || { n: 0, est: false, h: 0 };
    if (same(want, had)) continue;
    let h = had.h ?? hoursOf(had, ctx.media);
    const delta = hoursOf(want, ctx.media) - hoursOf(had, ctx.media);
    if (delta > 0) h += penalize(g, delta);
    else { const back = Math.min(-delta, h); refund(g, back); h -= back; }
    g.charged[k] = { n: want.n, est: !!want.est, h };
  }
  settle(g);
}

/**
 * Bring the game up to `now`: run the clock day by day (so a day that ends unrecorded is
 * charged at its midnight), then charge whatever changed. Call after every change and
 * periodically.
 */
export function tick(g, now, ctx) {
  migrate(g);
  while (g.last < now) {
    const m = nextMidnight(g.last);
    if (m > now) { advance(g, now); break; }
    advance(g, m);
    reconcile(g, m, ctx);
  }
  reconcile(g, now, ctx);
  return g;
}

/** Penalty still to serve, on this pack and the next ones (hidden from the user). */
export const owed = g => g.pen + g.debt;

/** Share of the current pack's timer already passed, 0..1. */
export const progress = g => Math.max(0, Math.min(1, (g.prog + g.pen) / (BASE_H + g.pen)));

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
