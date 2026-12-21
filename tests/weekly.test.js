// The Sunday bonus (weekly.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../js/packs.js';
import { WELCOME_PACKS, BIG } from '../js/appsettings.js';
import { bonus, bonusRows, weekAvg, offer, settleWeeks, choose, sundayOf } from '../js/weekly.js';
import { world, close } from './world.js';

const SUN = '2026-12-27', SAT = '2026-12-26';

test('sunday bonus: amounts, lower averages get more', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 10, 11, 20, 21, 40].map(bonus), [14, 10, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2]);
  assert.equal(sundayOf('2026-12-21'), '2026-12-20');
  assert.equal(sundayOf('2026-12-20'), '2026-12-20');
});

test('sunday bonus table: rows cover every average without gaps and agree with bonus()', () => {
  const rows = bonusRows();
  assert.deepEqual(rows.map(r => [r.from, r.to, r.packs]),
    [[0, 0, 14], [1, 1, 10], [2, 2, 8], [3, 3, 7], [4, 4, 6], [5, 5, 5], [6, 10, 4], [11, 20, 3], [21, null, 2]]);
  for (const r of rows) assert.equal(bonus(r.from), r.packs);
});

test('sunday bonus: the week runs from Monday (or the start) to Saturday, unrecorded days are zero', () => {
  const n = { '2026-12-21': 7, '2026-12-26': 5 };
  close(weekAvg(SUN, '2026-01-01', k => n[k] || 0), 2);   // 12 in 6 days
  close(weekAvg(SUN, SAT, k => n[k] || 0), 5);            // started on Saturday: one day
  assert.equal(weekAvg(SUN, SUN, () => 0), null);         // started on Sunday: no week yet
});

test('sunday bonus: down only below the average + 1, big bonus only for a new lowest average', () => {
  assert.equal(offer(SUN, 10, 10, 11).down, null);
  assert.deepEqual(offer(SUN, 10, 10, 10.9).down, { to: 9, packs: BIG * bonus(9) });
  assert.deepEqual(offer(SUN, 10, 8, 3).down, { to: 9, packs: bonus(9) });   // 8 already reached
  assert.equal(offer(SUN, 0, 0, 0).down, null);
  const o = offer(SUN, 10, 10, 2);
  assert.equal(o.keep, bonus(10)); assert.equal(o.up, 11);
});

test('sunday bonus: choosing, and a Sunday left without a choice', () => {
  const w = world(10); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);  // Tuesday
  assert.equal(g.week, '2026-12-20');
  const wk = { base: 10, startK: '2026-12-22', countOn: () => 0 };
  assert.equal(settleWeeks(g, SAT, wk), null);
  const o = settleWeeks(g, SUN, wk);
  assert.equal(o.day, SUN); assert.equal(o.avg, 0);
  const r = choose(g, o, 'down');
  assert.deepEqual(r, { base: 9, packs: BIG * bonus(9) });
  assert.equal(g.minBase, 9); assert.equal(g.extra, WELCOME_PACKS + r.packs);
  assert.equal(settleWeeks(g, SUN, { ...wk, base: 9 }), null);     // chosen: no offer again
  const e = g.extra;
  assert.equal(settleWeeks(g, '2027-01-11', { ...wk, base: 9 }), null);  // two Sundays missed
  assert.equal(g.extra, e + 2 * bonus(9)); assert.equal(g.week, '2027-01-10');
  const up = choose(g, offer('2027-01-17', 9, 9, 3), 'up');
  assert.deepEqual(up, { base: 10, packs: 0 });
});

test('sunday bonus: a game started on Sunday waits for the next one', () => {
  const w = world(10); const g = newGame(new Date(2026, 11, 20, 9).getTime(), w.ctx);
  assert.equal(settleWeeks(g, '2026-12-20', { base: 10, startK: '2026-12-20', countOn: () => 0 }), null);
  assert.equal(g.extra, WELCOME_PACKS);
  assert.ok(settleWeeks(g, SUN, { base: 10, startK: '2026-12-20', countOn: () => 0 }));
});

test('sunday bonus: going up from 0 is starting only if the average was never above 0', () => {
  assert.equal(offer(SUN, 0, 0, 0).smoked, false);
  assert.equal(offer(SUN, 0, 0, 0, true).smoked, true);
  assert.equal(offer(SUN, 3, 3, 0).smoked, true);
  const w = world(0); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  g.maxBase = 0;
  const wk = { base: 0, startK: '2026-12-22', countOn: () => 0 };
  assert.equal(settleWeeks(g, SUN, wk).smoked, false);
  choose(g, offer(SUN, 0, 0, 0), 'up');
  assert.equal(g.maxBase, 1);
  assert.equal(settleWeeks(g, '2027-01-03', wk).smoked, true);
});
