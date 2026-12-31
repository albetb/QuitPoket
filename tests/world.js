// Shared by the timer and Sunday tests: a tiny world of smokes and a fixed start.
import assert from 'node:assert/strict';
import { newGame, dayPenalty } from '../js/packs.js';
import { dayOf, HOUR } from '../js/util.js';

// A tiny world: smokes per day; a day with nothing recorded counts as zero.
export function world(media = 6) {
  const w = { media, smokes: [] };
  w.count = k => w.smokes.filter(t => dayOf(t) === k).length;
  w.ctx = {
    media,
    charge: k => (w.start && k < w.start ? null : { n: w.count(k) }),
  };
  return w;
}
export const T0 = new Date(2026, 11, 20, 8, 0).getTime(); // Sunday 08:00
export const at = h => T0 + h * HOUR;
// Timer tests start with a single timer pack waiting and no extra packs.
export const fresh = (t, w) => { const g = newGame(t, w.ctx); g.extra = 0; g.earned = 1; return g; };
export const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
export const cost = n => dayPenalty(n, 6);      // a day's penalty for n cigarettes, average 6
