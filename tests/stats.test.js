// Savings (stats.js): the average declared at the start, each day at the price of that day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/store.js';
import { recount, savings, perCig, priceHistory, color, rings, baseOn, baseHistory } from '../js/stats.js';
import { close } from './world.js';

const NOW = new Date(2026, 11, 10, 20, 0).getTime();     // 10 December, evening
const smoke = (d, n) => { for (let i = 0; i < n; i++) state.smokes.push({ id: `${d}-${i}`, t: new Date(2026, 11, d, 9 + i).getTime() }); };

function setup(cfg) {
  state.smokes = [];
  state.cfg = { price: 6, perPack: 20, base: 10, base0: 10, start: '2026-12-01', prices: [], ...cfg };
}

test('savings: a price change does not touch the days before it', () => {
  setup({ price: 8, prices: [{ to: '2026-12-06', price: 6, perPack: 20 }] });
  smoke(1, 4); smoke(8, 2);
  recount();
  // 1–5 December at 0.30 a cigarette (5 days × 10 − 4 = 46 avoided), 6–10 at 0.40 (50 − 2 = 48 avoided).
  const s = savings(NOW);
  assert.equal(s.days, 10);
  assert.equal(s.avoided, 94);
  close(s.money, 46 * 0.3 + 48 * 0.4);
  close(perCig('2026-12-05'), 0.3);
  close(perCig('2026-12-06'), 0.4);
  close(perCig(), 0.4);
});

test('savings: the Sunday average does not change them, only the one declared at the start', () => {
  setup({ base: 3 });
  recount();
  close(savings(NOW).money, 100 * 0.3);
});

test('savings: never below zero', () => {
  setup({ base0: 1, base: 1 });
  smoke(2, 12);
  recount();
  assert.equal(savings(NOW).money, 0);
});

test('savings: started at 0, a simulation of 10 a day (or the number chosen), minus what is recorded', () => {
  setup({ base0: 0, base: 0 });
  smoke(2, 4);
  recount();
  close(savings(NOW).money, (100 - 4) * 0.3);
  state.cfg.sim = 20;
  close(savings(NOW).money, (200 - 4) * 0.3);
});

test('price history: the old price ends on the day of the change, once a day', () => {
  const cur = { price: 6, perPack: 20, prices: [] };
  assert.equal(priceHistory(cur, { price: 6, perPack: 20 }, '2026-12-06'), cur.prices);   // nothing changed
  const h = priceHistory(cur, { price: 7, perPack: 20 }, '2026-12-06');
  assert.deepEqual(h, [{ to: '2026-12-06', price: 6, perPack: 20 }]);
  // Changed again the same day: the days before still cost 6.
  assert.deepEqual(priceHistory({ price: 7, perPack: 20, prices: h }, { price: 8, perPack: 20 }, '2026-12-06'), h);
  // A pack of 10 later on.
  assert.deepEqual(priceHistory({ price: 8, perPack: 20, prices: h }, { price: 8, perPack: 10 }, '2026-12-20'),
    [...h, { to: '2026-12-20', price: 8, perPack: 20 }]);
});

test('price history: data saved before it existed uses today\'s price everywhere', () => {
  setup({ prices: undefined });
  close(perCig('2026-01-01'), 0.3);
});

test('colour: above the average of that day one red, however far; the average itself is orange, the days under it mixed', () => {
  setup({ base: 10 });
  assert.equal(color(11, '2026-12-05'), 'var(--day-over)');
  assert.equal(color(40, '2026-12-05'), 'var(--day-over)');
  assert.equal(color(10, '2026-12-05'), 'var(--day4)');
  assert.equal(color(0, '2026-12-05'), 'var(--day0)');
  assert.equal(color(2, '2026-12-05'), 'color-mix(in oklab,var(--day1) 57%,var(--day0))');
  assert.equal(color(9, '2026-12-05'), 'color-mix(in oklab,var(--day4) 60%,var(--day3))');
  state.cfg.base = 0;
  assert.equal(color(0), 'var(--day0)');
  assert.equal(color(1), 'var(--day-over)');
});

test('average history: the days before a change keep their colour, also when corrected later', () => {
  setup({ base: 12, bases: undefined });                    // data saved before the history: the average of now
  const before = color(8, '2026-12-05');
  assert.equal(baseOn('2026-12-05'), 12);
  state.cfg.bases = baseHistory(state.cfg, 7, '2026-12-06'); state.cfg.base = 7;
  assert.deepEqual(state.cfg.bases, [{ to: '2026-12-06', base: 12 }]);
  assert.equal(color(8, '2026-12-05'), before);
  assert.equal(color(8, '2026-12-06'), 'var(--day-over)');        // the Sunday of the choice takes the new one
  assert.equal(color(8), 'var(--day-over)');
  state.cfg.bases = baseHistory(state.cfg, 9, '2026-12-13'); state.cfg.base = 9;
  assert.deepEqual(['2026-12-05', '2026-12-06', '2026-12-12', '2026-12-13'].map(baseOn), [12, 7, 7, 9]);
  // Nothing changed, or changed twice the same day: the history stays.
  assert.equal(baseHistory(state.cfg, 9, '2026-12-20'), state.cfg.bases);
  assert.equal(baseHistory(state.cfg, 8, '2026-12-13'), state.cfg.bases);
});

test('rings: the first up to the average and never red, the second from the average to twice it', () => {
  setup({ base: 10 });
  assert.deepEqual(rings(5), { ratio: .5, color: color(5), over: 0 });
  assert.deepEqual(rings(10), { ratio: 1, color: 'var(--day4)', over: 0 });
  assert.deepEqual(rings(15), { ratio: 1, color: 'var(--day4)', over: .5 });
  assert.equal(rings(20).over, 1);
  assert.equal(rings(31).over, 1);
  state.cfg.base = 0;
  assert.deepEqual(rings(0), { ratio: 0, color: 'var(--day0)', over: 0 });
  assert.deepEqual(rings(1), { ratio: 1, color: 'var(--day4)', over: 1 });
});
