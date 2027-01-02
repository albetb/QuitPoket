import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeAt, barsSVG } from '../js/ui/minis.js';
import { joinedPath, fillMs } from '../js/ui/deck.js';

test('tiny cards: the place a dragged card would take is the nearest, never out of the row', () => {
  assert.equal(placeAt(0, 40, 8), 0);
  assert.equal(placeAt(19, 40, 8), 0);
  assert.equal(placeAt(21, 40, 8), 1);
  assert.equal(placeAt(-90, 40, 8), 0);
  assert.equal(placeAt(900, 40, 8), 7);
});

test('tiny cards turned over: five bars of one width, longer for more, a pale dot for none', () => {
  const s = barsSVG({ cancer: 5, lungs: 1, heart: 0, repro: 3 }), ups = [...s.matchAll(/v(-[\d.]+)"/g)].map(m => +m[1]);
  assert.equal(s.match(/<path/g).length, 5);
  assert.equal(s.match(/stroke-width/g).length, 1);
  assert.equal(s.match(/opacity/g).length, 2); // heart, and addict that is not there
  assert.ok(ups[0] < ups[3] && ups[3] < ups[1]);
});

test('the light over the chosen deck: the shape of tab and banner, flush on the sides where the tab is', () => {
  const size = { w: 340, h: 210, top: 92, f: 79 }, arcs = d => d.match(/A/g).length;
  assert.equal(arcs(joinedPath({ ...size, x: 87 })), 8);   // in the middle: two corners of the tab, four of the banner, two inside
  assert.equal(arcs(joinedPath({ ...size, x: 0 })), 6);
  assert.equal(arcs(joinedPath({ ...size, x: 261 })), 6);
  for (const x of [0, 87, 261]) assert.doesNotMatch(joinedPath({ ...size, x }), /NaN|undefined/);
});

test('deck editor: the more points, the longer the colour takes, both ways, but not in proportion', () => {
  assert.ok(fillMs(1) < fillMs(2) && fillMs(2) < fillMs(4));
  assert.equal(fillMs(-4), fillMs(4));
  assert.ok(fillMs(4) < 2 * fillMs(1));
  assert.equal(fillMs(16), fillMs(8));
  assert.equal(fillMs(0), 0);
});
