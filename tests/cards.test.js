// The catalogue and the cards (cards.js): quotas, pull rates, pity, dust and crafting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { expireNew, pullGroups, rollPack, addToCollection, craft, craftCost, pityDue, countDry, STAT_MAX } from '../js/cards.js';
import { SLOTS, PITY, MAX_DUST } from '../js/appsettings.js';

const CAT = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url)));

test('catalog: 111 cards, quotas 29/29/28/20/5, levels 0-5', () => {
  assert.equal(CAT.length, 111);
  assert.deepEqual([0, 1, 2, 3, 4].map(r => CAT.filter(c => c.rarity === r).length), [29, 29, 28, 20, 5]);
  for (const c of CAT) for (const v of Object.values(c.stats)) assert.ok(v >= 0 && v <= STAT_MAX, c.name);
  const avg = r => { const l = CAT.filter(c => c.rarity === r); return l.reduce((s, c) => s + c.score, 0) / l.length; };
  for (let r = 1; r < 5; r++) assert.ok(avg(r) > avg(r - 1), 'higher rarity, higher average stats');
});

test('catalog: every card has a chemical family named in every language, and no family is empty', async () => {
  const langs = await Promise.all(['it', 'en', 'es'].map(l => import(`../locales/${l}.js`).then(m => m.default)));
  const names = Object.keys(langs[0]).filter(k => k.startsWith('family.')).map(k => k.slice(7));
  for (const c of CAT) assert.ok(names.includes(c.family), `${c.id} ${c.name}: ${c.family}`);
  for (const f of names) {
    assert.ok(CAT.some(c => c.family === f), `family.${f} has no card`);
    for (const l of langs) assert.ok(l['family.' + f], `family.${f} missing in a language`);
  }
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
  near(all[4], 0.012, 0.002);   // R5: 0.2% + 1%
  near(all[3], 0.11, 0.005);    // R4: 1% + 10%
  near(all[2], 0.05 + 0.89, 0.01);
  near(all[1], 0.938, 0.01);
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

test('cards: dust stops at MAX_DUST', () => {
  const g = { coll: { 1: 1 }, dust: MAX_DUST - 1 };
  addToCollection(g, [{ id: 1, rarity: 0 }, { id: 1, rarity: 0 }]);
  assert.equal(g.dust, MAX_DUST);
});

test('pullGroups: the pull rates of every slot, from the config, each adding up to 1', () => {
  const groups = pullGroups();
  assert.equal(groups[0].from, 0);
  assert.equal(groups.at(-1).to, SLOTS.length - 1);
  for (const g of groups) assert.ok(Math.abs(g.odds.reduce((s, [, p]) => s + p, 0) - 1) < 1e-9);
  for (const slot of SLOTS) {
    const g = groups.find(x => SLOTS.indexOf(slot) >= x.from && SLOTS.indexOf(slot) <= x.to);
    for (const [r, p] of slot.odds) assert.equal(g.odds.find(o => o[0] === r)[1], p);
  }
});

test('expireNew: cards obtained before the last 6 am lose the new marker', () => {
  const at = (d, h) => new Date(2026, 0, d, h).getTime();
  const g = { seen: { 1: at(10, 23), 2: at(11, 7), 3: 0 } };
  assert.equal(expireNew(g, at(11, 5)), true);   // 5 am: the cut is 6 am of the 10th
  assert.deepEqual(Object.keys(g.seen), ['1', '2']);
  assert.equal(expireNew(g, at(11, 8)), true);   // 8 am: the cut is 6 am of the 11th
  assert.deepEqual(Object.keys(g.seen), ['2']);
  assert.equal(expireNew(g, at(11, 9)), false);
});
