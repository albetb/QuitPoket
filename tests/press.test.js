import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESS, scaleFor, shorter } from '../js/ui/press.js';

test('press: small buttons shrink more, wide ones less', () => {
  assert.equal(scaleFor(46, 46), 1 - PRESS.max);
  assert.equal(scaleFor(358, 78), 1 - PRESS.min);
  assert.ok(Math.abs(scaleFor(167, 48) - .97) < .001);
});

test('press: the cast shadows get shorter, inner ones and rings stay', () => {
  assert.equal(shorter('rgba(0, 0, 0, 0.2) 0px 10px 20px 0px, rgb(255, 255, 255) 0px 1px 0px 0px inset', .4),
    'rgba(0, 0, 0, 0.2) 0px 4px 8px 0px, rgb(255, 255, 255) 0px 1px 0px 0px inset');
  assert.equal(shorter('color(srgb 0.1 0.2 0.3 / 0.35) 0px 0px 0px 3px', .4), 'color(srgb 0.1 0.2 0.3 / 0.35) 0px 0px 0px 3px');
  assert.equal(shorter('none'), 'none');
});
