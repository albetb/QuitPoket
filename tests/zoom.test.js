import { test } from 'node:test';
import assert from 'node:assert/strict';

// The dialogs (sheet.js, which it closes with) want the browser's own.
globalThis.HTMLDialogElement ??= class { get open() { return false; } close() {} showModal() {} };
const { way, scrollFor } = await import('../js/ui/zoom.js');

const A = { x: -120, y: 90, s: .25, r: 0, rx: 0, ry: 0 }, B = { x: 0, y: 0, s: 1, r: 0, rx: 0, ry: 0 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);

test('zoom: the card starts on its place, as large as the small one, and ends flat in the middle', () => {
  for (const [u, p] of [[0, A], [1, B]]) for (const k of Object.keys(p)) near(way(A, B, u)[k], p[k]);
});

test('zoom: on the way it rises and leans toward where it goes, and grows by the same share at every moment', () => {
  const m = way(A, B, .5);
  assert.ok(m.y < (A.y + B.y) / 2);
  assert.ok(m.r > 0 && way(B, A, .5).r < 0);
  near(m.s, .5); // halfway between a quarter and the whole
  assert.equal(way({ ...A, x: 0 }, B, .5).r, 0); // straight up it does not turn
});

test('zoom: sent home halfway, it starts from where it is', () => {
  const half = way(A, B, .4), home = way(half, A, 0);
  for (const k of Object.keys(half)) near(home[k], half[k]);
});

test('zoom: the list scrolls only for a card that is half out of it, and no further than it can', () => {
  assert.equal(scrollFor(100, 200, 50, 400, -300, 300), 0);
  assert.equal(scrollFor(20, 120, 50, 400, -300, 300), -30);
  assert.equal(scrollFor(350, 450, 50, 400, -300, 300), 50);
  assert.equal(scrollFor(350, 450, 50, 400, -300, 10), 10);
});
