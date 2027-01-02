import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { point, intoDeck, intoSlot, lob, samples, bezier, hiddenAt, beyond, PILE, pileAt, throwAt, throwWay, vary, swerve, EVEN, DOWN, FLAT } from '../js/ui/flight.js';
import { FIELD_Z, LANDED, grow, ray } from '../js/ui/sun.js';

const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
// A card on the field and the two decks' boxes above it (a phone screen, in px).
const card = { x: 110, y: 420 }, mine = { x: 60, y: 110 }, theirs = { x: 330, y: 110 }, pot = { x: 195, y: 110 };

test('flight: the curve starts on the card and ends in the box', () => {
  for (const to of [mine, theirs, pot]) {
    const p = intoDeck(card, to);
    assert.deepEqual(point(p, 0), card);
    const end = point(p, 1);
    assert.ok(near(end.x, to.x) && near(end.y, to.y));
  }
});

test('flight: the card leaves upright, its head along the way, and never spins round', () => {
  for (const p of [intoDeck(card, mine), intoDeck(card, theirs), intoDeck({ x: 280, y: 420 }, mine), lob(pot, mine), lob(pot, theirs)]) {
    const k = samples(p);
    for (let i = 1; i < k.length; i++) assert.ok(Math.abs(k[i].r - k[i - 1].r) < 25, `a jump of ${k[i].r - k[i - 1].r}deg`);
    assert.ok(Math.abs(k.at(-1).r) < 180);
  }
  // From the field it leaves the way an upright card points: no snap on the first frame.
  assert.ok(near(samples(intoDeck(card, theirs))[0].r, 0));
});

test('flight: it shrinks to the size asked, and is on the ground at both ends', () => {
  const k = samples(intoDeck(card, mine), { small: .2 });
  assert.ok(near(k[0].s, 1) && near(k.at(-1).s, .2));
  assert.ok(near(k[0].lift, 0) && near(k.at(-1).lift, 0, 1e-9));
  assert.ok(k[18].lift > .95);
  assert.deepEqual([k[0].x, k[0].y], [0, 0]);
});

test('flight: the front of a card is all behind the box for a moment before its corners would come out', () => {
  // The mask cuts what is past the box's centre from then on: only near the end, when the card is small.
  const check = (p, h, opts) => {
    const u = hiddenAt(p, samples(p, { ...opts, small: Math.min(1, 44 * 1.05 / h) }), h / 1.4, h, 44 * .48);
    assert.ok(u > .7 && u < 1, `cut at ${u}`);
  };
  for (const to of [mine, theirs]) {
    for (const from of [card, { x: 280, y: 420 }]) for (const h of [150, 210, 260]) check(intoDeck(from, to), h);
    check(lob(pot, to), 36.4, { n: 24, pop: .25 });
  }
  // Past the centre by this much, the back corners are on the edge of the box's round middle; a small card needs none.
  const more = beyond(33, 46.2, 21);
  assert.ok(near(Math.hypot(46.2 / 2 - more, 33 / 2), 21) && beyond(10, 14, 21) === 0);
  // A card that fits behind the box needs no mask.
  const p = intoDeck(card, mine);
  assert.equal(hiddenAt(p, samples(p, { small: .1 }), 150, 210, 21), 1);
});

test('flight: a lob from the pot rises above the straight line', () => {
  const k = samples(lob(pot, mine));
  assert.ok(Math.min(...k.map(s => s.y)) < -20);
  assert.ok(k[1].r < 0, 'going left, its head leans left');
});

test('flight: the CSS cubic-bezier, worked out for the shadow of a card turning (turnShade)', () => {
  const linear = bezier(0, 0, 1, 1), turn = bezier(.3, .7, .3, 1.2), ease = bezier(.25, .1, .25, 1);
  for (const f of [linear, turn, ease]) { assert.equal(f(0), 0); assert.equal(f(1), 1); }
  for (const u of [.1, .5, .9]) assert.ok(near(linear(u), u, 1e-4));
  // CSS "ease" at half the time is about 0.8024 of the way
  assert.ok(near(ease(.5), .8024, 1e-3));
  // the card's turn goes past its end (1.2) and comes back
  const top = Math.max(...Array.from({ length: 101 }, (_, i) => turn(i / 100)));
  assert.ok(top > 1.02 && top < 1.2);
  // it only goes forward in time
  for (let i = 1; i <= 100; i++) assert.ok(turn(i / 100) >= turn((i - 1) / 100) - .05);
});

test('flight: the pile of a pack: each card lower at its bottom edge by one step, and drawn so by the CSS', () => {
  const h = 350;
  for (let l = 1; l <= 4; l++) { const { y, s } = pileAt(l, h); assert.ok(near(y + h / 2 * s, h / 2 + l * PILE.step)); }
  const css = readFileSync(new URL('../css/packs.css', import.meta.url), 'utf8');
  assert.ok(css.includes(`transform-origin:50% 100%;transform:translateY(calc(var(--l) * ${PILE.step}px)) scale(calc(1 - var(--l) * ${String(PILE.shrink).replace(/^0/, '')}))`));
});

test('flight: from the pile a card hits its slot low and straight on it, its shadow too', () => {
  const from = { x: 195, y: 480 }, to = { x: 100, y: 250 }, W = 390, H = 844, size = .5, high = 40;
  const way = intoSlot(from, to, { size, high, light: ray(from, W, H), w: W, h: H });
  assert.deepEqual([way.card.length, way.shade.length, way.mol.length], [37, 37, 37]);
  const nums = s => s.match(/-?[\d.]+(?=px|deg|\)|$)/g).map(Number);
  // it starts where it is, as it is
  assert.match(way.card[0].transform, /^translate\(-?0\.0px,-?0\.0px\) rotate\(-?0\.00deg\) .* scale\(1\.000\)$/);
  // and ends on the slot, LANDED.up px up, smaller than it (low on the table: impact() then lets it up)
  const [x, y, rz, , rx, ry, s] = nums(way.card.at(-1).transform);
  assert.deepEqual([x, y, s], [to.x - from.x, to.y - from.y - LANDED.up, size * DOWN]);
  for (const r of [rz, rx, ry]) assert.ok(near(r, 0));
  // the shadow, in the card's own size, has closed in under it: from a share of the field's height
  const l = ray(to, W, H), [sx, sy] = nums(way.shade.at(-1).translate);
  assert.ok(near(sx, l.x * FIELD_Z * FLAT * (1 + LANDED.far) / (size * DOWN), .01) && near(sy, (l.y * FIELD_Z * FLAT * (1 + LANDED.far) + LANDED.up) / (size * DOWN), .01));
  assert.ok(near(+way.shade.at(-1).scale, grow(FIELD_Z * FLAT) * (1 - LANDED.small), 1e-4));
  // on the way its top edge is up, toward you, and its head toward where it goes
  const [, , tilt, , top] = nums(way.card[18].transform);
  assert.ok(tilt < 0 && top < -20);
  // crooked as its chance says
  const v = { ...EVEN, tilt: 3 }, last = intoSlot(from, to, { size, high, light: ray(from, W, H), w: W, h: H, v }).card.at(-1).transform;
  assert.ok(near(nums(last)[2], 3));
});

test('flight: a card played goes up and then down, always on, and hits the table at its fastest', () => {
  const k = Array.from({ length: 101 }, (_, i) => throwAt(i / 100)), top = k.reduce((m, x, i) => x.h > k[m].h ? i : m, 0);
  assert.deepEqual([k[0].e, k[0].h, k[0].top, k[0].end], [0, 0, 0, 0]);
  for (const [v, to] of [[k[100].e, 1], [k[100].h, 0], [k[100].top, 0], [k[100].end, 1], [k[top].h, 1]]) assert.ok(near(v, to, 1e-3));
  for (let i = 1; i <= 100; i++) {
    assert.ok(k[i].e >= k[i - 1].e - 1e-9);
    assert.ok(i <= top ? k[i].h >= k[i - 1].h - 1e-6 : k[i].h <= k[i - 1].h + 1e-9);
    assert.ok(k[i].top >= k[i].h - 1e-9, 'its top edge is the last to come down');
  }
  const fall = i => k[i - 1].h - k[i].h;
  assert.ok(fall(100) > 3 * fall(top + 10));
});

test('flight: every throw and every flight into a deck is a little different, and still lands where it should', () => {
  // All chances at their ends, then some in the middle.
  const ends = [() => 0, () => 1 - 1e-9], seq = n => { let i = n; return () => (i = (i * 48271) % 2147483647) / 2147483647; };
  for (const r of [...ends, ...Array.from({ length: 300 }, (_, i) => seq(i + 1))]) {
    const v = vary(r);
    assert.ok(Math.abs(v.tilt) >= 1.5 && Math.abs(v.tilt) <= 3.7 && Math.abs(v.tempo - 1) <= .071 && Math.abs(v.bow) <= 1);
    const from = { x: 300, y: 700 }, to = { x: 100, y: 250 }, w = throwWay(from, to, v), even = throwWay(from, to, EVEN), long = Math.hypot(200, 450);
    assert.deepEqual([point(w, 0), point(w, 1)], [from, to]);
    for (const s of [.25, .5, .75]) { const a = point(w, s), b = point(even, s); assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < long * .12); }
    for (const [x, deck] of [[110, mine], [110, theirs], [280, mine], [280, theirs]]) {
      const a = { x, y: 300 }, p = intoDeck(a, deck, swerve(false, r)), k = samples(p, { small: .22 }), b = point(p, .5), c = point(intoDeck(a, deck), .5);
      for (let i = 1; i < k.length; i++) assert.ok(Math.abs(k[i].r - k[i - 1].r) < 25);
      assert.ok(Math.hypot(b.x - c.x, b.y - c.y) < Math.hypot(deck.x - a.x, deck.y - a.y) * .15);
      assert.ok(hiddenAt(p, k, 150, 210, 21) > .65);
    }
    assert.ok(samples(lob(pot, mine, swerve(true, r)))[1].r < 0);
  }
});
