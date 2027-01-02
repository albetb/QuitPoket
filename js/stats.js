// Derived numbers about smoking: counts per day, estimates, savings.
import { state } from './store.js';
import { dayOf, nextKey, prevKey } from './util.js';
import { SIM_CIGS } from './appsettings.js';

let counts = {};

/** Rebuild the per-day counts; call after any change to smokes. */
export function recount() {
  counts = {};
  for (const s of state.smokes) {
    const k = dayOf(s.t);
    counts[k] = (counts[k] || 0) + 1;
  }
}

export const countOn = k => counts[k] || 0;

/** Cigarettes recorded from the moment `from` to just before `to` (ms). */
export const countIn = (from, to) => state.smokes.filter(s => s.t >= from && s.t < to).length;

/**
 * Price of one cigarette on day k: the price in force that day (cfg.prices holds the old ones, each with `to`,
 * the first day it no longer applied); without k, or after the last change, today's price.
 */
export function perCig(k) {
  const c = state.cfg;
  const p = (k && (c.prices || []).find(e => k < e.to)) || c;
  return p.perPack > 0 ? p.price / p.perPack : 0;
}

/**
 * The price history after saving `next` settings on day `today`: the old price, if it changed, ends today.
 * A second change on the same day keeps the price the days before had.
 */
export function priceHistory(cur, next, today) {
  const prices = cur.prices || [];
  if (cur.price === next.price && cur.perPack === next.perPack) return prices;
  if (prices.length && prices[prices.length - 1].to === today) return prices;
  return [...prices, { to: today, price: cur.price, perPack: cur.perPack }];
}

export function startKey() {
  if (state.cfg.start) return state.cfg.start;
  if (state.smokes.length) return dayOf(state.smokes[0].t);
  return dayOf(state.game ? state.game.start : Date.now());
}

/**
 * What a day counts as, seen from the moment `now`.
 *  off  – future, or before the start date with nothing recorded
 *  real – the cigarettes recorded; a day with nothing recorded counts as zero
 */
export function dayVal(k, now = Date.now()) {
  const tk = dayOf(now), real = counts[k] || 0;
  if (k > tk) return { n: 0, kind: 'off' };
  if (real > 0) return { n: real, kind: 'real' };
  if (k < startKey()) return { n: 0, kind: 'off' };
  return { n: 0, kind: 'real' };
}

/** Day state as the pack timer charges it: the cigarettes recorded. */
export function dayCharge(k) {
  // Before the "Conta a partire dal" date nothing is charged or refunded, whatever is recorded.
  if (state.cfg.start && k < state.cfg.start) return null;
  return { n: countOn(k) };
}

/**
 * The average in force on day k (cfg.bases holds the old ones, each with `to`, the first day it no longer applied);
 * without k, or after the last change, today's average. Data saved before the history has none: every day takes the
 * average of now, until it changes.
 */
export function baseOn(k) {
  const c = state.cfg, old = k && (c.bases || []).find(e => k < e.to);
  return old ? old.base : c.base;
}

/**
 * The average history when it becomes `next` on day `today`: the old one ends today (which takes the new one).
 * A second change on the same day keeps the average the days before had.
 */
export function baseHistory(cur, next, today) {
  const bases = cur.bases || [];
  if (cur.base === next) return bases;
  if (bases.length && bases[bases.length - 1].to === today) return bases;
  return [...bases, { to: today, base: cur.base }];
}

// Green (no cigarettes) to orange (the average): the colours --day0 … --day4 of base.css, each at its share of the average, mixed in between.
const STOPS = [0, .35, .55, .75, 1];
function shade(r) {
  const i = STOPS.findIndex(s => r <= s);
  if (r === STOPS[i]) return `var(--day${i})`;
  const part = Math.round(100 * (r - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]));
  return `color-mix(in oklab,var(--day${i}) ${part}%,var(--day${i - 1}))`;
}

/**
 * The colour of n cigarettes on day k, against the average of that day: green to orange up to the average, one
 * red above it, however far.
 */
export function color(n, k) {
  const base = baseOn(k);
  return n > base ? 'var(--day-over)' : shade(Math.min(n / Math.max(1, base), 1));
}

/**
 * The two rings around the smoke button, against today's average: how full the first is (up to the average, orange
 * at most) and how full the second, red, drawn over it (from the average to twice it; with an average of 0, full
 * from the first cigarette).
 */
export function rings(n) {
  const base = state.cfg.base;
  return {
    ratio: base ? Math.min(n / base, 1) : (n ? 1 : 0),
    color: n > base ? shade(1) : color(n),
    over: n > base ? (base ? Math.min((n - base) / base, 1) : 1) : 0,
  };
}

/**
 * Cigarettes avoided since the start date, compared with the average declared at the start (the Sunday choices
 * do not change it); each day's cigarettes at the price of that day. Started at 0: compared with a simulated
 * smoker of cfg.sim a day (see simCigs).
 */
export function savings(now = Date.now()) {
  const tk = dayOf(now), base = isSim() ? simCigs() : state.cfg.base0 ?? state.cfg.base;
  let days = 0, tot = 0, money = 0;
  for (let k = startKey(); k <= tk; k = nextKey(k)) {
    const v = dayVal(k, now);
    if (v.kind === 'off') continue;
    days++; tot += v.n; money += (base - v.n) * perCig(k);
  }
  return { days, avoided: Math.max(0, base * days - tot), money: Math.max(0, money) };
}

/** The savings are a simulation: the average declared at the start was 0. */
export const isSim = () => (state.cfg.base0 ?? state.cfg.base) === 0;
/** Cigarettes a day of the simulated smoker. */
export const simCigs = () => state.cfg.sim ?? SIM_CIGS;

/** Average per counted day in the last 7 days, today included (the days of the tracker's week chart). */
export function weekAvg(now = Date.now()) {
  let n = 0, d = 0;
  for (let i = 0, k = dayOf(now); i < 7; i++, k = prevKey(k)) {
    const v = dayVal(k, now);
    if (v.kind !== 'off') { n += v.n; d++; }
  }
  return d ? n / d : 0;
}

