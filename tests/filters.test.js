import test from 'node:test';
import assert from 'node:assert/strict';
import { filterCounts, onScreen, passes } from '../js/ui/filters.js';
import { RARITIES, STATS } from '../js/cards.js';

test('filters: the tiles on the screen, from the top of the grid', () => {
  // 580 px of view, rows of 167: 4 rows seen, and one more for a row cut in two
  assert.deepEqual(onScreen(111, 167, -260, 580), [0, 15]);
  assert.deepEqual(onScreen(4, 167, 0, 580), [0, 4]);
  assert.deepEqual(onScreen(0, 167, 0, 580), [0, 0]);
});

test('filters: a scrolled grid starts from its row, and goes back when the rows left are fewer', () => {
  assert.deepEqual(onScreen(111, 100, 1050, 400), [30, 45]);
  assert.deepEqual(onScreen(30, 100, 3000, 400), [18, 30]);
  assert.deepEqual(onScreen(6, 100, 3000, 400), [0, 6]);
});

const [a, b, c] = STATS.map(s => s.id);
const card = (id, rarity, stats) => ({ id, rarity, stats });
const CARDS = [card(1, 0, { [a]: 2 }), card(2, 0, { [a]: 1, [b]: 3 }), card(3, 1, { [b]: 1 }), card(4, 3, { [a]: 4, [b]: 0 })];
const OWNED = new Set([1, 3]);
const ticked = x => OWNED.has(x.id);
const filters = (on = false, rar = [], stat = []) => ({ on, rar: new Set(rar), stat: new Set(stat) });
const rar = (...n) => RARITIES.map((_, i) => n[i] || 0);
const stat = (...n) => STATS.map((_, i) => n[i] || 0);

test('filters: the number of a choice, with no filter', () => {
  assert.deepEqual(filterCounts(filters(), 'rar', CARDS, ticked), rar(2, 1, 0, 1));
  assert.deepEqual(filterCounts(filters(), 'stat', CARDS, ticked), stat(3, 2));
});

test('filters: the numbers follow the other filters, a menu leaves itself out', () => {
  assert.deepEqual(filterCounts(filters(false, [0], [b]), 'rar', CARDS, ticked), rar(1, 1));
  assert.deepEqual(filterCounts(filters(false, [0], [b]), 'stat', CARDS, ticked), stat(2, 1));
  assert.deepEqual(filterCounts(filters(true), 'rar', CARDS, ticked), rar(1, 1));
  assert.deepEqual(filterCounts(filters(true, [1]), 'stat', CARDS, ticked), stat(0, 1));
});

test('filters: a number is the cards shown with that choice alone in its menu', () => {
  for (const on of [false, true]) for (const r of [[], [0], [0, 3]]) for (const s of [[], [a], [a, c]]) {
    const f = filters(on, r, s);
    const shown = g => CARDS.filter(x => passes(g, x, ticked(x))).length;
    assert.deepEqual(filterCounts(f, 'rar', CARDS, ticked), RARITIES.map((_, v) => shown(filters(on, [v], s))));
    assert.deepEqual(filterCounts(f, 'stat', CARDS, ticked), STATS.map(x => shown(filters(on, r, [x.id]))));
  }
});

test('filters: an alternative card answers to its rarity and statistics, and is counted beside the normal one', () => {
  const both = [...CARDS, { ...card(1004, 3, { [a]: 4, [b]: 0 }), ver: 1 }], have = x => x.id === 1004 || ticked(x);
  assert.deepEqual(filterCounts(filters(), 'rar', both, have), rar(2, 1, 0, 2));
  assert.deepEqual(filterCounts(filters(true), 'rar', both, have), rar(1, 1, 0, 1)); // the normal one is missing
  assert.deepEqual(filterCounts(filters(false, [3]), 'stat', both, have), stat(2));
});
