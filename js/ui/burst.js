// Things that blow up: the pack being opened (ui/packs.js) and the back of a Legendary card (reveal.js). The object
// really breaks: at each beat more of it, from where it was hit outward, comes apart in uneven splinters, each a copy of
// the object cut to its shape, that move and turn a little away from each other. No crack is drawn: the cracks are the
// gaps between the splinters, with the light inside coming through. Then the same splinters are thrown in 3D away
// from where it broke, falling.
//
// The geometry is pure (tests/burst.test.js). In the page the thrown splinters, the ring, the flash and the bits are put
// in a fixed layer over everything (the stage scrolls: it would cut them) and moved with the Web Animations API,
// transform and opacity only; each is drawn once. Never made with "reduce motion" (the callers check still()).
import { buzz } from '../util.js';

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

const el = (cls, html = '') => { const e = document.createElement('span'); e.className = cls; e.innerHTML = html; return e; };

const pathOf = lines => lines.map(l => 'M' + l.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')).join('');
let ids = 0;

/** At which of the three beats a piece comes off: the nearest first. */
const beatOf = p => p.far < .4 ? 0 : p.far < .7 ? 1 : 2;

/**
 * The object breaking, laid over it in `host` (as large as it, w × h; `html`: its copy, `radius`: its corners) during
 * a charge of `ms`: at each of the three `beats` more pieces come apart, and those already loose jolt further. Under
 * a loose piece there is the light (its hollow), seen where the pieces no longer meet; over them, its soft bleed.
 * `since`: how long ago the charge began (ms). Returns the element, to remove at the end.
 */
export function breakUp(host, s, w, h, html, { ms, beats, radius, since = 0 }) {
  const q = Math.min(1, (beats[1] - beats[0]) / 300); // a jolt is over before the next beat, however short the charge
  const all = el('bx-break'), id = 'bxl' + ++ids, opts = { duration: ms, delay: -since, fill: 'both' };
  const hollow = el('bx-hollow', `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${s.o.x}" cy="${s.o.y}" r="${h * .7}"><stop offset=".45" stop-color="#fff"/><stop offset="1" class="edge"/></radialGradient></defs>${
    s.pieces.map(p => `<path fill="url(#${id})" d="${pathOf([p.pts])}Z"/>`).join('')}</svg>`);
  hollow.style.borderRadius = radius;
  all.append(hollow);
  const paths = hollow.querySelectorAll('svg>path');
  const shards = piecesOf(s, w, h, html, radius);
  shards.forEach((p, i) => {
    const k = beatOf(s.pieces[i]), lag = s.pieces[i].far * 70 * q, at = beats[k] + lag, turn = rnd(-3.2, 3.2), tip = [rnd(-12, 12), rnd(-12, 12)], by = rnd(.018, .05), slip = [rnd(-1.1, 1.1), rnd(-1.1, 1.1)];
    // How far it stands off its place, 0..1 and past it at the very end: away from the blow, turned, tipped.
    const off = (a, offset, easing = 'linear') => ({ opacity: 1, offset, easing, transform: `translate(${((p.dx * by + slip[0]) * a).toFixed(2)}px,${((p.dy * by + slip[1]) * a).toFixed(2)}px) perspective(500px) rotateX(${(tip[0] * a).toFixed(2)}deg) rotateY(${(tip[1] * a).toFixed(2)}deg) rotate(${(turn * a).toFixed(2)}deg)` });
    const frames = [{ ...off(0, 0), opacity: 0 }, { ...off(0, at / ms), opacity: 0 }, off(0, at / ms, 'ease-out')];
    for (let j = k, a = .42; j < 3; j++, a += .22) {
      const t = beats[j] + lag;
      if (j > k) frames.push(off(a - .2, t / ms, 'ease-out'));
      frames.push(off(a * 1.35, (t + 55 * q) / ms, 'ease-in-out'), off(a, (t + 150 * q) / ms, 'ease-in'));
    }
    frames.push(off(1.5, 1));
    p.el.animate(frames, opts);
    // Seen at once and not faded in: a shape of a drawing that is animated is drawn again at every frame.
    paths[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: at - since, fill: 'both' });
    all.append(p.el);
  });
  // The light bleeding over the edges of the gaps, beat by beat.
  for (let k = 0; k < 3; k++) {
    const lines = s.pieces.filter(p => beatOf(p) === k).flatMap(p => p.inner);
    const b = el('bx-bleed', `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${pathOf(lines)}"/></svg>`);
    b.animate([{ opacity: 0 }, { opacity: 0, offset: beats[k] / ms, easing: 'ease-out' }, { opacity: .9, offset: (beats[k] + 90 * q) / ms }, { opacity: .4, offset: (beats[k] + 260 * q) / ms }, { opacity: 1 }], opts);
    all.append(b);
  }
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
 * A burst is made while the object still charges, and only set off at the blow: everything in its layer is put in the
 * page then, unseen (.wait, card.css) and with its animations paused, so it is already drawn. Made at the blow, it cost
 * a hole of some 150 ms right there. hold(layer) after filling it, then release(layer).
 */
export function hold(layer) {
  layer.classList.add('wait');
  for (const a of layer.getAnimations({ subtree: true })) a.pause();
}
export function release(layer) {
  layer.classList.remove('wait');
  for (const a of layer.getAnimations({ subtree: true })) a.play();
}

/**
 * The pieces of `html` (an object as large as the layer, w × h), broken as `s`, not thrown yet. Each has the thickness
 * of a splinter (a light edge toward the light, a dark one away from it) and catches the light its own way. `radius`: the object's corners.
 */
export function piecesOf(s, w, h, html, radius) {
  return s.pieces.map(({ pts, inner }) => {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x = Math.min(...xs), y = Math.min(...ys), d = pathOf(inner), lit = rnd(-.16, .2);
    const e = el('bx-piece', `<span class="bx-in" style="left:${-x}px;top:${-y}px;width:${w}px;height:${h}px;border-radius:${radius}">${html}<svg class="bx-edge" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="face" fill="${lit > 0 ? '#fff' : '#00202c'}" fill-opacity="${Math.abs(lit).toFixed(2)}" d="${pathOf([pts])}Z"/><path class="dark" d="${d}"/><path class="light" d="${d}"/></svg></span>`);
    e.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(...xs) - x}px;height:${Math.max(...ys) - y}px;clip-path:polygon(${pts.map(p => `${(p.x - x).toFixed(1)}px ${(p.y - y).toFixed(1)}px`).join(',')})`;
    const m = massOf(pts);
    return { el: e, dx: m.x - s.o.x, dy: m.y - s.o.y };
  });
}

/** Throw the pieces (piecesOf) from where they stand in `layer`, `far` px away or so, over `ms`. */
export function throwPieces(layer, pieces, { far, fall, ms }) {
  layer.append(...pieces.map(p => p.el));
  for (const p of pieces) {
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

/** A ring of light that opens from the middle of `layer`, `size` px across at the end. */
export function ring(layer, size, { ms = 620, delay = 0 } = {}) {
  const r = el('bx-ring');
  r.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`;
  layer.append(r);
  // Not seen before its time (no backwards fill: .bx-ring is transparent).
  r.animate([{ transform: 'scale(.12)', opacity: 1 }, { opacity: .8, offset: .35 }, { transform: 'none', opacity: 0 }],
    { duration: ms, delay, easing: 'cubic-bezier(.1,.7,.3,1)' });
}

/** The light of the burst in the middle of `layer`, `size` px across: it opens at once and fades. */
export function blaze(layer, size, ms = 420) {
  const b = el('bx-blaze');
  b.style.cssText = `width:${size}px;height:${size}px;margin:${-size / 2}px`;
  layer.append(b);
  b.animate([{ transform: 'scale(.62)', opacity: 1 }, { transform: 'scale(.9)', opacity: .9, offset: .25 }, { transform: 'none', opacity: 0 }],
    { duration: ms, easing: 'ease-out', fill: 'both' });
}

/** The blow shakes `box` by about `px`. */
export const kick = (box, px = 5) => box?.animate(
  [[0, 0], [-.7, 1], [.8, -.6], [-.4, .4], [.2, -.2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x * px}px,${y * px}px)` })), { duration: 300, easing: 'ease-out' });

/** For `ms` the stage does not cut what grows past it (the light of the pack, the Legendary near you). */
export function uncut(stage, ms) {
  if (!stage) return;
  stage.classList.add('uncut');
  setTimeout(() => stage.classList.remove('uncut'), ms);
}

const PACK_R = '12%/9%'; // its corners, as .pack (card.css)
const PACK_COLORS = ['var(--pack-a)', '#fff', 'var(--pack-b)', 'var(--pack-c)'];
/** The pack charges for this long before it blows up (ms), and grows this much. */
const CHARGE_MS = 620, SWELL = 1.2;
/** The thing touched starts moving at once; what breaks it is made this long after, while it moves (ms). */
export const BUILD_AT = 60;
// The tremble while it charges: [share of the time, turn (degrees), scale].
const TREMBLE = [[.42, -1.2, 1.02], [.5, 1.4, 1.03], [.58, -1.8, 1.05], [.65, 2.1, 1.06], [.72, -2.5, 1.08], [.79, 2.8, 1.1], [.86, -3.1, 1.12], [.93, 3.3, 1.15]];

/** The burst of a pack whose centre is at `c`, broken as `s`, held until release(). */
function packBurst(c, s, w, h, html) {
  const l = layerOver({ left: c.x - w / 2, top: c.y - h / 2, width: w, height: h }, document.body, 'bx-pack');
  l.style.scale = SWELL;
  ring(l, w * 2.8);
  throwPieces(l, piecesOf(s, w, h, html, PACK_R), { far: w * 1.25, fall: h * .65, ms: 950 });
  throwBits(l, 16, PACK_COLORS, { far: w * 1.45, fall: h * .6, ms: 1050 });
  blaze(l, w * 2.4);
  hold(l);
  return l;
}

/**
 * The first time the browser draws pieces cut and lit like these it has to get ready for it (0.4 s, seen in the
 * middle of the first pack opened): done once, unseen, while the pack `pack` waits to be opened.
 */
let warm = false;
export function warmUp(pack, html) {
  if (warm || !pack?.isConnected || !pack.offsetWidth) return;
  warm = true;
  const w = pack.offsetWidth, h = pack.offsetHeight, s = shatter(w, h, { n: 6 }), l = packBurst({ x: w, y: h }, s, w, h, html);
  const loose = breakUp(l, s, w, h, html, { ms: 600, beats: [100, 200, 300], radius: PACK_R, since: 450 });
  hold(l);
  setTimeout(() => { loose.remove(); l.remove(); }, 400);
}

/**
 * The pack in `box` (it holds a .pack, copied from `html`) charges and blows up: it squats, swells and trembles more
 * and more while it cracks and light comes out of it, then it flies to pieces and `then()` puts something else in its
 * place, under the pieces. `dy`: how far from its place it is seen at first (what is around it has just changed): it
 * goes there meanwhile. `ms`: how long it charges.
 */
export function explode(box, html, then, { dy = 0, ms = CHARGE_MS } = {}) {
  const pack = box.querySelector('.pack'), w = pack.offsetWidth, h = pack.offsetHeight;
  const glow = el('bx-glow'), t0 = performance.now();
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
    const s = shatter(w, h), heat = el('bx-heat'), since = performance.now() - t0;
    breakUp(pack.parentElement, s, w, h, html, { ms, beats: [.34, .56, .76].map(k => k * ms), radius: PACK_R, since }).append(heat);
    heat.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(.5)', opacity: .2, offset: .7 }, { transform: 'scale(1.3)', opacity: 1 }], { ...opts, delay: -since, easing: 'ease-in' });
    // The burst, as large as the pack will have grown, where it stands now: at the blow it is moved to where it is then.
    setTimeout(() => { c0 = mid(); l = packBurst(c0, s, w, h, html); }, ms * .3);
  }, BUILD_AT);
  setTimeout(() => {
    if (!box.isConnected) { l?.remove(); return then(); }
    const c = mid();
    l.style.translate = `${c.x - c0.x}px ${c.y - c0.y}px`;
    then();
    release(l);
    kick(stage);
    setTimeout(() => l.remove(), 1150);
  }, ms);
}

/** A pack of a stack blows up at once, in a few pieces (many of them, one after the other: little work each). */
export function pop(box, html) {
  const pack = box.querySelector('.pack'), w = pack.offsetWidth, h = pack.offsetHeight, r = pack.getBoundingClientRect();
  const l = layerOver({ left: r.left, top: r.top, width: w, height: h }, document.body, 'bx-pack');
  box.style.visibility = 'hidden';
  throwPieces(l, piecesOf(shatter(w, h, { n: 6 }), w, h, html, PACK_R), { far: w * 1.4, fall: h * .6, ms: 620 });
  blaze(l, w * 1.7, 240);
  setTimeout(() => l.remove(), 680);
}
