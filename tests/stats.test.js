// Savings (stats.js): the average declared at the start, each day at the price of that day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/store.js';
import { recount, savings, perCig, priceHistory } from '../js/stats.js';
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
