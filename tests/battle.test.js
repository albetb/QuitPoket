import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rng, shuffle, options, winOdds } from '../js/battle.js';
import { ENEMIES, BOSSES, BOSS, bossOf, enemyOf } from '../js/enemies.js';
import { STAT_MAX } from '../js/cards.js';
import { DECK_SIZE } from '../js/appsettings.js';
import { deckPower } from '../js/duel.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const byId = id => catalog.find(c => c.id === id);
test('battle: the same seed gives the same random numbers', () => {
  const draw = seed => { const r = rng(seed); return Array.from({ length: 20 }, r); };
  assert.deepEqual(draw(42), draw(42));
  assert.notDeepEqual(draw(42), draw(43));
  assert.ok(draw(7).every(x => x >= 0 && x < 1));
});

test('battle: shuffle keeps the cards, the seed decides the order', () => {
  const a = Array.from({ length: 10 }, (_, i) => i);
  assert.deepEqual(shuffle(a, rng(1)).sort((x, y) => x - y), a);
  assert.deepEqual(shuffle(a, rng(1)), shuffle(a, rng(1)));
  assert.deepEqual(a, Array.from({ length: 10 }, (_, i) => i)); // the original is untouched
});

test('battle: the attacker picks among statistics above 0; a card with none only has cancer', () => {
  assert.deepEqual(options(byId(80)), ['heart', 'repro', 'addict']); // nicotine
  assert.deepEqual(options(byId(39)), ['cancer']);                   // coumarin: all zero
  assert.deepEqual(options(byId(49)), ['cancer']);                   // diethylene glycol
});

test('battle: winOdds is the share of the catalogue a value beats', () => {
  const odds = winOdds(catalog);
  for (const k of Object.keys(odds)) {
    assert.equal(odds[k][0], 0);                          // a 0 beats nothing
    for (let v = 1; v <= STAT_MAX; v++) assert.ok(odds[k][v] >= odds[k][v - 1], k);
  }
  // Almost every card has 0 in heart: a 3 there beats far more cards than a 4 in cancer (cobalt, 38).
  assert.ok(odds.heart[3] > odds.cancer[4]);
});

test('enemies: every deck has 8 different real cards; the bosses 3 Legendary, 5 Epic or Rare', () => {
  for (const en of [...ENEMIES, ...BOSSES]) {
    assert.equal(en.cards.length, DECK_SIZE, en.id);
    assert.equal(new Set(en.cards).size, DECK_SIZE, en.id);
    assert.ok(en.cards.every(byId), en.id);
  }
  for (const bo of BOSSES) {
    const n = r => bo.cards.filter(id => byId(id).rarity === r).length;
    assert.deepEqual([n(4), n(3) + n(2)], [3, 5], bo.id);
  }
  // The strategy goes by the place (how hard the battles are is checked in hand.test.js, with the simulator).
  assert.deepEqual(ENEMIES.map(en => en.ai), ['rand', 'rand', 'rand', 'high', 'high', 'high', 'smart', 'smart', 'smart']);
  for (const bo of BOSSES) assert.ok(deckPower(bo.cards, byId) >= Math.max(...ENEMIES.map(en => deckPower(en.cards, byId))), bo.id);
});

test('enemies: the boss changes every day, in turn, the same for everyone on that date', () => {
  const days = ['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31', '2026-04-01']; // summer time on the 29th
  const seq = days.map(bossOf);
  for (let i = 1; i < seq.length; i++) assert.equal(seq[i], (seq[i - 1] + 1) % BOSSES.length);
  assert.equal(bossOf('2026-01-01'), 0);
  assert.equal(bossOf('2025-12-31'), BOSSES.length - 1);
  assert.equal(enemyOf(BOSS, '2026-01-02'), BOSSES[1]);
  assert.equal(enemyOf(0, '2026-01-02'), ENEMIES[0]);
  // A day each: in as many days as the bosses, all of them once, whatever day it starts from (over a year's end too).
  for (const from of [Date.UTC(2026, 11, 29), Date.UTC(2028, 1, 27)]) {
    const met = BOSSES.map((_, i) => enemyOf(BOSS, new Date(from + i * 86400000).toISOString().slice(0, 10)).id);
    assert.deepEqual([...met].sort(), BOSSES.map(b => b.id).sort());
  }
  assert.equal(enemyOf(BOSS, '2026-01-04').id, 'count');
});
