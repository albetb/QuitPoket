import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUNE, leverOf, tiltFor, rest, held, back, settled } from '../js/ui/drag.js';

const run = (st, steps, fn) => { for (let i = 0; i < steps; i++) st = fn(st, i); return st; };

test('drag: taken near the centre, or moving slowly, it does not turn', () => {
  assert.equal(tiltFor({ x: 800, y: 0 }, { x: .1, y: .05 }), 0);
  assert.equal(tiltFor({ x: 60, y: 0 }, { x: 1, y: 1 }), 0);
});

test('drag: the turn is the torque of the pull, as from where it is held', () => {
  // Taken by the top edge and pulled right: it turns clockwise (its top leads); by the bottom edge, the other way.
  assert.ok(tiltFor({ x: 600, y: 0 }, { x: 0, y: -1 }) > 0);
  assert.ok(tiltFor({ x: 600, y: 0 }, { x: 0, y: 1 }) < 0);
  // Never past the most it may turn.
  assert.ok(Math.abs(tiltFor({ x: 9000, y: 9000 }, { x: 1, y: -1 })) <= TUNE.maxTilt);
});

test('drag: the lever is where it was taken, as a share of its half size', () => {
  assert.deepEqual(leverOf({ x: 50, y: -70 }, 200, 280), { x: .5, y: -.5 });
  assert.deepEqual(leverOf({ x: 500, y: 0 }, 200, 280), { x: 1, y: 0 });
});

test('drag: held, it catches up with the finger, the same way at 30 and at 120 frames a second', () => {
  const aim = { x: 120, y: -40 }, lever = { x: .5, y: -.5 };
  const a = run(rest(), 30, s => held(s, aim, lever, 1 / 30));
  const b = run(rest(), 120, s => held(s, aim, lever, 1 / 120));
  assert.ok(Math.abs(a.x - 120) < 1 && Math.abs(b.x - 120) < 1);
  assert.ok(Math.abs(a.x - b.x) < .5);
  assert.ok(a.s > 1 && a.lift > .9, 'it rises while held');
});

test('drag: let go, it springs home, a little past it, and comes to rest', () => {
  const lever = { x: .5, y: -.5 };
  let st = run(rest(), 20, (s, i) => held(s, { x: 40 + i * 12, y: 0 }, lever, 1 / 60));
  let past = false, n = 0;
  while (!settled(st) && n++ < 600) { st = back(st, 1 / 60); if (st.x < -.5) past = true; }
  assert.ok(past, 'a small bounce');
  assert.ok(settled(st) && n < 200, `at rest after ${n} frames`);
});
