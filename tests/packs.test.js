import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tick, pending, hoursToNext, takePack, owed, progress, dayPenalty, BASE_H, MAX_PENDING, MAX_TIMER_H, WELCOME_PACKS } from '../js/packs.js';
import fs from 'node:fs';
import { rollPack, addToCollection, craft, craftCost, SLOTS } from '../js/cards.js';
import { key, HOUR } from '../js/util.js';

// A tiny world: smokes per day, smoke-free days, today's date drives "est".
function world(media = 6) {
  const w = { media, smokes: [], free: {} };
  w.count = k => w.smokes.filter(t => key(t) === k).length;
  w.ctx = {
    media,
    charge: (k, now) => {
      if (w.start && k < w.start) return null;
      const n = w.count(k);
      if (k < key(now) && n === 0 && !w.free[k]) return { n: 0, est: true };
      return { n, est: false };
    },
  };
  return w;
}
const T0 = new Date(2026, 11, 20, 8, 0).getTime(); // Sunday 08:00
const at = h => T0 + h * HOUR;
// Old timer tests start with a single pending pack, as if the other welcome packs were opened.
const fresh = (t, w) => { const g = newGame(t, w.ctx); g.opened = WELCOME_PACKS - 1; return g; };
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
  assert.equal(g.earned - WELCOME_PACKS, 2);
  const w2 = world(6); w2.free['2026-12-21'] = 1;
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
  const w = world(6); w.free['2026-12-21'] = 1; const g = fresh(T0, w); g.opened = g.earned;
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
  const w = world(6); w.free['2026-12-20'] = 1; const g = fresh(T0, w);
  tick(g, at(18), w.ctx); assert.equal(pending(g), MAX_PENDING);
  assert.equal(hoursToNext(g), null);
  tick(g, at(20), w.ctx); close(g.prog, 0);
  w.smokes.push(at(20)); tick(g, at(20), w.ctx); close(g.prog, -cost(1));
  takePack(g); tick(g, at(21), w.ctx);
  close(g.prog, 1 - cost(1));                      // the 2h paused were not counted
});

test('an unrecorded day is charged at midnight and refunded when marked free', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  const mid = new Date(2026, 11, 21).getTime();
  tick(g, mid, w.ctx);                    // Sunday ends: nothing recorded after start? T0 day had no smokes
  close(g.prog, 4 - 6);                   // 16h -> 2 packs + 4h, then Sunday costs 12h: 6h on this pack
  close(owed(g), 12);                     // and 6h on the next one
  w.free['2026-12-20'] = 1; tick(g, mid, w.ctx);
  close(g.prog, 4); close(owed(g), 0);
});

test('adding a cigarette to an estimated day replaces the estimate', () => {
  const w = world(6); const g = fresh(T0, w);
  const mid = new Date(2026, 11, 21, 9).getTime();
  const total = () => g.earned * BASE_H + g.prog - g.debt; // progress including packs earned
  tick(g, mid, w.ctx); const p = total();
  w.smokes.push(at(2)); tick(g, mid, w.ctx);   // a smoke on Sunday, added on Monday
  close(total() - p, 12 - cost(1));
  g.opened = g.earned;                         // (packs stay earned)
  w.smokes.pop(); tick(g, mid, w.ctx);         // deleted again: the estimate is charged back
  close(total() - p, 0);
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

test('ensure: a pack without the rarity gets it in the last slot', () => {
  const p = rollPack(CAT, () => 0.99, { ensure: 3 });          // 0.99 never draws an Epic by itself
  assert.deepEqual(p.map(c => c.rarity), [0, 0, 0, 1, 3]);
  for (let i = 0; i < 200; i++) assert.ok(rollPack(CAT, Math.random, { ensure: 3 }).some(c => c.rarity === 3));
});

test('welcome: 5 packs, clock waits until fewer than 4', () => {
  const w = world(); const g = newGame(T0, w.ctx);
  assert.equal(pending(g), WELCOME_PACKS);
  assert.equal(hoursToNext(g), null);
  tick(g, at(3), w.ctx); assert.equal(pending(g), 5);
  takePack(g); takePack(g); tick(g, at(4), w.ctx);
  close(hoursToNext(g), 5);                   // the clock restarted once fewer than 4 were waiting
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
