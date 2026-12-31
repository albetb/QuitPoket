import test from 'node:test';
import assert from 'node:assert/strict';
import { pick, resist } from '../js/ui/days.js';

const base = { width: 390, v: 0, canNext: true };

test('days: a slow drag changes day past a share of the width, to the right the day before', () => {
  assert.equal(pick({ ...base, off: 40, moved: 40 }), 0);
  assert.equal(pick({ ...base, off: 150, moved: 150 }), -1);
  assert.equal(pick({ ...base, off: -150, moved: -150 }), 1);
});

test('days: a flick changes day whatever the distance, a flick back cancels', () => {
  assert.equal(pick({ ...base, off: 30, moved: 30, v: 1 }), -1);
  assert.equal(pick({ ...base, off: -30, moved: -30, v: -1 }), 1);
  assert.equal(pick({ ...base, off: 200, moved: 200, v: -1 }), 0);
});

test('days: never after today, where the row gives way less', () => {
  assert.equal(pick({ ...base, off: -300, moved: -300, v: -2, canNext: false }), 0);
  assert.equal(pick({ ...base, off: 300, moved: 300, canNext: false }), -1);
  assert.equal(resist(-100, false), -30);
  assert.equal(resist(-100, true), -100);
  assert.equal(resist(100, false), 100);
});
