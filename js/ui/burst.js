// Things that blow up: the pack being opened (ui/packs.js) and the back of a Legendary card (reveal.js). The object
// really breaks: from the very point where it was hit outward, more of it at each beat comes apart in pointed splinters,
// each a copy of the object cut to its shape, that move and turn a little away from each other. No crack is drawn: the
// cracks are the gaps between the splinters, with the light inside coming through. Then the same splinters are thrown
// in 3D away from where it broke, falling.
//
// The geometry is pure (tests/burst.test.js). In the page every splinter and light is a small picture (paint.js; a
// "kit" is all that one burst needs), painted ahead while nothing moves, or, for the splinters of a pack, that depend
// on the point touched, a few at a time just after the touch: the animation only moves them, with the Web Animations
// API, transform and opacity only. What is thrown is in a fixed layer over everything (the stage scrolls: it would cut
// it). Never made with "reduce motion" (the callers check still()).
import { buzz } from '../util.js';
import { ahead, soon, packArt, splinter, hollow, disc, ringArt, blazeArt, heatArt, colorOf, tint } from './paint.js';

export const rnd = (a, b, rng = Math.random) => a + rng() * (b - a);

/** `v` kept between 0 and `m`. */
const within = (v, m) => Math.max(0, Math.min(m, v));

/** The straight edge from a to b as a broken one: a few straight stretches with sharp corners between them, never a wave. */
function jag(a, b, w, h, rng) {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  if (l < 24) return [a, b];
  const k = Math.min(l * .07, 6) * rnd(.35, 1, rng) * (rng() < .5 ? -1 : 1), t = rnd(.25, .75, rng);
  const m = { x: within(a.x + (b.x - a.x) * t - (b.y - a.y) / l * k, w), y: within(a.y + (b.y - a.y) * t + (b.x - a.x) / l * k, h) };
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

/** How far the edge of the box is from `o` along the angle `a`. */
const edgeAt = (o, w, h, a) => {
  const c = Math.cos(a), q = Math.sin(a);
  return Math.min(c > 0 ? (w - o.x) / c : c < 0 ? -o.x / c : Infinity, q > 0 ? (h - o.y) / q : q < 0 ? -o.y / q : Infinity);
};

/**
 * The angles of the `n` long cracks that run from `o` to the edges: closer together toward the far edges, where there is
 * more to break (hit near a side, most of them cross the box), and never two of them near half a turn apart, so that the
 * parts between them are convex.
 */
function raysFrom(o, w, h, n, rng) {
  const N = 180, reach = Array.from({ length: N }, (_, i) => edgeAt(o, w, h, (i + .5) / N * Math.PI * 2)), most = Math.max(...reach), at = rng();
  const off = Array.from({ length: n }, (_, i) => (i + rnd(-.27, .27, rng)) / n);
  for (let even = .3; ; even = even * 2 + .2) { // the more even, the wider the narrow side's share
    const w8 = reach.map(d => d / most + even), all = w8.reduce((a, b) => a + b, 0);
    const angles = off.map(u => {
      let left = ((u + at) % 1 + 1) % 1 * all, i = 0;
      while (i < N - 1 && left > w8[i]) left -= w8[i++];
      return (i + left / w8[i]) / N * Math.PI * 2;
    }).sort((a, b) => a - b);
    if (even > 40 || angles.every((a, i) => (i ? a - angles[i - 1] : a + Math.PI * 2 - angles.at(-1)) < 2.6)) return angles;
  }
}

/**
 * How a w × h box breaks, hit at the point `at` (anywhere in it; without it, near its middle), into `n` splinters. As in a
 * real break, long cracks run from that very point to the edges; then the parts between them break across, each new crack
 * stopping at the ones already there, and where they have grown wide they fork: pointed pieces around the point,
 * larger ones away from it, with broken edges two neighbours share.
 * Returns { o, pieces }: `o` the point, the pieces from the nearest to it to the farthest: { pts: the outline, inner: the
 * parts of it inside the box (not on its border), tip: whether it has its point there, far: how far it is, 0..1,
 * rank: of those with no point there, the share of them that are nearer }. They cover the box, without overlaps.
 */
export function shatter(w, h, { n = 18, at = null, rng = Math.random } = {}) {
  // At least a hair inside, so that no crack is as long as nothing.
  const inside = (v, m) => 1.5 + within(v - 1.5, m - 3);
  const o = at ? { x: inside(at.x, w), y: inside(at.y, h) } : { x: w * rnd(.4, .6, rng), y: h * rnd(.36, .54, rng) };
  const turn = a => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const corners = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], R = Math.max(...corners.map(p => Math.hypot(p.x - o.x, p.y - o.y)));
  const angles = raysFrom(o, w, h, Math.min(n, Math.max(5, Math.round(n / 3))), rng), rays = angles.length;
  const ends = angles.map(a => {
    const d = edgeAt(o, w, h, a);
    return { x: within(o.x + Math.cos(a) * d, w), y: within(o.y + Math.sin(a) * d, h) };
  });
  let cells = angles.map((a, i) => {
    const wide = turn(angles[(i + 1) % rays] - a), of = p => turn(Math.atan2(p.y - o.y, p.x - o.x) - a);
    return [o, ends[i], ...corners.filter(p => of(p) < wide).sort((p, q) => of(p) - of(q)), ends[(i + 1) % rays]];
  });
  while (cells.length < n) {
    // The next to break: the largest, but the near ones break finer.
    let best = 0, top = -1;
    cells.forEach((c, i) => { const m = massOf(c), v = m.area / (.2 + Math.hypot(m.x - o.x, m.y - o.y) / R) ** 1.4 * rnd(.6, 1.4, rng); if (v > top) { top = v; best = i; } });
    // Seen from the point: across, a pointed piece or a long one; along, from its middle outward, one as wide as long (a fork).
    const c = cells[best], m = massOf(c), d = Math.hypot(m.x - o.x, m.y - o.y), u = { x: (m.x - o.x) / d, y: (m.y - o.y) / d };
    const along = c.map(p => (p.x - o.x) * u.x + (p.y - o.y) * u.y), wide = c.map(p => (p.y - o.y) * u.x - (p.x - o.x) * u.y);
    const lo = Math.min(...along), hi = Math.max(...along), tip = c.includes(o), a = Math.atan2(u.y, u.x);
    const across = tip || hi - lo > (Math.max(...wide) - Math.min(...wide)) * .95, r = lo + (hi - lo) * (tip ? rnd(.3, .52, rng) : rnd(.4, .6, rng));
    let two = across ? split(c, { x: o.x + u.x * r, y: o.y + u.y * r }, a + Math.PI / 2 + rnd(-.38, .38, rng)) : split(c, m, a + rnd(-.3, .3, rng));
    if (two.some(p => p.length < 3 || massOf(p).area < 4)) two = split(c, m, a + Math.PI / 2);
    cells.splice(best, 1, ...two);
  }
  // The corners of all the pieces, once each; where a crack stops at another, its end is a corner of the piece across too.
  const snap = (v, m) => v < 1e-3 ? 0 : v > m - 1e-3 ? m : v; // a corner on the border is exactly on it
  const V = [], idOf = p0 => { const p = { x: snap(p0.x, w), y: snap(p0.y, h) }; let i = V.findIndex(v => Math.hypot(v.x - p.x, v.y - p.y) < 1e-4); if (i < 0) i = V.push({ ...p }) - 1; return i; };
  const rings = cells.map(c => c.map(idOf).filter((v, i, a) => v !== a[(i + 1) % a.length])).map(c => c.flatMap((i, k) => {
    const a = V[i], j = c[(k + 1) % c.length], b = V[j], l = Math.hypot(b.x - a.x, b.y - a.y);
    const along = V.map((v, x) => ({ x, t: ((v.x - a.x) * (b.x - a.x) + (v.y - a.y) * (b.y - a.y)) / l, d: Math.abs((v.x - a.x) * (b.y - a.y) - (v.y - a.y) * (b.x - a.x)) / l }));
    return [i, ...along.filter(v => v.x !== i && v.x !== j && v.d < 1e-3 && v.t > 0 && v.t < l).sort((p, q) => p.t - q.t).map(v => v.x)];
  }));
  // Each corner a little off its place (those on the border along it), so that no crack is straight; not the point of the blow.
  const near = V.map(() => Infinity), on = V.map(v => ({ x: v.x === 0 || v.x === w, y: v.y === 0 || v.y === h }));
  for (const c of rings) c.forEach((i, k) => { const j = c[(k + 1) % c.length], l = Math.hypot(V[i].x - V[j].x, V[i].y - V[j].y); near[i] = Math.min(near[i], l); near[j] = Math.min(near[j], l); });
  const P = V.map((v, i) => { const k = v.x === o.x && v.y === o.y ? 0 : Math.min(6, near[i] * .18); return { x: on[i].x ? v.x : within(v.x + rnd(-k, k, rng), w), y: on[i].y ? v.y : within(v.y + rnd(-k, k, rng), h) }; });
  const shared = new Map(); // the broken edge between two pieces, from its first corner to the second
  const pieces = rings.map(c => {
    const pts = [], inner = [], tip = c.some(i => V[i].x === o.x && V[i].y === o.y);
    c.forEach((i, k) => {
      const j = c[(k + 1) % c.length], key = Math.min(i, j) + ':' + Math.max(i, j);
      if ((on[i].x && on[j].x && V[i].x === V[j].x) || (on[i].y && on[j].y && V[i].y === V[j].y)) return pts.push(P[i]);
      if (!shared.has(key)) shared.set(key, jag(P[Math.min(i, j)], P[Math.max(i, j)], w, h, rng));
      const line = i < j ? shared.get(key) : [...shared.get(key)].reverse();
      inner.push(line);
      pts.push(...line.slice(0, -1));
    });
    const m = massOf(pts);
    return { pts, inner, tip, far: Math.hypot(m.x - o.x, m.y - o.y) };
  });
  const most = Math.max(...pieces.map(p => p.far));
  for (const p of pieces) p.far /= most;
  pieces.sort((a, b) => a.far - b.far);
  const rest = pieces.filter(p => !p.tip);
  rest.forEach((p, i) => { p.rank = i / rest.length; });
  return { o, pieces };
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

/** At which of the `beats` a piece comes off: first all those with their point where the blow fell, then as many at each, from the nearest to the farthest. */
export const beatOf = (p, beats) => p.tip ? 0 : Math.min(beats - 1, 1 + Math.floor(p.rank * (beats - 1)));

/**
 * The pictures of `art` (w × h) broken into `n` splinters, hit at `at` (shatter): { s: how, pieces: [{ el, dx, dy: where
 * it is from the blow }], hollows: the light under the pieces that come off at each of the `beats` }. `light`: its
 * colour (or one for each beat), `white`: how far it is white (paint.js hollow()). A generator (paint.js ahead(), soon()): a few splinters at each step.
 */
export function* breakKit(art, w, h, { n, light, white, at, beats = 3 }) {
  const s = shatter(w, h, { n, at }), pieces = [], hollows = [];
  yield;
  for (const p of s.pieces) {
    const m = massOf(p.pts);
    pieces.push({ el: named(splinter(art, p, w, h, rnd(-.12, .14)), 'bx-piece'), dx: m.x - s.o.x, dy: m.y - s.o.y });
    if (pieces.length % 3 === 0) yield;
  }
  for (let k = 0; k < beats; k++) {
    hollows.push(named(hollow(s.pieces.filter(p => beatOf(p, beats) === k), s.o, w, h, art, Array.isArray(light) ? light[k] : light, white), 'bx-full'));
    yield;
  }
  return { s, w, h, pieces, hollows };
}

/** A point of a box, `o` (px from its corner): what is `centred` in it is centred there. */
export function pointIn(box, o) {
  const p = el('bx-point');
  p.style.cssText = `left:${o.x.toFixed(1)}px;top:${o.y.toFixed(1)}px`;
  box.append(p);
  return p;
}

/**
 * The object breaking, laid over it in `host` (as large as it) during a charge of `ms`, from the pictures of `kit`
 * (breakKit, with `heat`: the light growing over the point of the blow): at each of the `beats` (as many as the kit's)
 * more pieces come apart, so that the cracks run from that point outward, and those already loose open further. Under a
 * loose piece there is the light (its hollow), seen where the pieces no longer meet. `since`: how long ago the charge
 * began (ms). Returns the element, to remove at the end.
 */
export function breakUp(host, { s, w, h, pieces, hollows, heat }, { ms, beats, since = 0 }) {
  const gap = beats[1] - beats[0], q = Math.min(1, gap / 300); // a jolt is over before the next beat, however short the charge
  const wide = gap < 120 ? 1 : 1.4; // slow beats: each is to be seen
  const all = el('bx-break'), opts = { duration: ms, delay: -since, fill: 'both' };
  hollows.forEach((c, k) => c.animate([{ opacity: 0 }, { opacity: 0, offset: beats[k] / ms }, { opacity: 1, offset: beats[k] / ms }, { opacity: 1 }], opts));
  pieces.forEach((p, i) => {
    const k = beatOf(s.pieces[i], beats.length), lag = s.pieces[i].far * 70 * q, turn = rnd(-2.6, 2.6), tip = [rnd(-11, 11), rnd(-11, 11)], by = rnd(.018, .045) * wide, slip = [rnd(-1, 1) * wide, rnd(-1, 1) * wide];
    // How far it stands off its place, 0..1 and past it at the very end: away from the blow, turned, tipped.
    const off = (a, offset, easing = 'linear') => ({ opacity: 1, offset, easing, transform: `translate(${((p.dx * by + slip[0]) * a).toFixed(2)}px,${((p.dy * by + slip[1]) * a).toFixed(2)}px) perspective(500px) rotateX(${(tip[0] * a).toFixed(2)}deg) rotateY(${(tip[1] * a).toFixed(2)}deg) rotate(${(turn * a).toFixed(2)}deg)` });
    // Seen from the beat, with its hollow; it moves a moment later the farther it is.
    const at = beats[k] / ms, frames = [{ ...off(0, 0), opacity: 0 }, { ...off(0, at), opacity: 0 }, off(0, at)];
    if (gap < 120) { // the beats run together: one jolt as the crack passes, then it only opens
      frames.push(off(0, at, 'ease-out'), off(.45, Math.min(.97, (beats[k] + 70) / ms), 'ease-in'));
    } else for (let j = k, a = .42; j < beats.length; j++, a += .22) {
      const t = beats[j] + lag;
      frames.push(off(j > k ? a - .2 : 0, t / ms, 'ease-out'));
      frames.push(off(a * 1.35, (t + 55 * q) / ms, 'ease-in-out'), off(a, (t + 150 * q) / ms, 'ease-in'));
    }
    frames.push(off(1.5, 1));
    p.el.animate(frames, opts);
  });
  all.append(...hollows, ...pieces.map(p => p.el));
  const far = Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => Math.hypot(x - s.o.x, y - s.o.y)));
  centred(pointIn(all, s.o), heat, Math.min(far * 2, h * 1.7)).animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(.3)', opacity: .3, offset: .7 }, { transform: 'scale(1.1)', opacity: 1 }], { ...opts, easing: 'ease-in' });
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

/** The keyframes `frames` of what starts in `delay` ms (0: now) and is not to be seen before: until then an animation shows
 *  the last of its keyframes at 0, so it is there that it is hidden, and it appears a hair after. */
export const unseen = (frames, delay = 1) => delay ? [{ ...frames[0], opacity: 0, offset: 0 }, { opacity: 1, ...frames[0], offset: .001 }, ...frames.slice(1).map(f => ({ opacity: 1, ...f }))] : frames;

/** Throw the pieces of a kit from where they stand in `layer`, `far` px away or so, over `ms`, in `delay` ms (not seen before). */
export function throwPieces(layer, pieces, { far, fall, ms, delay = 0 }) {
  layer.prepend(...pieces.map(p => p.el));
  for (const p of pieces) {
    for (const a of p.el.getAnimations()) a.cancel(); // those of breakUp()
    const a = rnd(-.3, .3), dx = p.dx * Math.cos(a) - p.dy * Math.sin(a), dy = p.dx * Math.sin(a) + p.dy * Math.cos(a);
    p.el.animate(unseen(toss({
      dx, dy, far: far * rnd(.65, 1.2), fall: fall * rnd(.7, 1.2), spin: rnd(160, 460) * (Math.random() < .5 ? -1 : 1),
      axis: [rnd(-1, 1), rnd(-1, 1), rnd(-.6, .6)], scale: rnd(.55, 1.25),
    }), delay), { duration: ms * rnd(.8, 1), delay, fill: 'both' });
  }
}

/** Small bits thrown all around from the middle of `layer` and falling: `colors` are taken in turn. `delay` as above. */
export function throwBits(layer, n, colors, { far, fall, ms, delay = 0 }) {
  for (let i = 0; i < n; i++) {
    const b = el('bx-bit'), a = (i + rnd(-.4, .4)) / n * Math.PI * 2, s = rnd(5, 11);
    b.style.cssText = `width:${s.toFixed(1)}px;height:${(s * rnd(.5, 1)).toFixed(1)}px;background:${colors[i % colors.length]}`;
    layer.append(b);
    b.animate(unseen(toss({ dx: Math.cos(a), dy: Math.sin(a) - .25, far: far * rnd(.5, 1.15), fall: fall * rnd(.6, 1.3), spin: rnd(300, 900), axis: [rnd(-1, 1), rnd(-1, 1), .4], scale: .7, fade: .65 }), delay),
      { duration: ms * rnd(.7, 1), delay, fill: 'both' });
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
  centred(layer, art, size).animate(unseen([{ transform: 'scale(.12)', opacity: 1 }, { opacity: .8, offset: .35 }, { transform: 'none', opacity: 0 }], delay),
    { duration: ms, delay, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' });
}

/** The light of the burst (blazeArt) in the middle of `layer`, `size` px across: it opens at once and fades. `delay` as above. */
export function blaze(layer, art, size, ms = 420, delay = 0) {
  const frames = [{ transform: 'scale(.62)', opacity: 1 }, { transform: 'scale(.9)', opacity: .9, offset: .25 }, { transform: 'none', opacity: 0 }];
  centred(layer, art, size).animate(unseen(frames, delay),
    { duration: ms, delay, easing: 'ease-out', fill: 'both' });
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

export const PACK_COLORS = ['var(--pack-a)', '#fff', 'var(--pack-b)', 'var(--pack-c)'];
/** The pack charges for this long before it blows up (ms), and grows this much. */
const CHARGE_MS = 620, SWELL = 1.2;
/** The thing touched starts moving at once; what breaks it is put on it this long after (ms). */
export const BUILD_AT = 30;
/** When the cracks of a pack move on, from the point touched to the far corner, as shares of the charge, and into how many pieces it breaks. */
const RUN = [.22, .3, .38, .46, .54, .62], PACK_N = 24;
/** How far the pack leans toward the finger that presses it (degrees, at its edge). */
const PRESS = 13;
// The tremble while it charges: [share of the time, turn (degrees), scale].
const TREMBLE = [[.42, -1.2, 1.02], [.5, 1.4, 1.03], [.58, -1.8, 1.05], [.65, 2.1, 1.06], [.72, -2.5, 1.08], [.79, 2.8, 1.1], [.86, -3.1, 1.12], [.93, 3.3, 1.15]];

/** The pictures of a pack blowing up (`label`: its band's) that do not depend on where it is touched. A generator, for ahead(). */
function* packKit(w, h, label) {
  const color = colorOf('--pack-a'), art = packArt(w, h, label);
  yield;
  return { art, heat: heatArt(color), ring: ringArt(color), blaze: blazeArt(color), glow: disc([[0, tint(color, .85)], [.35, tint(color, .85)], [1, tint(color, .85, 0)]]) };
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
 * Where the click `e` hit the pack `pack`, in px from its corner as it stands (floating, turned); null when it was not a
 * finger (the keyboard, a screen reader). What is on the pack does not take the finger (packs.css), so the event is the pack's own.
 */
export function hitOf(e, pack) {
  if (!e.detail && !e.clientX && !e.clientY) return null;
  if (e.target === pack) return { x: e.offsetX, y: e.offsetY };
  const r = pack.getBoundingClientRect(); // on its button but beside it: its nearest point
  return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * pack.offsetWidth, y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * pack.offsetHeight };
}

/**
 * The pack in `box` (it holds a .pack, `label` on its band) charges and blows up, hit at `at` (hitOf; without it, near its
 * middle): it leans under the finger, squats, swells and trembles more and more while the cracks run from that point and
 * light comes out of them, then it flies to pieces, away from there, and `then(rect)` puts something else in its place,
 * under the pieces (`rect`: where the pack was, as large as it had grown). `dy`: how far from its place it is seen at
 * first (what is around it has just changed): it goes there meanwhile. `ms`: how long it charges.
 * The splinters depend on the point touched, so they are cut from the pack's picture (made ahead, prepare()) after the
 * touch, a few at a time while the pack is already moving (soon()): the first crack opens some 0.13 s after it.
 */
export function explode(box, label, then, { dy = 0, ms = CHARGE_MS, at = null } = {}) {
  const pack = box.querySelector('.pack'), w = pack.offsetWidth, h = pack.offsetHeight, o = at ?? { x: w / 2, y: h * .46 };
  const kit = kitFor(pack, label).get(), glow = named(kit.glow, 'bx-glow'), t0 = performance.now();
  box.prepend(glow);
  const opts = { duration: ms, fill: 'both' }, lx = (o.x / w * 2 - 1) * PRESS, ly = (o.y / h * 2 - 1) * PRESS;
  const k = (offset, y, sx, sy, r, press, easing = 'linear') => ({ offset, easing, transform: `perspective(700px) translateY(${y}px) rotateX(${(-ly * press).toFixed(2)}deg) rotateY(${(lx * press).toFixed(2)}deg) rotate(${r}deg) scale(${sx},${sy})` });
  box.animate([
    k(0, dy, 1, 1, 0, 0, 'ease-out'),
    k(.18, dy * .4 + 5, 1.04, .93, 0, 1, 'ease-in-out'),
    k(.33, dy * .1 - 4, .98, 1.03, 0, -.25),
    ...TREMBLE.map(([offset, r, s]) => k(offset, 0, s, s, r, 0)),
    k(1, 0, SWELL, SWELL, 0, 0),
  ], opts);
  const stage = box.closest('.stage');
  uncut(stage, ms + 400);
  glow.animate([{ transform: 'scale(.6)', opacity: 0 }, { opacity: .25, offset: .4 }, { transform: 'scale(1.15)', opacity: 1 }], { ...opts, easing: 'ease-in' });
  buzz([12, 110, 16, 90, 20, 80, 24, 70, 28, 50, 30, 30, 90]);
  const mid = () => { const r = pack.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  let l = null, c0 = null, job = null, broken = false;
  setTimeout(() => {
    job = soon(() => breakKit(kit.art, w, h, { n: PACK_N, light: tint('#d8ffd0', .6), at: o, beats: RUN.length }), made => {
      Object.assign(kit, made);
      broken = true;
      breakUp(pack.parentElement, kit, { ms, beats: RUN.map(k => k * ms), since: performance.now() - t0 });
    });
    // The burst, as large as the pack will have grown, where it stands now: at the blow it is moved to where it is then.
    c0 = mid();
    l = layerOver({ left: c0.x - w / 2, top: c0.y - h / 2, width: w, height: h }, document.body);
    l.style.scale = SWELL;
    const from = pointIn(l, o);
    ring(from, kit.ring, w * 2.8);
    throwBits(from, 14, PACK_COLORS, { far: w * 1.45, fall: h * .6, ms: 1050 });
    blaze(from, kit.blaze, w * 2.4);
    hold(l);
  }, BUILD_AT);
  setTimeout(() => {
    if (!box.isConnected) { l?.remove(); return then(); }
    if (!broken) job.get(); // a very slow phone: whatever is left, now
    const c = mid();
    l.style.translate = `${c.x - c0.x}px ${c.y - c0.y}px`;
    box.style.visibility = 'hidden';
    throwPieces(l, kit.pieces, { far: w * 1.25, fall: h * .65, ms: 950 });
    release(l);
    kick(stage);
    afterBlow(() => then({ x: c.x, y: c.y, width: w * SWELL, height: h * SWELL }));
    setTimeout(() => l.remove(), 1150);
  }, ms);
}
