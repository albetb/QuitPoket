import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shatter, massOf, toss, beatOf } from '../js/ui/burst.js';

const W = 200, H = 280;
// A repeatable random (mulberry32), so a failure can be seen again.
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('burst: the pieces cover the whole box, inside it, without overlaps', () => {
  for (const n of [6, 18, 24]) for (let seed = 0; seed < 300; seed++) {
    const s = shatter(W, H, { n, rng: seeded(seed) });
    assert.equal(s.pieces.length, n);
    for (const p of s.pieces) for (const q of p.pts) assert.ok(q.x > -1e-6 && q.x < W + 1e-6 && q.y > -1e-6 && q.y < H + 1e-6);
    // Inside the box and as large as it all together: nothing is missing nor counted twice.
    const area = s.pieces.reduce((a, p) => a + massOf(p.pts).area, 0);
    assert.ok(Math.abs(area - W * H) < 1e-3, `seed ${seed}: ${area}`);
  }
});

test('burst: wherever it is hit, it breaks from that very point, into as many pieces, all of the box', () => {
  const spots = [[.5, .5], [.1, .1], [.9, .2], [0, .5], [1, .5], [.5, 0], [.5, 1], [0, 0], [1, 1], [.02, .97]];
  for (const [fx, fy] of spots) for (let seed = 0; seed < 120; seed++) {
    const at = { x: W * fx, y: H * fy }, s = shatter(W, H, { n: 24, at, rng: seeded(seed) }), id = `${fx},${fy} seed ${seed}`;
    assert.ok(Math.hypot(s.o.x - at.x, s.o.y - at.y) <= 1.5 * Math.SQRT2 + 1e-9, id);
    assert.equal(s.pieces.length, 24, id);
    for (const p of s.pieces) for (const q of p.pts) assert.ok(q.x > -1e-6 && q.x < W + 1e-6 && q.y > -1e-6 && q.y < H + 1e-6, id);
    const area = s.pieces.reduce((a, p) => a + massOf(p.pts).area, 0);
    assert.ok(Math.abs(area - W * H) < 1e-3, `${id}: ${area}`);
    // The long cracks all start exactly there, one between each two of the pieces around it.
    const tips = s.pieces.filter(p => p.pts.some(q => q.x === s.o.x && q.y === s.o.y));
    assert.ok(tips.length >= 5, id);
    assert.deepEqual(tips, s.pieces.filter(p => p.tip), id);
  }
});

test('burst: the cracks run from the point outward: the pieces around it first, then farther and farther ones', () => {
  const s = shatter(W, H, { n: 24, at: { x: 40, y: 60 }, rng: seeded(3) });
  for (const p of s.pieces) if (p.tip) assert.equal(beatOf(p, 6), 0);
  const rest = s.pieces.filter(p => !p.tip).map(p => beatOf(p, 6));
  assert.ok(Math.min(...rest) >= 1 && Math.max(...rest) === 5);
  assert.deepEqual(rest, [...rest].sort((a, b) => a - b));
});

test('burst: two neighbours share the same broken edge, and the pieces go from the blow outward', () => {
  const s = shatter(W, H, { rng: seeded(7) }), seen = new Map();
  for (const p of s.pieces) for (const l of p.inner) {
    const id = l.map(q => `${q.x},${q.y}`), k = [id.join('|'), [...id].reverse().join('|')].sort()[0];
    seen.set(k, (seen.get(k) || 0) + 1);
  }
  for (const n of seen.values()) assert.equal(n, 2);
  for (let i = 1; i < s.pieces.length; i++) assert.ok(s.pieces[i].far >= s.pieces[i - 1].far);
  assert.equal(s.pieces.at(-1).far, 1);
});

test('burst: a piece flies the way it is thrown, falls, and is gone at the end', () => {
  const k = toss({ dx: 1, dy: 0, far: 100, fall: 80, spin: 200, axis: [1, 0, 0] });
  const at = f => f.transform.match(/translate\((.+?)px,(.+?)px\)/).slice(1).map(Number);
  assert.ok(at(k[0])[0] > 0 && at(k[0])[0] < 15, 'already broken at the first frame, but near its place');
  for (let i = 1; i < k.length; i++) assert.ok(at(k[i])[0] >= at(k[i - 1])[0] && at(k[i])[1] >= at(k[i - 1])[1]);
  assert.deepEqual(at(k.at(-1)), [100, 80]);
  assert.equal(k[0].opacity, 1);
  assert.equal(k.at(-1).opacity, 0);
});

test('burst: the card back that blows up is painted with the same shapes as the one on the page', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), paint = read('js/ui/paint.js');
  const back = /\n\.cover,\.fl-back\{[^\n]*/.exec(read('css/card.css'))[0], shapes = [...back.matchAll(/ d='([^']{40,})'/g)].map(m => m[1]);
  assert.ok(shapes.length >= 2);
  for (const d of shapes) assert.ok(paint.includes(d), d.slice(0, 60));
});
