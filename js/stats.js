// Derived numbers about smoking: counts per day, estimates, savings.
import { state } from './store.js';
import { key, nextKey } from './util.js';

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
export const perCig = () => state.cfg.perPack > 0 ? state.cfg.price / state.cfg.perPack : 0;

export function startKey() {
  if (state.cfg.start) return state.cfg.start;
  if (state.smokes.length) return key(state.smokes[0].t);
  return key(Date.now());
}

/**
 * What a day counts as, seen from the moment `now`.
 *  off  – future, or before the start date with nothing recorded
 *  real – recorded cigarettes (today counts as real even at 0)
 *  free – marked smoke-free
 *  est  – past day with nothing recorded: worth the daily average
 */
export function dayVal(k, now = Date.now()) {
  const tk = key(now), real = counts[k] || 0;
  if (k > tk) return { n: 0, kind: 'off' };
  if (real > 0) return { n: real, kind: 'real' };
  if (k < startKey()) return { n: 0, kind: 'off' };
  if (state.free[k]) return { n: 0, kind: 'free' };
  if (k === tk) return { n: 0, kind: 'real' };
  return { n: state.cfg.base, kind: 'est' };
}

/** Day state as the pack timer charges it: an estimated day or a count. */
export function dayCharge(k, now) {
  // Before the "Conta a partire dal" date nothing is charged or refunded, whatever is recorded.
  if (state.cfg.start && k < state.cfg.start) return null;
  const v = dayVal(k, now);
  return v.kind === 'est' ? { n: 0, est: true } : { n: countOn(k), est: false };
}

/** Green (0) to red (>= average). */
export function color(n) {
  const r = Math.min(n / Math.max(1, state.cfg.base || 20), 1), s = Math.sin(Math.PI * r);
  return `hsl(${145 - 143 * r} ${62 + 26 * s}% ${44 + 6 * s}%)`;
}

/** Cigarettes avoided since the start date, compared with the average. */
export function savings() {
  const tk = key(Date.now());
  let days = 0, tot = 0, est = 0;
  for (let k = startKey(); k <= tk; k = nextKey(k)) {
    const v = dayVal(k);
    if (v.kind === 'off') continue;
    days++; tot += v.n;
    if (v.kind === 'est') est++;
  }
  const avoided = Math.max(0, state.cfg.base * days - tot);
  return { days, est, avoided, money: avoided * perCig() };
}

/** Average per counted day in the month of `view`. */
export function monthAvg(view) {
  const y = view.getFullYear(), m = view.getMonth(), dim = new Date(y, m + 1, 0).getDate();
  let n = 0, d = 0;
  for (let i = 1; i <= dim; i++) {
    const v = dayVal(key(new Date(y, m, i)));
    if (v.kind !== 'off') { n += v.n; d++; }
  }
  return d ? n / d : 0;
}

