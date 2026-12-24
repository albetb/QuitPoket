import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shatter, massOf, toss } from '../js/ui/burst.js';

const W = 200, H = 280;
// A repeatable random (mulberry32), so a failure can be seen again.
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('burst: the pieces cover the whole box, inside it, without overlaps', () => {
  for (const opts of [{ n: 8 }, { n: 9 }, { n: 5, rings: 1 }]) for (let seed = 0; seed < 300; seed++) {
    const s = shatter(W, H, { ...opts, rng: seeded(seed) });
    assert.equal(s.pieces.length, opts.n * (opts.rings ?? 2));
    for (const p of s.pieces) for (const q of p) assert.ok(q.x > -1e-6 && q.x < W + 1e-6 && q.y > -1e-6 && q.y < H + 1e-6);
    // Inside the box and as large as it all together: nothing is missing nor counted twice.
    const area = s.pieces.reduce((a, p) => a + massOf(p).area, 0);
    assert.ok(Math.abs(area - W * H) < 1e-3, `seed ${seed}: ${area}`);
  }
});

test('burst: the cracks run along the edges of the pieces', () => {
  for (const opts of [{ n: 8 }, { n: 5, rings: 1 }]) {
    const s = shatter(W, H, { ...opts, rng: seeded(7) }), id = (a, b) => [a, b].map(p => `${p.x},${p.y}`).sort().join('|');
    const edges = new Set(s.pieces.flatMap(p => p.map((a, i) => id(a, p[(i + 1) % p.length]))));
    assert.equal(s.cracks.length, 3);
    for (const [a, b] of s.cracks.flat()) assert.ok(edges.has(id(a, b)));
  }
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
