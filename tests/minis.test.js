import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeAt } from '../js/ui/minis.js';

test('tiny cards: the place a dragged card would take is the nearest, never out of the row', () => {
  assert.equal(placeAt(0, 40, 8), 0);
  assert.equal(placeAt(19, 40, 8), 0);
  assert.equal(placeAt(21, 40, 8), 1);
  assert.equal(placeAt(-90, 40, 8), 0);
  assert.equal(placeAt(900, 40, 8), 7);
});
