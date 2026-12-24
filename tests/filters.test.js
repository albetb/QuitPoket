import test from 'node:test';
import assert from 'node:assert/strict';
import { onScreen } from '../js/ui/filters.js';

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
