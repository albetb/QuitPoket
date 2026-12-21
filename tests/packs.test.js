import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tick, pending, toOpen, packsOpened, hoursToNext, takePack, owed, progress, dayPenalty, BASE_H, MAX_PENDING, MAX_TIMER_H, WELCOME_PACKS } from '../js/packs.js';
import { bonus, bonusRows, weekAvg, offer, settleWeeks, choose, sundayOf, BIG } from '../js/weekly.js';
import { easter, holidayOn, holidayGift, claimHoliday, HOLIDAY_PACKS } from '../js/holidays.js';
import fs from 'node:fs';
import { rollPack, addToCollection, craft, craftCost, SLOTS, PITY, pityDue, countDry } from '../js/cards.js';
import { key, HOUR, fmtDur } from '../js/util.js';

// A tiny world: smokes per day; a day with nothing recorded counts as zero.
function world(media = 6) {
  const w = { media, smokes: [] };
  w.count = k => w.smokes.filter(t => key(t) === k).length;
  w.ctx = {
    media,
    charge: k => (w.start && k < w.start ? null : { n: w.count(k) }),
  };
  return w;
}
const T0 = new Date(2026, 11, 20, 8, 0).getTime(); // Sunday 08:00
const at = h => T0 + h * HOUR;
// Timer tests start with a single timer pack waiting and no extra packs.
const fresh = (t, w) => { const g = newGame(t, w.ctx); g.extra = 0; g.earned = 1; return g; };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const cost = n => dayPenalty(n, 6);      // a day's penalty for n cigarettes, average 6

test('one pending pack, then a pack every 6 hours', () => {
  const w = world(); const g = fresh(T0, w);
  assert.equal(pending(g), 1);
  tick(g, at(5.9), w.ctx); assert.equal(pending(g), 1);
  tick(g, at(6), w.ctx); assert.equal(pending(g), 2);
  tick(g, at(12.5), w.ctx); assert.equal(pending(g), 3);
  close(hoursToNext(g), 5.5);
});

test('each cigarette of the day costs more than the one before; the average costs 12h', () => {
  close(dayPenalty(10, 10), 12);
  close(dayPenalty(1, 10) * 60, 39.6);                       // the 1st: 40 min (72 flat)
  close((dayPenalty(10, 10) - dayPenalty(9, 10)) * 60, 104.4); // the 10th: 1h44
  for (let i = 1; i < 30; i++) assert.ok(cost(i + 1) - cost(i) > cost(i) - cost(i - 1));
  close(dayPenalty(3, 0), dayPenalty(3, 1));                 // no average: like 1
});

test('a cigarette pushes the timer back and can create debt', () => {
  const w = world(6); const g = fresh(T0, w);
  tick(g, at(5.5), w.ctx);               // 30 min to the next pack
  w.smokes.push(at(5.5)); tick(g, at(5.5), w.ctx);
  close(hoursToNext(g), 0.5 + cost(1));
  w.smokes.push(at(5.5), at(5.5), at(5.5)); tick(g, at(5.5), w.ctx);
  close(g.prog, 5.5 - 6);                // 4 cigarettes = 6.67h, 6h on this pack: debt
  close(hoursToNext(g), MAX_TIMER_H - 5.5);
  close(owed(g), cost(4));
});

test('smoking exactly the average yields 2 packs a day, a smoke-free day yields 4', () => {
  const d2 = new Date(2026, 11, 21).getTime(), d3 = d2 + 24 * HOUR;
  const w = world(6); const g = newGame(d2, w.ctx); g.opened = g.earned;
  for (let i = 0; i < 6; i++) { const t = d2 + (i * 4 + 1) * HOUR; tick(g, t, w.ctx); w.smokes.push(t); tick(g, t, w.ctx); g.opened = g.earned; }
  tick(g, d3, w.ctx);
  assert.equal(g.earned, 2);
  const w2 = world(6);
  const g2 = newGame(d2, w2.ctx); g2.opened = g2.earned;
  tick(g2, d3, w2.ctx);
  assert.equal(pending(g2), 4);
});

test("time passed always counts: the user's example", () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  w.smokes.push(at(1)); tick(g, at(1), w.ctx);
  close(hoursToNext(g), 5 + cost(1));    // timer of 6h + penalty, 1h already passed
  close(progress(g), 1 / (6 + cost(1)));
});

test('one pack never takes more than 12h: the excess moves to the next packs', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  for (let i = 0; i < 5; i++) w.smokes.push(at(1));   // 9h10 of penalty
  tick(g, at(1), w.ctx);
  close(hoursToNext(g), MAX_TIMER_H - 1);
  close(owed(g), cost(5));
  tick(g, at(12), w.ctx); assert.equal(pending(g), 1);
  close(hoursToNext(g), BASE_H + cost(5) - 6);  // the next pack takes what is left
  close(owed(g), cost(5) - 6);
});

test('penalty beyond 4 packs is dropped', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  for (let i = 0; i < 18; i++) w.smokes.push(at(1));  // 72h of penalty
  tick(g, at(1), w.ctx);
  close(owed(g), MAX_PENDING * (MAX_TIMER_H - BASE_H));
  close(hoursToNext(g), MAX_TIMER_H - 1);
  tick(g, at(1 + 4 * MAX_TIMER_H), w.ctx);
  assert.equal(pending(g), 4); close(owed(g), 0);
});

test('a refund gives back what the day added, never more', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  for (let i = 0; i < 18; i++) w.smokes.push(at(1));  // 72h, only 24h counted
  tick(g, at(1), w.ctx);
  w.smokes.length = 0; tick(g, at(1), w.ctx);         // all deleted: 24h back, not 72h
  close(owed(g), 0); close(hoursToNext(g), BASE_H - 1);
  const w2 = world(6); const g2 = fresh(T0, w2); g2.opened = g2.earned;
  w2.smokes.push(at(1)); tick(g2, at(1), w2.ctx);
  tick(g2, at(9), w2.ctx); assert.equal(pending(g2), 1);  // the penalty was served with that pack
  w2.smokes.pop(); tick(g2, at(9), w2.ctx);
  close(hoursToNext(g2), 3);                               // served already: back as progress
});

test('adding many cigarettes and deleting them changes nothing, even with yesterday\'s penalty waiting', () => {
  // Yesterday heavy (penalty on this pack and the next ones), a few today, then +20 and -20 one at a time.
  const play = trick => {
    const w = world(6); const g = fresh(T0, w);
    for (const h of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) { w.smokes.push(at(h)); tick(g, at(h), w.ctx); }
    for (const h of [25, 26]) { w.smokes.push(at(h)); tick(g, at(h), w.ctx); }
    tick(g, at(27), w.ctx);
    if (trick) {
      for (let i = 0; i < 20; i++) { w.smokes.push(at(27)); tick(g, at(27), w.ctx); }
      for (let i = 0; i < 20; i++) { w.smokes.pop(); tick(g, at(27), w.ctx); }
    }
    const state = { prog: g.prog, pen: g.pen, debt: g.debt, pending: pending(g) };
    const arrivals = [];
    for (let h = 28; h <= 27 + 72; h++) { tick(g, at(h) + 1000, w.ctx); while (pending(g) > 0) { arrivals.push(h); takePack(g); } }
    return { state, arrivals };
  };
  const a = play(false), b = play(true);
  for (const f of ['prog', 'pen', 'debt']) close(a.state[f], b.state[f]);
  assert.equal(a.state.pending, b.state.pending);
  assert.deepEqual(b.arrivals, a.arrivals);
  assert.ok(a.state.pen > 0);                     // yesterday's penalty really was waiting
});

test('undoing cigarettes dropped by the caps gives nothing back', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  for (let i = 0; i < 10; i++) { w.smokes.push(at(1)); tick(g, at(1), w.ctx); }
  close(owed(g), 24);                                  // cost(9) = 22.5: the 10th adds only 1.5
  const before = owed(g);
  for (let i = 0; i < 3; i++) { w.smokes.push(at(1)); tick(g, at(1), w.ctx); }
  close(owed(g), before);                              // 3 more: dropped
  for (let i = 0; i < 3; i++) { w.smokes.pop(); tick(g, at(1), w.ctx); }
  close(owed(g), before);                              // undone: nothing back
  w.smokes.pop(); tick(g, at(1), w.ctx);
  close(owed(g), cost(9));                             // the 10th: only the 1.5 it added
  w.smokes.length = 0; tick(g, at(1), w.ctx);
  close(owed(g), 0);
  close(hoursToNext(g), BASE_H - 1);
});

test('a cigarette added then undone on the first day gives its penalty back', () => {
  const w = world(6); w.smokes.push(at(-1), at(-1)); const g = fresh(T0, w); // 2 before the game
  w.smokes.push(at(1)); tick(g, at(1), w.ctx);
  close(owed(g), cost(3) - cost(2));
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 0);
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 0);  // before the game: nothing back
  close(hoursToNext(g), BASE_H - 1);
});

test('a game saved before the caps keeps its debt within them', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  delete g.pen; delete g.debt; g.prog = -40;
  tick(g, T0, w.ctx);
  close(owed(g), 24); close(hoursToNext(g), MAX_TIMER_H);
});

test('clock stops at 4 pending, smoking still adds debt', () => {
  const w = world(6); const g = fresh(T0, w);
  tick(g, at(18), w.ctx); assert.equal(pending(g), MAX_PENDING);
  assert.equal(hoursToNext(g), null);
  tick(g, at(20), w.ctx); close(g.prog, 0);
  w.smokes.push(at(20)); tick(g, at(20), w.ctx); close(g.prog, -cost(1));
  takePack(g); tick(g, at(21), w.ctx);
  close(g.prog, 1 - cost(1));                      // the 2h paused were not counted
});

test('an unrecorded day counts as zero: nothing is charged at midnight', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, new Date(2026, 11, 21).getTime(), w.ctx);
  close(g.prog, 4); close(owed(g), 0);   // 16h -> 2 packs + 4h
});

test('a cigarette added to a past day is charged when added, and refunded when deleted', () => {
  const w = world(6); const g = fresh(T0, w);
  const mid = new Date(2026, 11, 21, 9).getTime();
  const total = () => g.earned * BASE_H + g.prog - g.debt; // progress including packs earned
  tick(g, mid, w.ctx); const p = total();
  w.smokes.push(at(2)); tick(g, mid, w.ctx);   // a smoke on Sunday, added on Monday
  close(total() - p, -cost(1));
  w.smokes.pop(); tick(g, mid, w.ctx);
  close(total() - p, 0);
});

test('a game saved before the extra packs: estimated days stay served, the bonus starts next Sunday', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  delete g.extra; delete g.xOpened; delete g.week; delete g.minBase;
  g.charged['2026-12-19'] = { n: 0, est: true, s: [[12, 0]] };
  const mon = new Date(2026, 11, 21, 9).getTime();
  tick(g, mon, w.ctx);
  assert.equal(g.extra, 0); assert.equal(g.week, '2026-12-20'); assert.equal(g.minBase, 6);
  assert.deepEqual(g.charged['2026-12-19'], { n: 0, s: [] });
  close(owed(g), 0);                     // no refund for the estimate
});

test('days before the start date are neither charged nor refunded', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  w.smokes.push(at(1)); tick(g, at(1), w.ctx); close(owed(g), cost(1));
  w.start = '2026-12-21';                        // start moved to Monday
  w.smokes.push(at(1), at(1)); tick(g, at(1), w.ctx);
  close(owed(g), cost(1));                       // added on Sunday: no penalty
  w.smokes.length = 0; tick(g, at(1), w.ctx);
  close(owed(g), cost(1));                             // and no refund either
  tick(g, at(17), w.ctx); close(owed(g), 0);     // Sunday is not estimated at midnight
});

test('packs already earned are never taken back', () => {
  const w = world(6); const g = fresh(T0, w);
  tick(g, at(12), w.ctx); const e = g.earned;
  for (let i = 0; i < 30; i++) w.smokes.push(at(12));
  tick(g, at(12), w.ctx);
  assert.equal(g.earned, e);
  assert.ok(g.prog < 0);
});

const CAT = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url)));

test('catalog: 111 cards, quotas 29/29/28/20/5, levels 0-6', () => {
  assert.equal(CAT.length, 111);
  assert.deepEqual([0, 1, 2, 3, 4].map(r => CAT.filter(c => c.rarity === r).length), [29, 29, 28, 20, 5]);
  for (const c of CAT) for (const v of Object.values(c.stats)) assert.ok(v >= 0 && v <= 6, c.name);
  const avg = r => { const l = CAT.filter(c => c.rarity === r); return l.reduce((s, c) => s + c.score, 0) / l.length; };
  for (let r = 1; r < 5; r++) assert.ok(avg(r) > avg(r - 1), 'higher rarity, higher average stats');
});

test('pull rates: three commons, then slot 4 and slot 5 odds', () => {
  const n = 200000, cnt = [Array(5).fill(0), Array(5).fill(0)];
  for (let i = 0; i < n; i++) {
    const p = rollPack(CAT);
    assert.ok(p.slice(0, 3).every(c => c.rarity === 0));
    // order is sorted, so count rarities of the two last-slot cards as a multiset
    cnt[0][p[3].rarity]++; cnt[1][p[4].rarity]++;
  }
  const all = cnt[0].map((v, i) => (v + cnt[1][i]) / n);
  const near = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
  near(all[4], 0.011, 0.002);   // R5: 0.1% + 1%
  near(all[3], 0.11, 0.005);    // R4: 1% + 10%
  near(all[2], 0.05 + 0.89, 0.01);
  near(all[1], 0.939, 0.01);
  assert.equal(SLOTS.length, 5);
});

test('guaranteed top rarity in the last slot', () => {
  for (let i = 0; i < 200; i++) assert.equal(rollPack(CAT, Math.random, { guaranteeTop: true })[4].rarity, 4);
});

test('pity: the 100th pack in a row without a Legendary card holds one', () => {
  const g = {}, noLeg = rollPack(CAT, () => 0.99), leg = rollPack(CAT, Math.random, { guaranteeTop: true });
  for (let i = 1; i < PITY; i++) { assert.equal(pityDue(g), false, `pack ${i}`); countDry(g, noLeg); }
  assert.equal(pityDue(g), true);                    // the 100th
  countDry(g, leg);
  assert.equal(g.dry, 0); assert.equal(pityDue(g), false);
  for (let i = 0; i < 50; i++) countDry(g, noLeg);
  countDry(g, leg);                                  // a Legendary card drawn by luck resets it too
  assert.equal(g.dry, 0);
});

test('ensure: a pack without the rarity gets it in the last slot', () => {
  const p = rollPack(CAT, () => 0.99, { ensure: 3 });          // 0.99 never draws an Epic by itself
  assert.deepEqual(p.map(c => c.rarity), [0, 0, 0, 1, 3]);
  for (let i = 0; i < 200; i++) assert.ok(rollPack(CAT, Math.random, { ensure: 3 }).some(c => c.rarity === 3));
});

test('welcome: 5 extra packs, the clock runs; timer packs are opened first', () => {
  const w = world(); const g = newGame(T0, w.ctx);
  assert.equal(pending(g), 0); assert.equal(g.extra, WELCOME_PACKS); assert.equal(toOpen(g), WELCOME_PACKS);
  close(hoursToNext(g), BASE_H);
  tick(g, at(6), w.ctx); assert.equal(pending(g), 1); assert.equal(toOpen(g), 6);
  takePack(g); assert.equal(pending(g), 0); assert.equal(g.extra, 5);
  takePack(g); assert.equal(g.extra, 4); assert.equal(packsOpened(g), 2);
  for (let i = 0; i < 4; i++) assert.ok(takePack(g));
  assert.equal(takePack(g), false);
});

// ---- Sunday bonus ----
const SUN = '2026-12-27', SAT = '2026-12-26';

test('sunday bonus: amounts, lower averages get more', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 10, 11, 20, 21, 40].map(bonus), [16, 10, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2]);
  assert.equal(sundayOf('2026-12-21'), '2026-12-20');
  assert.equal(sundayOf('2026-12-20'), '2026-12-20');
});

test('sunday bonus table: rows cover every average without gaps and agree with bonus()', () => {
  const rows = bonusRows();
  assert.deepEqual(rows.map(r => [r.from, r.to, r.packs]),
    [[0, 0, 16], [1, 1, 10], [2, 2, 8], [3, 3, 7], [4, 4, 6], [5, 5, 5], [6, 10, 4], [11, 20, 3], [21, null, 2]]);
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

test('cards: duplicates become dust, crafting', () => {
  const cat = [{ id: 1, rarity: 0 }, { id: 2, rarity: 1 }, { id: 3, rarity: 4 }];
  const g = { coll: {}, dust: 0 };
  const pack = rollPack(cat, () => 0.99);          // slots 1-3 common, 4 -> R2, 5 -> R3 (empty) falls to R2
  assert.equal(pack.length, 5);
  const res = addToCollection(g, pack);
  assert.equal(res.filter(r => r.isNew).length, 2);
  assert.equal(g.dust, 2 * 1 + 1 * 4);
  assert.equal(craft(g, cat[2]), false);           // costs 2560
  g.dust = craftCost(4);
  assert.equal(craft(g, cat[2]), true);
  assert.equal(g.dust, 0);
});

// ---- Holiday gift ----

test('holidays: Easter by year, the fixed days, nothing else', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2038].map(easter), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']);
  assert.equal(holidayOn('2026-12-25'), 'christmas');
  assert.equal(holidayOn('2027-03-28'), 'easter');
  assert.equal(holidayOn('2027-08-15'), 'ferragosto');
  assert.equal(holidayOn('2027-10-31'), 'halloween');
  assert.equal(holidayOn('2026-04-05'), 'easter');
  assert.equal(holidayOn('2027-04-05'), null);
  assert.equal(holidayOn('2026-12-24'), null);
});

test('holidays: the gift is taken once per holiday, every year', () => {
  const g = { extra: 0 };
  assert.equal(holidayGift(g, '2026-12-24'), null);
  const h = holidayGift(g, '2026-12-25');
  assert.deepEqual(h, { id: 'christmas', day: '2026-12-25' });
  assert.equal(claimHoliday(g, h), HOLIDAY_PACKS);
  assert.equal(claimHoliday(g, h), 0);
  assert.equal(g.extra, HOLIDAY_PACKS);
  assert.equal(holidayGift(g, '2026-12-25'), null);
  assert.deepEqual(holidayGift(g, '2027-12-25'), { id: 'christmas', day: '2027-12-25' });
});

test('a cigarette shows the same minutes when added and when deleted', () => {
  // Timer sums leave tiny errors around whole minutes: they must not add a minute to one side only.
  assert.equal(fmtDur(320.00000000000006 / 60), fmtDur(320 / 60));
  assert.equal(fmtDur(70 / 60 + 1e-12), fmtDur(70 / 60));
  assert.notEqual(fmtDur(70.5 / 60), fmtDur(70 / 60));      // a real half minute still rounds up
  for (let m = 0; m <= 24; m++) for (let n = 0; n < 20; n++) {
    const w = world(m); const g = fresh(T0, w);
    tick(g, at(1), w.ctx);                          // time passing is not part of the jump
    for (let i = 0; i < n; i++) { w.smokes.push(at(1)); tick(g, at(1), w.ctx); }
    const total = () => g.earned * BASE_H + g.prog - g.debt;
    let b = total(); w.smokes.push(at(1)); tick(g, at(1), w.ctx); const up = b - total();
    b = total(); w.smokes.pop(); tick(g, at(1), w.ctx); const down = total() - b;
    assert.equal(fmtDur(up), fmtDur(down), `media ${m}, cigarette ${n + 1}`);
  }
});
