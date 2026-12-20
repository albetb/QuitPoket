import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tick, pending, hoursToNext, takePack, BASE_H, MAX_PENDING } from '../js/packs.js';
import { rollPack, addToCollection, craft, rarityOf, craftCost } from '../js/cards.js';
import { key, HOUR } from '../js/util.js';

// A tiny world: smokes per day, smoke-free days, today's date drives "est".
function world(media = 6) {
  const w = { media, smokes: [], free: {} };
  w.count = k => w.smokes.filter(t => key(t) === k).length;
  w.ctx = {
    media,
    charge: (k, now) => {
      const n = w.count(k);
      if (k < key(now) && n === 0 && !w.free[k]) return { n: 0, est: true };
      return { n, est: false };
    },
  };
  return w;
}
const T0 = new Date(2026, 11, 20, 8, 0).getTime(); // Sunday 08:00
const at = h => T0 + h * HOUR;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('welcome pack and a pack every 6 hours', () => {
  const w = world(); const g = newGame(T0, w.ctx);
  assert.equal(pending(g), 1);
  tick(g, at(5.9), w.ctx); assert.equal(pending(g), 1);
  tick(g, at(6), w.ctx); assert.equal(pending(g), 2);
  tick(g, at(12.5), w.ctx); assert.equal(pending(g), 3);
  close(hoursToNext(g), 5.5);
});

test('a cigarette costs 12h / average and can create debt', () => {
  const w = world(6); const g = newGame(T0, w.ctx);
  tick(g, at(5.5), w.ctx);               // 30 min to the next pack
  w.smokes.push(at(5.5)); tick(g, at(5.5), w.ctx);
  close(hoursToNext(g), 2.5);            // 0.5 + 2h penalty
  close(g.prog, 3.5);
  w.smokes.push(at(5.5), at(5.5)); tick(g, at(5.5), w.ctx);
  close(g.prog, -0.5);                   // debt
  close(hoursToNext(g), 6.5);
});

test('smoking exactly the average yields 2 packs a day, a smoke-free day yields 4', () => {
  const d2 = new Date(2026, 11, 21).getTime(), d3 = d2 + 24 * HOUR;
  const w = world(6); const g = newGame(d2, w.ctx); g.opened = g.earned;
  for (let i = 0; i < 6; i++) { const t = d2 + (i * 4 + 1) * HOUR; tick(g, t, w.ctx); w.smokes.push(t); tick(g, t, w.ctx); g.opened = g.earned; }
  tick(g, d3, w.ctx);
  assert.equal(g.earned - 1, 2);
  const w2 = world(6); w2.free['2026-12-21'] = 1;
  const g2 = newGame(d2, w2.ctx); g2.opened = g2.earned;
  tick(g2, d3, w2.ctx);
  assert.equal(pending(g2), 4);
});

test('beyond twice the average the penalty keeps growing', () => {
  const w = world(6); const g = newGame(T0, w.ctx); g.opened = 1;
  for (let i = 0; i < 18; i++) w.smokes.push(at(1));
  tick(g, at(1), w.ctx);
  close(g.prog, 1 - 36);
});

test('clock stops at 4 pending, smoking still adds debt', () => {
  const w = world(6); w.free['2026-12-20'] = 1; const g = newGame(T0, w.ctx);
  tick(g, at(18), w.ctx); assert.equal(pending(g), MAX_PENDING);
  assert.equal(hoursToNext(g), null);
  tick(g, at(20), w.ctx); close(g.prog, 0);
  w.smokes.push(at(20)); tick(g, at(20), w.ctx); close(g.prog, -2);
  takePack(g); tick(g, at(21), w.ctx);
  close(g.prog, -1);                      // the 2h paused were not counted
});

test('an unrecorded day is charged at midnight and refunded when marked free', () => {
  const w = world(6); const g = newGame(T0, w.ctx); g.opened = 1;
  const mid = new Date(2026, 11, 21).getTime();
  tick(g, mid, w.ctx);                    // Sunday ends: nothing recorded after start? T0 day had no smokes
  const p = g.prog;
  close(p, 4 - 12);                       // 16h -> 2 packs + 4h, then Sunday costs 12h
  w.free['2026-12-20'] = 1; tick(g, mid, w.ctx);
  close(g.prog - p, 12);
});

test('adding a cigarette to an estimated day replaces the estimate', () => {
  const w = world(6); const g = newGame(T0, w.ctx);
  const mid = new Date(2026, 11, 21, 9).getTime();
  const total = () => g.earned * BASE_H + g.prog; // progress including packs earned
  tick(g, mid, w.ctx); const p = total();
  w.smokes.push(at(2)); tick(g, mid, w.ctx);   // a smoke on Sunday, added on Monday
  close(total() - p, 12 - 2);
  g.opened = g.earned;                         // (packs stay earned)
  w.smokes.pop(); tick(g, mid, w.ctx);         // deleted again: the estimate is charged back
  close(total() - p, 0);
});

test('packs already earned are never taken back', () => {
  const w = world(6); const g = newGame(T0, w.ctx);
  tick(g, at(12), w.ctx); const e = g.earned;
  for (let i = 0; i < 30; i++) w.smokes.push(at(12));
  tick(g, at(12), w.ctx);
  assert.equal(g.earned, e);
  assert.ok(g.prog < 0);
});

test('cards: rarity, duplicates become dust, crafting', () => {
  const cat = [
    { id: 1, stats: { cancer: 0 } }, { id: 2, stats: { cancer: 1, lungs: true } },
    { id: 3, stats: { cancer: 3, heart: true, repro: true } },
  ].map(c => ({ ...c, rarity: rarityOf(c) }));
  assert.deepEqual(cat.map(c => c.rarity), [0, 1, 4]);
  const g = { coll: {}, dust: 0 };
  const pack = rollPack(cat, () => 0);             // always common
  assert.equal(pack.length, 5);
  const res = addToCollection(g, pack);
  assert.equal(res.filter(r => r.isNew).length, 1);
  assert.equal(g.dust, 4);
  assert.equal(craft(g, cat[1]), false);           // costs 40
  g.dust = craftCost(1);
  assert.equal(craft(g, cat[1]), true);
  assert.equal(g.dust, 0);
});

test('empty rarity falls back to a lower one', () => {
  const cat = [{ id: 1, rarity: 0 }, { id: 2, rarity: 1 }];
  const pack = rollPack(cat, () => 0.999);         // would be legendary
  assert.ok(pack.every(c => c.rarity === 1));
});
