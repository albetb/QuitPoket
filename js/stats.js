// Derived numbers about smoking: counts per day, estimates, savings.
import { state } from './store.js';
import { key, nextKey } from './util.js';
import { SIM_CIGS } from './appsettings.js';

let counts = {};

/** Rebuild the per-day counts; call after any change to smokes. */
export function recount() {
  counts = {};
  for (const s of state.smokes) {
    const k = key(s.t);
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
  if (state.smokes.length) return key(state.smokes[0].t);
  return key(state.game ? state.game.start : Date.now());
}

/**
 * What a day counts as, seen from the moment `now`.
 *  off  – future, or before the start date with nothing recorded
 *  real – the cigarettes recorded; a day with nothing recorded counts as zero
 */
export function dayVal(k, now = Date.now()) {
  const tk = key(now), real = counts[k] || 0;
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

/** Green (0) to red (>= average). */
export function color(n) {
  const r = Math.min(n / Math.max(1, state.cfg.base), 1), s = Math.sin(Math.PI * r);
  return `hsl(${145 - 143 * r} ${62 + 26 * s}% ${44 + 6 * s}%)`;
}

/**
 * Cigarettes avoided since the start date, compared with the average declared at the start (the Sunday choices
 * do not change it); each day's cigarettes at the price of that day. Started at 0: compared with a simulated
 * smoker of cfg.sim a day (see simCigs).
 */
export function savings(now = Date.now()) {
  const tk = key(now), base = isSim() ? simCigs() : state.cfg.base0 ?? state.cfg.base;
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
  for (let i = 0; i < 7; i++) {
    const day = new Date(now); day.setDate(day.getDate() - i);
    const v = dayVal(key(day), now);
    if (v.kind !== 'off') { n += v.n; d++; }
  }
  return d ? n / d : 0;
}

