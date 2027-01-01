import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SUN, FIELD_Z, LANDED, ray, grow } from '../js/ui/sun.js';

const W = 390, H = 844, sun = { x: W * SUN.x, y: H * SUN.y };
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('sun: right under the sun there is no offset, only the halo', () => {
  const r = ray(sun, W, H);
  near(r.x, 0); near(r.y, 0);
  assert.ok(grow(120) > 1);
});

test('sun: shadows fall away from the point under the sun', () => {
  const left = ray({ x: 60, y: 500 }, W, H), right = ray({ x: 330, y: 500 }, W, H), mid = ray({ x: W / 2, y: 500 }, W, H);
  assert.ok(left.x < 0 && right.x > 0);
  near(mid.x, 0);
  near(left.x, -right.x);
  assert.ok(left.y > 0 && mid.y > 0);
  // the sun is high: a card in the upper part of the field still casts down
  assert.ok(ray({ x: W / 2, y: H * .25 }, W, H).y > 0);
});

test('sun: further from the sun, a longer shadow, softly capped', () => {
  const a = ray({ x: W / 2, y: sun.y + 100 }, W, H).y, b = ray({ x: W / 2, y: sun.y + 400 }, W, H).y;
  assert.ok(b > a);
  // close to the sun, as a point light: distance / height
  near(a, 100 / SUN.high, 5e-4);
  // never past `far`
  assert.ok(ray({ x: W / 2, y: sun.y + 5000 }, W, H).y <= SUN.far / SUN.high);
});

test('sun: the CSS has the same sun (base.css, the grids in card.css)', () => {
  const base = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../css/card.css', import.meta.url), 'utf8');
  assert.match(base, new RegExp(`--sun-high:${SUN.high}[;}]`));
  // the grid's shadows: K = 70 / high, from (100 - y)% of the screen to -(100% + y%)
  const K = (70 / SUN.high).toFixed(4).replace(/^0/, ''), y = Math.round(SUN.y * 100);
  assert.match(card, new RegExp(`scale:${(1 + 70 / SUN.high).toFixed(4)}`));
  const S = (1 + 70 / SUN.high).toFixed(4);
  assert.ok(card.includes(`@keyframes sun-grid{from{scale:${S};translate:0 calc(${100 - y}dvh * ${K})}to{scale:${S};translate:0 calc((-100% - ${y}dvh) * ${K})}}`));
  // the field's height, as flight.js and fight.js fly a card to it
  const fight = readFileSync(new URL('../css/fight.css', import.meta.url), 'utf8');
  assert.match(fight, new RegExp(`\\.ft-shade\\{--z:${FIELD_Z};`));
  // the pose a card lands in is a quarter of the rocking (.landed: -1.1s of 4.4s): halfway to its middle keyframe
  assert.match(fight, /\.ft-lift\.landed :is\(\.ft-float,\.ft-shade\)\{animation-delay:-1\.1s\}/);
  assert.match(fight, /\.ft-float\{[^}]*ftfloat 4\.4s/);
  assert.match(card, new RegExp(`@keyframes ftfloat\\{.*50%\\{transform:perspective\\(900px\\) translateY\\(-${LANDED.up * 2}px\\)`));
  const far = String(LANDED.far * 2).replace(/^0/, ''), small = String(1 - LANDED.small * 2).replace(/^0/, '');
  assert.ok(card.includes(`calc(var(--sy) * var(--z) * ${far}px)) scale(${small})`));
});
