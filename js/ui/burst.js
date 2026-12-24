// Things that blow up: the pack being opened (ui/packs.js) and the back of a Legendary card (reveal.js). The object
// really breaks: at each beat more of it, from where it was hit outward, comes apart in uneven splinters, each a copy of
// the object cut to its shape, that move and turn a little away from each other. No crack is drawn: the cracks are the
// gaps between the splinters, with the light inside coming through. Then the same splinters are thrown in 3D away
// from where it broke, falling.
//
// The geometry is pure (tests/burst.test.js). In the page every splinter and light is a small picture painted ahead,
// while nothing moves (paint.js; a "kit" is all that one burst needs): the animation only moves them, with the Web
// Animations API, transform and opacity only. What is thrown is in a fixed layer over everything (the stage scrolls: it
// would cut it). Never made with "reduce motion" (the callers check still()).
import { buzz } from '../util.js';
import { ahead, packArt, splinter, hollow, bleed, disc, ringArt, blazeArt, heatArt, colorOf, tint, PACK_R } from './paint.js';

export const rnd = (a, b, rng = Math.random) => a + rng() * (b - a);

/** The straight edge from a to b as a broken one: its middle moved aside, then the middle of each half, and so on. */
function jag(a, b, w, h, rng) {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  if (l < 15) return [a, b];
  const k = Math.min(l * .1, 8) * rnd(-1, 1, rng), t = rnd(.3, .7, rng);
  const m = { x: Math.max(0, Math.min(w, a.x + (b.x - a.x) * t - (b.y - a.y) / l * k)), y: Math.max(0, Math.min(h, a.y + (b.y - a.y) * t + (b.x - a.x) / l * k)) };
  return [...jag(a, m, w, h, rng).slice(0, -1), ...jag(m, b, w, h, rng)];
}

/** A convex polygon cut in two by the line through `c` along the angle `a`. */
function split(poly, c, a) {
  const nx = -Math.sin(a), ny = Math.cos(a), side = p => (p.x - c.x) * nx + (p.y - c.y) * ny, one = [], two = [];
  poly.forEach((v, k) => {
    const u = poly[(k + 1) % poly.length], sv = side(v), su = side(u);
    (sv <= 0 ? one : two).push(v);
    if ((sv <= 0) !== (su <= 0)) { const t = sv / (sv - su), m = { x: v.x + (u.x - v.x) * t, y: v.y + (u.y - v.y) * t }; one.push(m); two.push(m); }
  });
  return [one, two];
}

/**
 * How a w × h box breaks, hit at a point `o` near its middle, into `n` splinters. As in a real break, a few long cracks
 * run from the point to the edges, then the parts between them break across, each new crack stopping at the ones
 * already there: sharp pieces, small near the point and larger away from it, with broken edges two neighbours share.
 * Returns { o, pieces }, the pieces from the nearest to the point to the farthest: { pts: the outline, inner: the
 * parts of it inside the box (not on its border), far: how far it is, 0..1 }. They cover the box, without overlaps.
 */
export function shatter(w, h, { n = 18, rng = Math.random } = {}) {
  const o = { x: w * rnd(.4, .6, rng), y: h * rnd(.36, .54, rng) }, R = Math.hypot(w, h) / 2;
  // The long cracks: at most 5, never two of them more than half a turn apart (the parts between are convex).
  const rays = Math.min(5, n), step = Math.PI * 2 / rays, a0 = rnd(0, step, rng), turn = a => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const angles = Array.from({ length: rays }, (_, i) => a0 + (i + rnd(-.24, .24, rng)) * step);
  const ends = angles.map(a => {
    const c = Math.cos(a), q = Math.sin(a), d = Math.min(c > 0 ? (w - o.x) / c : c < 0 ? -o.x / c : Infinity, q > 0 ? (h - o.y) / q : q < 0 ? -o.y / q : Infinity);
    return { x: Math.max(0, Math.min(w, o.x + c * d)), y: Math.max(0, Math.min(h, o.y + q * d)) };
  });
  const corners = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
  let cells = angles.map((a, i) => {
    const wide = turn(angles[(i + 1) % rays] - a), of = p => turn(Math.atan2(p.y - o.y, p.x - o.x) - a);
    return [o, ends[i], ...corners.filter(p => of(p) < wide).sort((p, q) => of(p) - of(q)), ends[(i + 1) % rays]];
  });
  while (cells.length < n) {
    // The next to break: the largest, but the near ones break finer. Across its length, more or less.
    let best = 0, top = -1;
    cells.forEach((c, i) => { const m = massOf(c), v = m.area / (.22 + Math.hypot(m.x - o.x, m.y - o.y) / R) ** 1.5 * rnd(.6, 1.4, rng); if (v > top) { top = v; best = i; } });
    const c = cells[best], m = massOf(c);
    let long = [c[0], c[1]], l = 0;
    for (const p of c) for (const q of c) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d > l) { l = d; long = [p, q]; } }
    const at = { x: m.x + (long[1].x - long[0].x) * rnd(-.13, .13, rng), y: m.y + (long[1].y - long[0].y) * rnd(-.13, .13, rng) };
    cells.splice(best, 1, ...split(c, at, Math.atan2(long[1].y - long[0].y, long[1].x - long[0].x) + Math.PI / 2 + rnd(-.6, .6, rng)));
  }
  // The corners of all the pieces, once each; where a crack stops at another, its end is a corner of the piece across too.
  const snap = (v, m) => v < 1e-3 ? 0 : v > m - 1e-3 ? m : v; // a corner on the border is exactly on it
  const V = [], idOf = p0 => { const p = { x: snap(p0.x, w), y: snap(p0.y, h) }; let i = V.findIndex(v => Math.hypot(v.x - p.x, v.y - p.y) < 1e-4); if (i < 0) i = V.push({ ...p }) - 1; return i; };
  const rings = cells.map(c => c.map(idOf).filter((v, i, a) => v !== a[(i + 1) % a.length])).map(c => c.flatMap((i, k) => {
    const a = V[i], j = c[(k + 1) % c.length], b = V[j], l = Math.hypot(b.x - a.x, b.y - a.y);
    const along = V.map((v, x) => ({ x, t: ((v.x - a.x) * (b.x - a.x) + (v.y - a.y) * (b.y - a.y)) / l, d: Math.abs((v.x - a.x) * (b.y - a.y) - (v.y - a.y) * (b.x - a.x)) / l }));
    return [i, ...along.filter(v => v.x !== i && v.x !== j && v.d < 1e-3 && v.t > 0 && v.t < l).sort((p, q) => p.t - q.t).map(v => v.x)];
  }));
  // Each corner a little off its place (those on the border along it), so that no crack is straight.
  const near = V.map(() => Infinity), on = V.map(v => ({ x: v.x === 0 || v.x === w, y: v.y === 0 || v.y === h }));
  for (const c of rings) c.forEach((i, k) => { const j = c[(k + 1) % c.length], l = Math.hypot(V[i].x - V[j].x, V[i].y - V[j].y); near[i] = Math.min(near[i], l); near[j] = Math.min(near[j], l); });
  const P = V.map((v, i) => { const k = Math.min(7, near[i] * .2); return { x: on[i].x ? v.x : v.x + rnd(-k, k, rng), y: on[i].y ? v.y : v.y + rnd(-k, k, rng) }; });
  const shared = new Map(); // the broken edge between two pieces, from its first corner to the second
  const pieces = rings.map(c => {
    const pts = [], inner = [];
    c.forEach((i, k) => {
      const j = c[(k + 1) % c.length], key = Math.min(i, j) + ':' + Math.max(i, j);
      if ((on[i].x && on[j].x && V[i].x === V[j].x) || (on[i].y && on[j].y && V[i].y === V[j].y)) return pts.push(P[i]);
      if (!shared.has(key)) shared.set(key, jag(P[Math.min(i, j)], P[Math.max(i, j)], w, h, rng));
      const line = i < j ? shared.get(key) : [...shared.get(key)].reverse();
      inner.push(line);
      pts.push(...line.slice(0, -1));
    });
    const m = massOf(pts);
    return { pts, inner, far: Math.hypot(m.x - o.x, m.y - o.y) };
  });
  const most = Math.max(...pieces.map(p => p.far));
  for (const p of pieces) p.far /= most;
  return { o, pieces: pieces.sort((a, b) => a.far - b.far) };
}

/** A polygon's area and its centre of mass. */
export function massOf(pts) {
  let a = 0, x = 0, y = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], k = p.x * q.y - q.x * p.y; a += k; x += (p.x + q.x) * k; y += (p.y + q.y) * k; });
  return { area: Math.abs(a / 2), x: x / (3 * a), y: y / (3 * a) };
}

/**
 * The throw of a piece, as keyframes: it sets off along (dx, dy) and slows in the air to `far` px away, while it falls
 * by `fall` px (faster and faster), spinning by `spin` degrees about `axis`, to `scale` times its size; it fades at
 * the end. It begins a little into the throw (`start`), so the first frame already shows the object broken and not
 * whole again. The steps are close enough to be played straight (easing linear).
 */
export function toss({ dx, dy, far, fall, spin, axis, scale = 1, fade = .6, start = .03 }, steps = 9) {
  const l = Math.hypot(dx, dy) || 1;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const u = start + (1 - start) * i / steps, go = far * (1 - (1 - u) ** 2.6);
    return {
      transform: `translate(${(dx / l * go).toFixed(1)}px,${(dy / l * go + fall * u * u).toFixed(1)}px) perspective(700px) rotate3d(${axis.map(v => v.toFixed(2)).join(',')},${(spin * (1 - (1 - u) ** 1.6)).toFixed(1)}deg) scale(${(1 + (scale - 1) * u).toFixed(3)})`,
      opacity: u <= fade ? 1 : +((1 - u) / (1 - fade)).toFixed(3),
    };
  });
}

/* ---- in the page ---- */

const el = cls => { const e = document.createElement('span'); e.className = cls; return e; };
const named = (c, cls) => { c.className = cls; return c; };

/** At which of the three beats a piece comes off: the nearest first. */
const beatOf = p => p.far < .4 ? 0 : p.far < .7 ? 1 : 2;

/**
 * The pictures of `art` (w × h, its corners `radius`) broken into `n` splinters: { s: how (shatter), pieces: [{ el, dx,
 * dy: where it is from the blow }], hollows, bleeds: the light, for each beat }. `light`: its colour in the gaps, `soft`:
 * over their edges. A generator (paint.js ahead()): a few splinters at each step.
 */
export function* breakKit(art, w, h, { n, radius, light, soft }) {
  const s = shatter(w, h, { n }), pieces = [], hollows = [], bleeds = [];
  yield;
  for (const p of s.pieces) {
    const m = massOf(p.pts);
    pieces.push({ el: named(splinter(art, p, w, h, rnd(-.16, .2)), 'bx-piece'), dx: m.x - s.o.x, dy: m.y - s.o.y });
    if (pieces.length % 4 === 0) yield;
  }
  for (let k = 0; k < 3; k++) {
    const mine = s.pieces.filter(p => beatOf(p) === k);
    hollows.push(named(hollow(mine, s.o, w, h, radius, light), 'bx-full'));
    bleeds.push(named(bleed(mine, w, h, soft), 'bx-full'));
    yield;
  }
  return { s, w, h, pieces, hollows, bleeds };
}

/**
 * The object breaking, laid over it in `host` (as large as it) during a charge of `ms`, from the pictures of `kit`
 * (breakKit, with `heat`: the light growing over it): at each of the three `beats` more pieces come apart, and those
 * already loose jolt further. Under a loose piece there is the light (its hollow), seen where the pieces no longer
 * meet; over them, its soft bleed. `since`: how long ago the charge began (ms). Returns the element, to remove at the end.
 */
export function breakUp(host, { s, pieces, hollows, bleeds, heat }, { ms, beats, since = 0 }) {
  const q = Math.min(1, (beats[1] - beats[0]) / 300); // a jolt is over before the next beat, however short the charge
  const all = el('bx-break'), opts = { duration: ms, delay: -since, fill: 'both' };
  hollows.forEach((c, k) => c.animate([{ opacity: 0 }, { opacity: 0, offset: beats[k] / ms }, { opacity: 1, offset: beats[k] / ms }, { opacity: 1 }], opts));
  pieces.forEach((p, i) => {
    const k = beatOf(s.pieces[i]), lag = s.pieces[i].far * 70 * q, turn = rnd(-3.2, 3.2), tip = [rnd(-12, 12), rnd(-12, 12)], by = rnd(.018, .05), slip = [rnd(-1.1, 1.1), rnd(-1.1, 1.1)];
    // How far it stands off its place, 0..1 and past it at the very end: away from the blow, turned, tipped.
    const off = (a, offset, easing = 'linear') => ({ opacity: 1, offset, easing, transform: `translate(${((p.dx * by + slip[0]) * a).toFixed(2)}px,${((p.dy * by + slip[1]) * a).toFixed(2)}px) perspective(500px) rotateX(${(tip[0] * a).toFixed(2)}deg) rotateY(${(tip[1] * a).toFixed(2)}deg) rotate(${(turn * a).toFixed(2)}deg)` });
    // Seen from the beat, with its hollow; it moves a moment later the farther it is.
    const at = beats[k] / ms, frames = [{ ...off(0, 0), opacity: 0 }, { ...off(0, at), opacity: 0 }, off(0, at)];
    for (let j = k, a = .42; j < 3; j++, a += .22) {
      const t = beats[j] + lag;
      frames.push(off(j > k ? a - .2 : 0, t / ms, 'ease-out'));
      frames.push(off(a * 1.35, (t + 55 * q) / ms, 'ease-in-out'), off(a, (t + 150 * q) / ms, 'ease-in'));
    }
    frames.push(off(1.5, 1));
    p.el.animate(frames, opts);
  });
  bleeds.forEach((c, k) => c.animate([{ opacity: 0 }, { opacity: 0, offset: beats[k] / ms, easing: 'ease-out' }, { opacity: .9, offset: (beats[k] + 90 * q) / ms }, { opacity: .4, offset: (beats[k] + 260 * q) / ms }, { opacity: 1 }], opts));
  heat.animate([{ transform: 'scale(.25)', opacity: 0 }, { transform: 'scale(.5)', opacity: .22, offset: .72 }, { transform: 'scale(1.35)', opacity: 1 }], { ...opts, easing: 'ease-in' });
  all.append(...hollows, ...pieces.map(p => p.el), ...bleeds, named(heat, 'bx-full'));
  host.append(all);
  return all;
}

/** A fixed layer over the box `r` (left, top, width, height), in `host`. Whoever makes it removes it. */
export function layerOver(r, host, cls = '') {
  const l = document.createElement('div');
  l.className = 'fxlayer ' + cls;
  l.ariaHidden = 'true';
  l.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  host.append(l);
  return l;
}

/**
 * What is seen only from the blow on (rings, flash, bits) is put in the page while the object still charges, unseen (.wait,
 * card.css) and with its animations paused, so it is already there. hold(layer) after filling it, then release(layer).
 */
export function hold(layer) {
  layer.classList.add('wait');
  for (const a of layer.getAnimations({ subtree: true })) a.pause();
}
export function release(layer) {
  layer.classList.remove('wait');
  for (const a of layer.getAnimations({ subtree: true })) a.play();
}

/** Throw the pieces of a kit from where they stand in `layer`, `far` px away or so, over `ms`. */
export function throwPieces(layer, pieces, { far, fall, ms }) {
  layer.prepend(...pieces.map(p => p.el));
  for (const p of pieces) {
    for (const a of p.el.getAnimations()) a.cancel(); // those of breakUp()
    const a = rnd(-.3, .3), dx = p.dx * Math.cos(a) - p.dy * Math.sin(a), dy = p.dx * Math.sin(a) + p.dy * Math.cos(a);
    p.el.animate(toss({
      dx, dy, far: far * rnd(.65, 1.2), fall: fall * rnd(.7, 1.2), spin: rnd(160, 460) * (Math.random() < .5 ? -1 : 1),
      axis: [rnd(-1, 1), rnd(-1, 1), rnd(-.6, .6)], scale: rnd(.55, 1.25),
    }), { duration: ms * rnd(.8, 1), fill: 'both' });
  }
}

/** Small bits thrown all around from the middle of `layer` and falling: `colors` are taken in turn. */
export function throwBits(layer, n, colors, { far, fall, ms }) {
  for (let i = 0; i < n; i++) {
    const b = el('bx-bit'), a = (i + rnd(-.4, .4)) / n * Math.PI * 2, s = rnd(5, 11);
    b.style.cssText = `width:${s.toFixed(1)}px;height:${(s * rnd(.5, 1)).toFixed(1)}px;background:${colors[i % colors.length]}`;
    layer.append(b);
    b.animate(toss({ dx: Math.cos(a), dy: Math.sin(a) - .25, far: far * rnd(.5, 1.15), fall: fall * rnd(.6, 1.3), spin: rnd(300, 900), axis: [rnd(-1, 1), rnd(-1, 1), .4], scale: .7, fade: .65 }),
      { duration: ms * rnd(.7, 1), fill: 'both' });
  }
}

/** `art` (paint.js) in the middle of `layer`, `size` px across. */
export function centred(layer, art, size) {
  art.classList.add('bx-mid');
  Object.assign(art.style, { width: size + 'px', height: size + 'px', margin: -size / 2 + 'px' });
  layer.append(art);
  return art;
}

/** A ring of light (ringArt) that opens from the middle of `layer`, `size` px across at the end. */
export function ring(layer, art, size, { ms = 620, delay = 0 } = {}) {
  // Not seen before its time.
  centred(layer, art, size).animate([{ transform: 'scale(.12)', opacity: 0 }, { transform: 'scale(.12)', opacity: 1, offset: 0 }, { opacity: .8, offset: .35 }, { transform: 'none', opacity: 0 }],
    { duration: ms, delay, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' });
}

/** The light of the burst (blazeArt) in the middle of `layer`, `size` px across: it opens at once and fades. */
export function blaze(layer, art, size, ms = 420) {
  centred(layer, art, size).animate([{ transform: 'scale(.62)', opacity: 1 }, { transform: 'scale(.9)', opacity: .9, offset: .25 }, { transform: 'none', opacity: 0 }],
    { duration: ms, easing: 'ease-out', fill: 'both' });
}

/** Once what the blow set off has been shown (two frames): what is heavier to draw does not hold it up. */
export const afterBlow = then => setTimeout(then, 34);

/** The blow shakes `box` by about `px`. */
export const kick = (box, px = 5) => box?.animate(
  [[0, 0], [-.7, 1], [.8, -.6], [-.4, .4], [.2, -.2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x * px}px,${y * px}px)` })), { duration: 300, easing: 'ease-out' });

/** For `ms` the stage does not cut what grows past it (the light of the pack, the Legendary near you). */
export function uncut(stage, ms) {
  if (!stage) return;
  stage.classList.add('uncut');
  setTimeout(() => stage.classList.remove('uncut'), ms);
}

const PACK_COLORS = ['var(--pack-a)', '#fff', 'var(--pack-b)', 'var(--pack-c)'];
/** The pack charges for this long before it blows up (ms), and grows this much. */
const CHARGE_MS = 620, SWELL = 1.2;
/** The thing touched starts moving at once; what breaks it is put on it this long after (ms). */
export const BUILD_AT = 30;
// The tremble while it charges: [share of the time, turn (degrees), scale].
const TREMBLE = [[.42, -1.2, 1.02], [.5, 1.4, 1.03], [.58, -1.8, 1.05], [.65, 2.1, 1.06], [.72, -2.5, 1.08], [.79, 2.8, 1.1], [.86, -3.1, 1.12], [.93, 3.3, 1.15]];

/** All the pictures of a pack blowing up (`label`: its band's). A generator, for ahead(). */
function* packKit(w, h, label) {
  const color = colorOf('--pack-a'), art = packArt(w, h, label);
  yield;
  const kit = yield* breakKit(art, w, h, { n: 18, radius: PACK_R, light: tint('#d8ffd0', .6), soft: tint('#e9ffb8', .8) });
  return Object.assign(kit, { heat: heatArt(color), ring: ringArt(color), blaze: blazeArt(color), glow: disc([[0, tint(color, .85)], [.35, tint(color, .85)], [1, tint(color, .85, 0)]]) });
}
// The kit of the next pack to open: made while it waits, used once.
let next = null;
/** Make ready the burst of the pack `pack` (.pack), waiting to be opened. */
export function prepare(pack, label) {
  const w = pack.offsetWidth, h = pack.offsetHeight, key = `${w} ${h} ${label}`;
  if (w && next?.key !== key) next = { key, job: ahead(() => packKit(w, h, label), 350) };
}
function kitFor(pack, label) {
  prepare(pack, label);
  const { job } = next;
  next = null;
  return job;
}

/**
 * The pack in `box` (it holds a .pack, `label` on its band) charges and blows up: it squats, swells and trembles more
 * and more while it cracks and light comes out of it, then it flies to pieces and `then()` puts something else in its
 * place, under the pieces. `dy`: how far from its place it is seen at first (what is around it has just changed): it
 * goes there meanwhile. `ms`: how long it charges.
 */
export function explode(box, label, then, { dy = 0, ms = CHARGE_MS } = {}) {
  const pack = box.querySelector('.pack'), w = pack.offsetWidth, h = pack.offsetHeight;
  const kit = kitFor(pack, label).get(), glow = named(kit.glow, 'bx-glow'), t0 = performance.now();
  box.prepend(glow);
  const opts = { duration: ms, fill: 'both' };
  box.animate([
    { transform: `translateY(${dy}px)`, easing: 'ease-out' },
    { transform: `translateY(${dy * .4 + 5}px) scale(1.07,.9)`, offset: .18, easing: 'ease-in-out' },
    { transform: `translateY(${dy * .1 - 4}px) scale(.97,1.04)`, offset: .33 },
    ...TREMBLE.map(([offset, r, k]) => ({ transform: `rotate(${r}deg) scale(${k})`, offset })),
    { transform: `scale(${SWELL})` },
  ], opts);
  const stage = box.closest('.stage');
  uncut(stage, ms + 400);
  glow.animate([{ transform: 'scale(.6)', opacity: 0 }, { opacity: .25, offset: .4 }, { transform: 'scale(1.15)', opacity: 1 }], { ...opts, easing: 'ease-in' });
  buzz([12, 200, 16, 110, 20, 70, 26, 50, 30, 30, 90]);
  const mid = () => { const r = pack.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  let l = null, c0 = null;
  setTimeout(() => {
    breakUp(pack.parentElement, kit, { ms, beats: [.34, .56, .76].map(k => k * ms), since: performance.now() - t0 });
    // The burst, as large as the pack will have grown, where it stands now: at the blow it is moved to where it is then.
    c0 = mid();
    l = layerOver({ left: c0.x - w / 2, top: c0.y - h / 2, width: w, height: h }, document.body);
    l.style.scale = SWELL;
    ring(l, kit.ring, w * 2.8);
    throwBits(l, 14, PACK_COLORS, { far: w * 1.45, fall: h * .6, ms: 1050 });
    blaze(l, kit.blaze, w * 2.4);
    hold(l);
  }, BUILD_AT);
  setTimeout(() => {
    if (!box.isConnected) { l?.remove(); return then(); }
    const c = mid();
    l.style.translate = `${c.x - c0.x}px ${c.y - c0.y}px`;
    box.style.visibility = 'hidden';
    throwPieces(l, kit.pieces, { far: w * 1.25, fall: h * .65, ms: 950 });
    release(l);
    kick(stage);
    afterBlow(then);
    setTimeout(() => l.remove(), 1150);
  }, ms);
}

/**
 * The packs of a stack, blowing up at once in a few pieces, one after the other: returns pop(i), which blows up
 * `boxes[i]` (each holds a .pack, all alike, `label` on their bands). Their pieces are made one pack ahead of another.
 */
export function popper(boxes, label) {
  const pack = boxes[0].querySelector('.pack'), w = pack.offsetWidth, h = pack.offsetHeight, art = packArt(w, h, label), color = colorOf('--pack-a');
  const jobs = boxes.map(() => ahead(function* () {
    const s = shatter(w, h, { n: 5 });
    yield;
    return { light: blazeArt(color), pieces: s.pieces.map(p => { const m = massOf(p.pts); return { el: named(splinter(art, p, w, h, rnd(-.16, .2), 1), 'bx-piece'), dx: m.x - s.o.x, dy: m.y - s.o.y }; }) };
  }));
  return i => {
    const { light, pieces } = jobs[i].get(), r = boxes[i].querySelector('.pack').getBoundingClientRect();
    const l = layerOver({ left: r.left, top: r.top, width: w, height: h }, document.body);
    boxes[i].style.visibility = 'hidden';
    throwPieces(l, pieces, { far: w * 1.4, fall: h * .6, ms: 620 });
    blaze(l, light, w * 1.7, 240);
    setTimeout(() => l.remove(), 680);
  };
}
