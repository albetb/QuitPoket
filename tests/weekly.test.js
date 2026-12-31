// The Sunday bonus (weekly.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../js/packs.js';
import { WELCOME_PACKS, BIG } from '../js/appsettings.js';
import { bonus, bonusRows, weekAvg, offer, settleWeeks, choose, autoKeep, sundayOf } from '../js/weekly.js';
import { HOUR, dayOf, parse, nextKey } from '../js/util.js';
import { world, close } from './world.js';

const SUN = '2026-12-27', SAT = '2026-12-26';
// 9 in the morning of a day, and `per(dayKey)` cigarettes a day, all at noon, as settleWeeks wants them.
const am = k => parse(k).getTime() + 9 * HOUR;
const daily = per => (from, to) => {
  let n = 0;
  for (let k = dayOf(from); k <= dayOf(to); k = nextKey(k)) { const t = parse(k).getTime() + 12 * HOUR; if (t >= from && t < to) n += per(k); }
  return n;
};

test('sunday bonus: amounts, lower averages get more', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 10, 11, 20, 21, 40].map(bonus), [6, 5, 5, 5, 4, 4, 4, 4, 3, 3, 2, 2]);
  assert.equal(sundayOf('2026-12-21'), '2026-12-20');
  assert.equal(sundayOf('2026-12-20'), '2026-12-20');
});

test('sunday bonus table: rows cover every average without gaps and agree with bonus()', () => {
  const rows = bonusRows();
  assert.deepEqual(rows.map(r => [r.from, r.to, r.packs]),
    [[0, 0, 6], [1, 3, 5], [4, 10, 4], [11, 20, 3], [21, null, 2]]);
  for (const r of rows) assert.equal(bonus(r.from), r.packs);
});

test('sunday bonus: the week is the 7 days up to the moment it appears, or since the start date', () => {
  const at = am(SUN), smokes = [at - 7 * 24 * HOUR - 1, at - 7 * 24 * HOUR, at - 30 * HOUR, at - 1, at];
  const n = (from, to) => smokes.filter(t => t >= from && t < to).length;
  close(weekAvg(SUN, at, '2026-01-01', n), 3 / 7);        // last Sunday from 9 on, and today before 9
  close(weekAvg(SUN, at, SAT, n), 1 / (29 / 24));         // started on Saturday, from 4: 29 hours
  assert.equal(weekAvg(SUN, at, SUN, () => 0), null);     // started on Sunday: no week yet
});

test('sunday bonus: down only below the average + 1, big bonus only for a new lowest average', () => {
  assert.equal(offer(SUN, 10, 10, 11).down, null);
  assert.deepEqual(offer(SUN, 10, 10, 10.9).down, { to: 9, packs: BIG * bonus(10) });
  assert.deepEqual(offer(SUN, 10, 8, 3).down, { to: 9, packs: bonus(10) });  // 8 already reached
  // The packs are those of the average one leaves, not of the new one.
  assert.equal(offer(SUN, 11, 11, 5).down.packs, 3 * 3); assert.equal(offer(SUN, 11, 5, 5).down.packs, 3);
  assert.equal(offer(SUN, 4, 4, 3).down.packs, 3 * 4); assert.equal(offer(SUN, 1, 1, 0).down.packs, 3 * 5);
  assert.equal(offer(SUN, 0, 0, 0).down, null);
  const o = offer(SUN, 10, 10, 8);
  assert.equal(o.keep, bonus(10)); assert.equal(o.up, 11); assert.equal(o.down2, null);
});

test('sunday bonus: down by 2 only below the average - 2, with both bonuses, the packs of one week and no up', () => {
  assert.equal(offer(SUN, 10, 10, 8).down2, null);                 // 8 is not below 10 - 2
  const o = offer(SUN, 10, 10, 7.9);
  assert.deepEqual(o.down2, { to: 8, packs: BIG * bonus(10) + (BIG - 1) * bonus(9) });
  assert.equal(o.down2.packs, 12 + 8);
  assert.deepEqual(o.down, { to: 9, packs: BIG * bonus(10) });      // down by 1 still offered
  assert.equal(o.up, null);
  assert.deepEqual(offer(SUN, 10, 9, 2).down2, { to: 8, packs: bonus(10) + (BIG - 1) * bonus(9) });  // 9 already reached
  assert.deepEqual(offer(SUN, 10, 8, 2).down2, { to: 8, packs: bonus(10) });       // both already reached
  assert.deepEqual(offer(SUN, 3, 3, 0.9).down2, { to: 1, packs: 15 + 10 });
  assert.equal(offer(SUN, 2, 2, 0).down2, null);                   // below 0 is not possible
  assert.equal(offer(SUN, 2, 2, 0).up, 3);
  const g = { minBase: 10, extra: 0 };
  assert.deepEqual(choose(g, o, 'down2'), { base: 8, packs: o.down2.packs });
  assert.equal(g.minBase, 8); assert.equal(g.extra, o.down2.packs);
  assert.deepEqual(choose({ minBase: 10, extra: 0 }, offer(SUN, 10, 10, 9), 'down2').packs, bonus(10));  // not offered: keep
});

test('sunday bonus: choosing, and a Sunday left without a choice', () => {
  const w = world(10); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);  // Tuesday
  assert.equal(g.week, '2026-12-20');
  const wk = { base: 10, startK: '2026-12-22', countIn: daily(() => 0) };
  assert.equal(settleWeeks(g, am(SAT), wk), null);
  const o = settleWeeks(g, am(SUN), wk);
  assert.equal(o.day, SUN); assert.equal(o.avg, 0);
  const r = choose(g, o, 'down');
  assert.deepEqual(r, { base: 9, packs: BIG * bonus(9) });
  assert.equal(g.minBase, 9); assert.equal(g.extra, WELCOME_PACKS + r.packs);
  assert.equal(settleWeeks(g, am(SUN), { ...wk, base: 9 }), null);     // chosen: no offer again
  const e = g.extra;
  assert.equal(settleWeeks(g, am('2027-01-11'), { ...wk, base: 9 }), null);  // two Sundays missed: one bonus
  assert.equal(g.extra, e + bonus(9)); assert.equal(g.week, '2027-01-10');
  const up = choose(g, offer('2027-01-17', 9, 9, 8), 'up');
  assert.deepEqual(up, { base: 10, packs: 0 });
});

test('sunday bonus: a game started on Sunday waits for the next one', () => {
  const w = world(10); const g = newGame(new Date(2026, 11, 20, 9).getTime(), w.ctx);
  assert.equal(settleWeeks(g, am('2026-12-20'), { base: 10, startK: '2026-12-20', countIn: daily(() => 0) }), null);
  assert.equal(g.extra, WELCOME_PACKS);
  assert.ok(settleWeeks(g, am(SUN), { base: 10, startK: '2026-12-20', countIn: daily(() => 0) }));
});

test('sunday bonus: going up from 0 is starting only if the average was never above 0', () => {
  assert.equal(offer(SUN, 0, 0, 0).smoked, false);
  assert.equal(offer(SUN, 0, 0, 0, true).smoked, true);
  assert.equal(offer(SUN, 3, 3, 0).smoked, true);
  const w = world(0); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  g.maxBase = 0;
  const wk = { base: 0, startK: '2026-12-22', countIn: daily(() => 0) };
  assert.equal(settleWeeks(g, am(SUN), wk).smoked, false);
  assert.equal(offer(SUN, 0, 0, 0).up, null);
  assert.equal(offer(SUN, 0, 0, 0.5).up, 1);
  choose(g, offer(SUN, 0, 0, 0.5), 'up');
  assert.equal(g.maxBase, 1);
  assert.equal(settleWeeks(g, am('2027-01-03'), wk).smoked, true);
});

test('sunday bonus: keeping pays the bonus of the week actually smoked, when that is smaller', () => {
  assert.equal(offer(SUN, 0, 0, 3).keep, bonus(3));
  assert.equal(offer(SUN, 0, 0, 0.9).keep, bonus(0));   // rounded down
  assert.equal(offer(SUN, 5, 5, 2).keep, bonus(5));     // smoking less never gives less than the average's
  const w = world(0); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  const e = g.extra;
  settleWeeks(g, am('2027-01-04'), { base: 0, startK: '2026-12-22', countIn: daily(() => 3) });   // two Sundays missed: one bonus
  assert.equal(g.extra, e + bonus(3));
});

test('extra packs stop at MAX_EXTRA', async () => {
  const { MAX_EXTRA } = await import('../js/appsettings.js');
  const w = world(10); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  g.extra = MAX_EXTRA - 1;
  choose(g, offer(SUN, 10, 10, 2), 'keep');
  assert.equal(g.extra, MAX_EXTRA);
});

test('sunday bonus: no going up past MAX_BASE', async () => {
  const { MAX_BASE } = await import('../js/appsettings.js');
  const o = offer(SUN, MAX_BASE, MAX_BASE, 50);
  assert.equal(o.up, null);
  const g = { extra: 0, minBase: MAX_BASE };
  assert.deepEqual(choose(g, o, 'up'), { base: MAX_BASE, packs: bonus(MAX_BASE) });
});

test('sunday bonus: Sundays missed in a row give only the biggest of their bonuses', () => {
  const w = world(3); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);   // Tuesday, average 3
  // Weeks to 3 Jan: 5 a day (bonus of 5); to 10 Jan: 0 a day (bonus of 3, bigger); to 17 Jan: 10 a day (smaller).
  const per = k => k < '2027-01-04' ? 5 : k < '2027-01-11' ? 0 : 10;
  const wk = { base: 3, startK: '2026-12-22', countIn: daily(per) };
  const e = g.extra;
  settleWeeks(g, am('2027-01-04'), wk);                                  // 27 Dec and 3 Jan missed
  assert.equal(g.extra, e + bonus(5));
  settleWeeks(g, am('2027-01-11'), wk);                                  // opened in between: 10 Jan, same run
  assert.equal(g.extra, e + bonus(3));                               // only what the bigger bonus adds
  settleWeeks(g, am('2027-01-18'), wk);                                  // 17 Jan: smaller, nothing more
  assert.equal(g.extra, e + bonus(3));
  // A choice ends the run: the next missed Sunday is paid in full.
  choose(g, offer('2027-01-24', 3, 3, 10), 'keep');
  const f = g.extra;
  settleWeeks(g, am('2027-02-01'), { ...wk, countIn: daily(() => 10) });
  assert.equal(g.extra, f + bonus(10));
});

test('automatic bonus: what arrives without a choice adds up, to be told once', () => {
  const w = world(10); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  const wk = { base: 10, startK: '2026-12-22', countIn: daily(() => 0) };
  assert.equal(g.autoPacks, undefined);
  settleWeeks(g, am('2027-01-11'), wk);                      // three Sundays missed in a row: one bonus
  assert.equal(g.autoPacks, bonus(10));
  delete g.autoPacks;                                        // told
  settleWeeks(g, am('2027-01-11'), wk);
  settleWeeks(g, am('2027-01-18'), wk);                      // same run, nothing more to give: nothing to tell
  assert.equal(g.autoPacks, undefined);
});

test('automatic bonus: only what really arrives under MAX_EXTRA is told', async () => {
  const { MAX_EXTRA } = await import('../js/appsettings.js');
  const w = world(10); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  g.extra = MAX_EXTRA - 1;
  settleWeeks(g, am('2027-01-04'), { base: 10, startK: '2026-12-22', countIn: daily(() => 0) });
  assert.equal(g.autoPacks, 1);
});

test('automatic bonus: a save from before, with a run of missed Sundays, has nothing to tell', () => {
  const w = world(10); const g = newGame(new Date(2026, 11, 22, 9).getTime(), w.ctx);
  g.week = '2027-01-03'; g.skip = { day: '2027-01-03', packs: bonus(10) };
  settleWeeks(g, am('2027-01-05'), { base: 10, startK: '2026-12-22', countIn: daily(() => 0) });
  assert.equal(g.autoPacks, undefined);
});

test('automatic bonus: the offer left on screen is told too', () => {
  const g = { extra: 3, minBase: 10, week: '2026-12-20' };
  autoKeep(g, offer(SUN, 10, 10, 2));
  assert.equal(g.autoPacks, bonus(10));
  assert.equal(g.extra, 3 + bonus(10));
  assert.equal(g.week, SUN);
});
