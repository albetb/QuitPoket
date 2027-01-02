// The settings' panels (js/ui/settabs.js): which one a swipe lands on, and how the row gives way at its ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { landing, give } from '../js/ui/settabs.js';

const far = { moved: -200, v: 0, width: 390 };
test('settings panels: a swipe goes to the next one, never past the ends', () => {
  assert.equal(landing(0, 3, { ...far, off: -200 }), 1);
  assert.equal(landing(1, 3, { ...far, off: 200, moved: 200 }), 0);
  assert.equal(landing(2, 3, { ...far, off: -200 }), 2);
  assert.equal(landing(0, 3, { ...far, off: 200, moved: 200 }), 0);
});
test('settings panels: too short, it stays; a flick is enough', () => {
  assert.equal(landing(1, 3, { off: -40, moved: -40, v: 0, width: 390 }), 1);
  assert.equal(landing(1, 3, { off: -40, moved: -40, v: -1, width: 390 }), 2);
});
test('settings panels: past either end the row gives way less than the finger', () => {
  assert.equal(give(100, 1, 3), 100);
  assert.equal(give(-100, 1, 3), -100);
  assert.ok(give(100, 0, 3) > 0 && give(100, 0, 3) < 50);
  assert.ok(give(-100, 2, 3) < 0 && give(-100, 2, 3) > -50);
});
