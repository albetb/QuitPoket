import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formation, schedule } from '../js/ui/volley.js';
import { OPEN_MANY } from '../js/appsettings.js';

test('volley: ten packs stand in rows of 3, 4 and 3, each once, around the middle', () => {
  const f = formation(10), rows = [-1, 0, 1].map(y => f.filter(p => p.y === y).map(p => p.x).sort((a, b) => a - b));
  assert.deepEqual(rows, [[-1, 0, 1], [-1.5, -.5, .5, 1.5], [-1, 0, 1]]);
});

test('volley: any number of packs has a place each, no two the same, balanced around the middle, the outer ones first', () => {
  for (let n = 2; n <= 40; n++) {
    const f = formation(n), sum = k => f.reduce((a, p) => a + p[k], 0);
    assert.equal(f.length, n);
    assert.equal(new Set(f.map(p => p.x + ' ' + p.y)).size, n);
    assert.ok(Math.abs(sum('x')) < 1e-9, `${n}`);
    const last = f.findIndex(p => p.last);
    assert.ok(last >= 0 && f.slice(last).every(p => p.last), `${n}: the last ones are at the end`);
  }
});

test('volley: they blow up clockwise from the top left, the two in the middle together at the end', () => {
  const f = formation(10);
  assert.deepEqual(f.map(p => [p.x, p.y]), [[-1, -1], [0, -1], [1, -1], [1.5, 0], [1, 1], [0, 1], [-1, 1], [-1.5, 0], [-.5, 0], [.5, 0]]);
  assert.deepEqual(f.filter(p => p.last).length, 2);
});

test('volley: faster and faster, and the cards are there about a second after the touch', () => {
  const f = formation(OPEN_MANY), end = schedule(f), outer = f.filter(p => !p.last).map(p => p.at), gaps = outer.slice(1).map((t, i) => t - outer[i]);
  assert.ok(gaps.every((g, i) => g > 20 && (!i || g < gaps[i - 1])));
  assert.ok(f.filter(p => p.last).every(p => p.at === end) && end > outer.at(-1));
  assert.ok(end < 1200, `${end}`);
});
