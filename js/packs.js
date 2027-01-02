// Pack timer engine. Pure: it works on a `game` object and a context, so it can be tested in Node.
//
// Rules (docs/decisioni.md, "Timer e bustine"):
//  - without smoking a pack arrives every BASE_H hours (4 a day);
//  - each cigarette pushes the timer back by cigPenalty(i): each one of the day costs a little more
//    than the one before, but never more than MAX_CIG_H (12 h); a day at the average costs
//    DAY_PENALTY_H (12 h);
//  - a day with nothing recorded counts as zero cigarettes (no estimate);
//  - penalties are charged when they are recorded and never rewrite the past;
//  - the timer of one pack never exceeds MAX_TIMER_H in total (BASE_H + its penalty): time
//    already passed always counts, the excess moves to the next packs, and what does not fit
//    in MAX_PENDING packs is dropped;
//  - a refund (a cigarette deleted) undoes the day's latest cigarettes first, and each gives back
//    exactly what it added when it was recorded (whatever the average now): a cigarette dropped by
//    the caps gives back nothing. What comes back is penalty still waiting first, then progress
//    (a late fix is free);
//  - at most MAX_PENDING packs wait unopened: the clock stops, but penalties still count;
//  - extra packs (welcome, Sunday bonus) are counted apart, with no limit, and do not stop the clock;
//    the timer's packs are opened first;
//  - packs already earned are never taken back.
//
// game = {
//   v, start, last,      // version, game start and last tick (ms)
//   dayHour,             // the hour the days of `charged` start at (DAY_START_HOUR); missing = midnight; see moveDays
//   prog,                // hours elapsed toward the next pack minus its penalty `pen` (can be negative)
//   pen, debt,           // penalty hours on the current pack (<= MAX_EXTRA_H) / waiting for the next ones
//   earned, opened,      // timer packs earned / opened since the start
//   extra, xOpened,      // extra packs waiting / extra packs opened
//   charged,             // {'YYYY-MM-DD': {n, cig}} what each day has been charged so far;
//                        //   cig = hours each of its n cigarettes actually added, oldest first
//                        //   (0 when dropped by the caps or not charged: before the game)
//   dust,                // {collection: balance}, see cards.js
//   coll,                // {cardId: copies owned}
//   alt,                 // {id: copies owned} of the cards' other versions (cards.js VERSIONS: alternative, secret); missing in older games
//   seen,                // {cardId: ms obtained} cards obtained and not yet looked at, until the day ends
//   dry,                 // packs opened since the last Legendary card (cards.js); a new game starts from WELCOME_DRY
//   saleSeen,            // {collection: true}: told that its alternative cards can be made (sale.js); missing until then
//   reset,               // the last reset of the collection it had (RESET); missing = from before, see reset.js
//   lastSeenEarned,      // `earned` the last time the packs tab was shown
//   week, minBase,       // Sunday bonus: last Sunday handled, lowest average reached (see weekly.js)
//   maxBase,             // highest average ever had (set in actions.sync from the declared one, see weekly.js)
//   skip,                // { day, packs }: last Sunday passed without a choice and the bonus of its run (weekly.js)
// }
// ctx = { charge(dayKey, nowMs) -> {n} | null (day not counted: left as it is), media }

import { HOUR, dayOf, nextKey, prevKey, nextDayStart } from './util.js';
import { sundayOf } from './weekly.js';
import { DAY_START_HOUR, BASE_H, MAX_PENDING, DAY_PENALTY_H, MAX_CIG_H, MAX_TIMER_H, WELCOME_PACKS, WELCOME_DRY } from './appsettings.js';

const MAX_EXTRA_H = MAX_TIMER_H - BASE_H;       // penalty on one pack
const MAX_QUEUED_H = MAX_PENDING * MAX_EXTRA_H; // penalty spread over at most MAX_PENDING packs
export const GAME_VERSION = 2;
export const RESET = 1; // resets of the collection so far (reset.js): a new game has nothing to reset

/** Timer packs waiting (at most MAX_PENDING, except in games saved before the extra packs). */
export const pending = g => g.earned - g.opened;
/** Every pack waiting to be opened: the timer's and the extra ones. */
export const toOpen = g => pending(g) + (g.extra || 0);
/** Packs opened since the start, of any kind. */
export const packsOpened = g => g.opened + (g.xOpened || 0);
/**
 * Penalty hours for the i-th cigarette of a day, before the cap: 12h/m * (1/2 + (i - 1/2)/m), about
 * half the flat 12h/m for the first, about 1.5x at the average, more beyond. n = m sums to 12 h.
 */
const curve = (i, m) => DAY_PENALTY_H / m * (1 / 2 + (i - 1 / 2) / m);

/** Penalty hours for the i-th cigarette of a day (from 1): the curve, at most MAX_CIG_H. */
export const cigPenalty = (i, media) => Math.min(MAX_CIG_H, curve(i, Math.max(1, media)));

/** Penalty hours for n cigarettes in a day. */
export function dayPenalty(n, media) {
  let h = 0;
  for (let i = 1; i <= n; i++) h += cigPenalty(i, media);
  return h;
}

export function newGame(now, ctx) {
  const g = {
    v: GAME_VERSION, dayHour: DAY_START_HOUR, start: now, last: now, prog: 0, pen: 0, debt: 0,
    earned: 0, opened: 0, extra: WELCOME_PACKS, xOpened: 0,
    charged: {}, dust: {}, coll: {}, alt: {}, seen: {},
    dry: WELCOME_DRY, reset: RESET, lastSeenEarned: 0,
    // The first Sunday bonus comes on the first Sunday after the start day.
    week: sundayOf(dayOf(now)), minBase: ctx.media,
  };
  // Cigarettes already smoked today, before the game existed, are not charged.
  const c = { n: 0, ...ctx.charge(dayOf(now), now) };
  g.charged[dayOf(now)] = { n: c.n, cig: Array(c.n).fill(0) };
  return g;
}

/** Bring a game saved by an older version up to the current fields. */
function migrate(g, now, ctx) {
  // Before the caps: the old debt becomes waiting penalty, within the caps.
  if (g.pen === undefined) {
    const d = Math.max(0, -g.prog);
    g.pen = Math.min(MAX_EXTRA_H, d);
    g.debt = Math.min(MAX_QUEUED_H - g.pen, d - g.pen);
    if (g.prog < 0) g.prog = -g.pen;
  }
  // Before the extra packs and the Sunday bonus. Days that were estimated (12 h, nothing recorded)
  // now count as zero: what they charged stays served, so nothing is refunded.
  if (g.extra === undefined) {
    g.extra = 0; g.xOpened = 0;
    for (const [k, c] of Object.entries(g.charged)) if (c.est) g.charged[k] = { n: 0, s: [] };
    g.week = sundayOf(prevKey(dayOf(now)));
    g.minBase = ctx.media;
  }
  // Before the per-cigarette history: split each day's charges among its cigarettes.
  for (const [k, c] of Object.entries(g.charged)) if (!c.cig) g.charged[k] = perCigarette(c, ctx.media);
}

/**
 * Once per save: for two days of its life the app had days that ended at 4 at night, and the cigarettes smoked between midnight
 * and 4 go back to their own date (saves from before that had midnight already: nothing moves).
 * Each keeps what it had added to the timer, so nothing is charged or given back, and no other number of the game
 * changes. What was taken on a day (Sundays, holidays, events, the boss: duel.rewardState) keeps its day.
 * smokes: [{t}]; cfg: its `start`, the first day counted, cannot be after today.
 */
export function moveDays(g, smokes, now, ctx, cfg) {
  if (g.dayHour === DAY_START_HOUR) return;
  migrate(g, now, ctx);
  const was = g.dayHour ?? 0, today = dayOf(now), first = dayOf(g.start);
  // Days that were not charged and now would be (the game, or the counting, began at night): what was not paid stays free.
  const free = new Set();
  if (first < dayOf(g.start, was)) free.add(first);
  // The same for a single cigarette: of a day before the first one counted, and now of one that counts.
  const firstOf = h => { const k = dayOf(g.start, h); return cfg.start > k ? cfg.start : k; };
  const began = firstOf(was), begins = firstOf();
  const wasOut = t => dayOf(t, was) < began && dayOf(t) >= begins;
  if (cfg.start > today) { cfg.start = today; free.add(today); }
  const left = {}, days = {};
  for (const [k, c] of Object.entries(g.charged)) { left[k] = c.cig.slice(); days[k] = []; }
  for (const { t } of [...smokes].sort((a, b) => a.t - b.t)) {
    const h = left[dayOf(t, was)]?.shift(), k = dayOf(t);
    if (h !== undefined || free.has(k) || wasOut(t)) (days[k] ??= []).push(h ?? 0);
  }
  // Charged for cigarettes deleted since (days before the start date): they stay where they were.
  for (const [k, cig] of Object.entries(left)) days[k].push(...cig);
  g.charged = Object.fromEntries(Object.entries(days).map(([k, cig]) => [k, { n: cig.length, cig }]));
  g.dayHour = DAY_START_HOUR;
}

/**
 * A day charged as a list of charges ({n, s: [[added, dropped], ...]}, or {n, h} or {n} before that)
 * becomes {n, cig}. The charges are a stream of hours (each one's added hours before its dropped ones,
 * as the caps drop the excess): each cigarette takes its share from the stream in order, its cost by
 * the curve of the time (uncapped), scaled to the total charged, and keeps the added hours in it.
 */
function perCigarette(c, media) {
  const m = Math.max(1, media), n = c.n || 0;
  const old = []; let sum = 0;
  for (let i = 1; i <= n; i++) { old.push(curve(i, m)); sum += old[i - 1]; }
  const s = c.s || [[c.h ?? sum, sum - (c.h ?? sum)]];
  const stream = [];
  for (const [a, d] of s) stream.push([a, true], [d, false]);
  let total = 0;
  for (const [h] of stream) total += h;
  const cig = [];
  let j = 0, left = stream.length ? stream[0][0] : 0;
  for (const o of old) {
    let need = sum ? o * total / sum : 0, added = 0;
    while (need > 1e-9 && j < stream.length) {
      const x = Math.min(need, left);
      if (stream[j][1]) added += x;
      need -= x; left -= x;
      if (left <= 1e-9 && ++j < stream.length) left = stream[j][0];
    }
    cig.push(added);
  }
  return { n, cig };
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
  const today = dayOf(now);
  for (let k = dayOf(g.start); k <= today; k = nextKey(k)) {
    const want = ctx.charge(k, now);
    if (!want) continue;                 // not counted (before the start date): no charge, no refund
    const had = g.charged[k] || { n: 0, cig: [] };
    if (want.n === had.n) continue;
    const cig = had.cig.slice();
    // New cigarettes are charged one at a time; deleted ones (the latest) give back what they added.
    while (cig.length < want.n) cig.push(penalize(g, cigPenalty(cig.length + 1, ctx.media)));
    let back = 0;
    while (cig.length > want.n) back += cig.pop();
    if (back > 0) refund(g, back);
    g.charged[k] = { n: want.n, cig };
  }
  settle(g);
}

/**
 * Bring the game up to `now`: run the clock day by day (each day is charged as it stood at its
 * end), then charge whatever changed. Call after every change and periodically.
 */
export function tick(g, now, ctx) {
  migrate(g, now, ctx);
  while (g.last < now) {
    const m = nextDayStart(g.last);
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

/** Take one pack to open: a timer pack first (it restarts the clock), else an extra one. */
export function takePack(g) {
  if (pending(g) > 0) { g.opened++; settle(g); return true; }
  if (g.extra > 0) { g.extra--; g.xOpened++; return true; }
  return false;
}
