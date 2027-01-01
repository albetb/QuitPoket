import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeAt } from '../js/ui/minis.js';
import { joinedPath } from '../js/ui/deck.js';

test('tiny cards: the place a dragged card would take is the nearest, never out of the row', () => {
  assert.equal(placeAt(0, 40, 8), 0);
  assert.equal(placeAt(19, 40, 8), 0);
  assert.equal(placeAt(21, 40, 8), 1);
  assert.equal(placeAt(-90, 40, 8), 0);
  assert.equal(placeAt(900, 40, 8), 7);
});

test('the light over the chosen deck: the shape of tab and banner, flush on the sides where the tab is', () => {
  const size = { w: 340, h: 210, top: 92, f: 79 }, arcs = d => d.match(/A/g).length;
  assert.equal(arcs(joinedPath({ ...size, x: 87 })), 8);   // in the middle: two corners of the tab, four of the banner, two inside
  assert.equal(arcs(joinedPath({ ...size, x: 0 })), 6);
  assert.equal(arcs(joinedPath({ ...size, x: 261 })), 6);
  for (const x of [0, 87, 261]) assert.doesNotMatch(joinedPath({ ...size, x }), /NaN|undefined/);
});
