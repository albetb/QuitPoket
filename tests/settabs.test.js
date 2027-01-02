// The settings' panels (js/ui/settabs.js): which one a swipe lands on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { landing } from '../js/ui/settabs.js';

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
