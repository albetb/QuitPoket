import test from 'node:test';
import assert from 'node:assert/strict';
import { filterCounts, firstHalf, firstTiles, onScreen, passes, rowsMoved } from '../js/ui/filters.js';
import { RARITIES, STATS } from '../js/cards.js';

test('filters: the tiles on the screen, from the top of the grid', () => {
  // 580 px of view, rows of 167: 4 rows seen, and one more for a row cut in two
  assert.deepEqual(onScreen(111, 167, -260, 580), [0, 15]);
  assert.deepEqual(onScreen(4, 167, 0, 580), [0, 4]);
  assert.deepEqual(onScreen(0, 167, 0, 580), [0, 0]);
});

test('filters: the cards of a grid just opened that are on the screen', () => {
  // the collection (350 px not of the cards) and the deck editor (240)
  assert.equal(firstTiles(390, 844, 350), 9);
  assert.equal(firstTiles(390, 844, 240), 12);
  assert.equal(firstTiles(412, 915, 350), 12);
  assert.equal(firstTiles(320, 568, 240), 9);
  assert.equal(firstTiles(1280, 300, 350), 3);   // never none
  // at once the upper rows, whole
  assert.deepEqual([3, 9, 12, 15].map(firstHalf), [3, 6, 6, 9]);
});

test('filters: a scrolled grid starts from its row, and goes back when the rows left are fewer', () => {
  assert.deepEqual(onScreen(111, 100, 1050, 400), [30, 45]);
  assert.deepEqual(onScreen(30, 100, 3000, 400), [18, 30]);
  assert.deepEqual(onScreen(6, 100, 3000, 400), [0, 6]);
});

test('filters: how many rows a tile goes up or down when others come or go above it', () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  assert.equal(rowsMoved(all, [4, 5, 6, 7, 8, 9], 8), -1);
  assert.equal(rowsMoved([8, 9], all, 8), 2);
  assert.equal(rowsMoved(all, all.slice(0, 8), 8), 0);   // gone below it
  assert.equal(rowsMoved(all, all.slice(1), 9), 0);      // the same row, one place to the side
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
