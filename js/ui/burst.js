// Things that blow up: the pack being opened (ui/packs.js) and the back of a Legendary card (reveal.js). The object
// cracks, light coming through the cracks, then flies to pieces along those same cracks: each piece is a copy of the
// object cut to the piece's shape, thrown in 3D away from where it broke, and falling.
//
// The geometry is pure (tests/burst.test.js). In the page the pieces, the ring, the flash and the bits are put in a
// fixed layer over everything (the stage scrolls: it would cut them) and moved with the Web Animations API, transform
// and opacity only; each is drawn once. They are never made with "reduce motion" (the callers check still()).
import { buzz } from '../util.js';

export const rnd = (a, b, rng = Math.random) => a + rng() * (b - a);

/**
 * How a w × h box breaks: `n` cracks run from a point near its middle to its edges, each bending once on the way,
 * where another crack joins it to the next (not with `rings: 1`: n large pieces, for a small burst). Returns
 * { o: the point, pieces: [[{x, y}, …], …] (they cover the box, without overlaps), cracks: [first, second, third],
 * lists of lines in the order they open }.
 */
export function shatter(w, h, { n = 8, rings = 2, rng = Math.random } = {}) {
  const o = { x: w * rnd(.43, .57, rng), y: h * rnd(.4, .54, rng) }, step = Math.PI * 2 / n, a0 = rnd(0, step, rng);
  const at = (a, k) => { // the point of the ray at angle `a`, a share `k` of the way to the edge
    const c = Math.cos(a), s = Math.sin(a);
    const d = Math.min(c > 0 ? (w - o.x) / c : c < 0 ? -o.x / c : Infinity, s > 0 ? (h - o.y) / s : s < 0 ? -o.y / s : Infinity);
    return { x: o.x + c * d * k, y: o.y + s * d * k };
  };
  const rays = Array.from({ length: n }, (_, i) => {
    const a = a0 + (i + rnd(-.25, .25, rng)) * step;
    return { a, out: at(a, 1), mid: at(a + rnd(-.18, .18, rng) * step, rnd(.36, .58, rng)) };
  });
  const corners = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }].map(p => ({ ...p, a: Math.atan2(p.y - o.y, p.x - o.x) }));
  const pieces = [];
  rays.forEach((r, i) => {
    const q = rays[(i + 1) % n], end = q.a + (i === n - 1 ? Math.PI * 2 : 0);
    // The corners of the box between the two rays, in the order they are met.
    const between = corners.map(c => { let a = c.a; while (a < r.a) a += Math.PI * 2; while (a >= r.a + Math.PI * 2) a -= Math.PI * 2; return { x: c.x, y: c.y, a }; })
      .filter(c => c.a > r.a && c.a < end).sort((a, b) => a.a - b.a).map(({ x, y }) => ({ x, y }));
    if (rings === 1) return pieces.push([o, r.mid, r.out, ...between, q.out, q.mid]);
    pieces.push([o, r.mid, q.mid], [r.mid, r.out, ...between, q.out, q.mid]);
  });
  return {
    o, pieces,
    cracks: [
      rays.filter((_, i) => i % 2 === 0).map(r => [o, r.mid]),
      [...rays.filter((_, i) => i % 2).map(r => [o, r.mid]), ...rays.filter((_, i) => i % 2 === 0).map(r => [r.mid, r.out])],
      [...rays.filter((_, i) => i % 2).map(r => [r.mid, r.out]), ...(rings === 1 ? [] : rays.map((r, i) => [r.mid, rays[(i + 1) % n].mid]))],
    ],
  };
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

/** The three sets of cracks (shatter) as drawings to lay over the object, one over the other, not shown yet. */
export function cracks(s, w, h) {
  return s.cracks.map(lines => {
    const d = lines.map(l => 'M' + l.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')).join('');
    const c = el('bx-cracks', `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="lit" d="${d}"/><path d="${d}"/></svg>`);
    c.style.opacity = 0;
    return c;
  });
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

/** The pieces of `html` (an object as large as the layer, w × h), broken as `s`, not thrown yet. */
export function piecesOf(s, w, h, html) {
  return s.pieces.map(pts => {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x = Math.min(...xs), y = Math.min(...ys);
    const e = el('bx-piece', `<span class="bx-in" style="left:${-x}px;top:${-y}px;width:${w}px;height:${h}px">${html}</span>`);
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

const PACK_COLORS = ['var(--pack-a)', '#fff', 'var(--pack-b)', 'var(--pack-c)'];
/** The pack charges for this long before it blows up (ms), and grows this much. */
const CHARGE_MS = 620, SWELL = 1.2;
// The tremble while it charges: [share of the time, turn (degrees), scale].
const TREMBLE = [[.42, -1.2, 1.02], [.5, 1.4, 1.03], [.58, -1.8, 1.05], [.65, 2.1, 1.06], [.72, -2.5, 1.08], [.79, 2.8, 1.1], [.86, -3.1, 1.12], [.93, 3.3, 1.15]];

/**
 * The pack in `box` (it holds a .pack, copied from `html`) charges and blows up: it squats, swells and trembles more
 * and more while it cracks and light comes out of it, then it flies to pieces and `then()` puts something else in its
 * place, under the pieces. `dy`: how far from its place it is seen at first (what is around it has just changed): it
 * goes there meanwhile. `ms`: how long it charges.
 */
export function explode(box, html, then, { dy = 0, ms = CHARGE_MS } = {}) {
  const pack = box.querySelector('.pack'), w = pack.offsetWidth, h = pack.offsetHeight;
  const s = shatter(w, h), pieces = piecesOf(s, w, h, html), lines = cracks(s, w, h);
  const heat = el('bx-heat'), glow = el('bx-glow');
  pack.append(heat, ...lines);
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
  lines.forEach((c, i) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay: ms * [.36, .58, .78][i], fill: 'both' }));
  heat.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(.6)', opacity: .5, offset: .6 }, { transform: 'scale(1.5)', opacity: 1 }], { ...opts, easing: 'ease-in' });
  glow.animate([{ transform: 'scale(.6)', opacity: 0 }, { opacity: .25, offset: .4 }, { transform: 'scale(1.15)', opacity: 1 }], { ...opts, easing: 'ease-in' });
  buzz([12, 200, 16, 110, 20, 70, 26, 50, 30, 30, 90]);
  // The burst, as large as the pack will have grown, where it stands now: at the blow it is moved to where it is then.
  const mid = () => { const r = pack.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const c0 = mid(), l = layerOver({ left: c0.x - w / 2, top: c0.y - h / 2, width: w, height: h }, document.body, 'bx-pack');
  l.style.scale = SWELL;
  ring(l, w * 2.8);
  throwPieces(l, pieces, { far: w * 1.25, fall: h * .65, ms: 950 });
  throwBits(l, 16, PACK_COLORS, { far: w * 1.45, fall: h * .6, ms: 1050 });
  blaze(l, w * 2.4);
  hold(l);
  setTimeout(() => {
    if (!box.isConnected) { l.remove(); return then(); }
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
  throwPieces(l, piecesOf(shatter(w, h, { n: 5, rings: 1 }), w, h, html), { far: w * 1.4, fall: h * .6, ms: 620 });
  blaze(l, w * 1.7, 240);
  setTimeout(() => l.remove(), 680);
}
