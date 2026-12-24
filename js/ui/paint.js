// The pictures of what blows up (burst.js, reveal.js), painted ahead on small canvases while nothing moves: the pack and
// the card's back, cut into splinters, the light in the gaps, rings, halos, sparks. During the animation the browser
// then only moves ready pictures. Made of page elements (copies of the pack cut by clip-path, blurs, gradients) all of
// them were drawn by the graphics chip in the middle of the animation: on a phone the first time was hardly seen.
//
// The canvases are kept out of the graphics chip (willReadFrequently): painted by the processor, ahead, they only have
// to be handed over. Colours come from the page's (base.css); the pack and the back look as .pack and .cover (card.css).
import { ICONS } from './card.js';

/** The canvas of a w × h picture (px) at `k` times the size, and its context, already scaled. */
export function sheet(w, h, k = Math.min(devicePixelRatio || 1, 2)) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k));
  c.style.width = w + 'px'; c.style.height = h + 'px';
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(c.width / w, c.height / h);
  return { c, g };
}

/** A colour of base.css, as written there (a hexadecimal). */
export const colorOf = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
/** `hex` for a share, white for the rest; `a`: its opacity. */
export function tint(hex, share = 1, a = 1) {
  const n = parseInt(hex.slice(1), 16), v = s => Math.round((n >> s & 255) * share + 255 * (1 - share));
  return `rgba(${v(16)},${v(8)},${v(0)},${a})`;
}

/* ---- the pack and the card's back ---- */

/** CSS's linear-gradient(deg, …): the gradient line crosses the whole box. */
function linear(g, w, h, deg, stops) {
  const a = deg * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a), l = (Math.abs(w * x) + Math.abs(h * y)) / 2;
  const f = g.createLinearGradient(w / 2 - x * l, h / 2 - y * l, w / 2 + x * l, h / 2 + y * l);
  for (const [at, c] of stops) f.addColorStop(at, c);
  return f;
}
const box = (g, x, y, w, h, rx, ry = rx) => g.roundRect(x, y, w, h, { x: rx, y: ry });

/** The app's hexagon (ICONS.hex), `size` px wide, its centre at x, y. */
function hexagon(g, x, y, size) {
  g.save();
  g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
  for (const [, d] of ICONS.hex.matchAll(/ d="([^"]+)"/g)) g.stroke(new Path2D(d));
  g.beginPath(); g.arc(12, 12, 2.6, 0, Math.PI * 2); g.stroke();
  g.restore();
}

const packFill = (g, w, h) => linear(g, w, h, 160, [[0, colorOf('--pack-a')], [.4, colorOf('--pack-b')], [1, colorOf('--pack-c')]]);

/** The corners of the two objects, as shares of their width and height. */
export const PACK_R = [.12, .09], CARD_R = [.055, .0393];

/** The white frame, 3.2% of the width, its inner corners as round as the outer ones. */
function frame(g, w, h, rx, ry) {
  const b = w * .032;
  g.beginPath(); g.rect(0, 0, w, h); box(g, b, b, w - 2 * b, h - 2 * b, rx, ry);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fill('evenodd');
}

/** The pack (.pack with its band's `label`). */
export function packArt(w, h, label) {
  const { c, g } = sheet(w, h), [rx, ry] = [w * PACK_R[0], h * PACK_R[1]];
  g.beginPath(); box(g, 0, 0, w, h, rx, ry); g.clip();
  g.fillStyle = packFill(g, w, h); g.fillRect(0, 0, w, h);
  for (const [dy, col] of [[2, 'rgba(255,255,255,.5)'], [-4, 'rgba(0,0,0,.08)']]) { // the light and dark filets
    g.beginPath(); g.rect(-1, -9, w + 2, h + 18); box(g, 0, dy, w, h, rx, ry); g.fillStyle = col; g.fill('evenodd');
  }
  g.fillStyle = 'rgba(255,255,255,.55)';
  for (let x = 0; x < w; x += w * .12) for (const y of [0, h * .93]) g.fillRect(x, y, w * .06, h * .07);
  hexagon(g, w / 2, h / 2, w * .52);
  const size = w * .11, bh = size * 1.6, y = h * .82 - bh;
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, w, bh);
  g.font = `900 ${size}px Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText(label, w / 2, y + bh / 2 + size * .04);
  frame(g, w, h, rx, ry);
  return c;
}

/** The back of a card (.cover). */
export function coverArt(w, h) {
  const { c, g } = sheet(w, h), q = w / 100, r = w * CARD_R[0];
  g.beginPath(); box(g, 0, 0, w, h, r); g.clip();
  g.fillStyle = packFill(g, w, h); g.fillRect(0, 0, w, h);
  g.save(); // the slanted stripes
  g.translate(w / 2, h / 2); g.rotate(-Math.PI / 6);
  g.fillStyle = 'rgba(255,255,255,.12)';
  for (let l = w * .866 + h * .5, x = -l / 2; x < l / 2; x += 9 * q) g.fillRect(x, -h, 3 * q, h * 2);
  g.restore();
  const x = w * .3, y = h * .25, f = g.createRadialGradient(x, y, 0, x, y, Math.hypot(w - x, h - y) * .45);
  f.addColorStop(0, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  frame(g, w, h, r, r);
  g.globalAlpha = .95;
  hexagon(g, w / 2, h / 2, w * .38);
  return c;
}

/* ---- broken ---- */

const trace = (g, pts, dx = 0, dy = 0) => pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x + dx, p.y + dy));

/**
 * One piece of `art` (w × h), as shatter() gives it: cut out, with the thickness of a splinter (a light edge toward the
 * light, a dark one away from it), catching the light its own way (`lit`: under 0 darker). It is placed where it was.
 */
export function splinter(art, { pts, inner }, w, h, lit, k) {
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x = Math.min(...xs), y = Math.min(...ys);
  const { c, g } = sheet(Math.max(1, Math.max(...xs) - x), Math.max(1, Math.max(...ys) - y), k);
  c.style.left = x + 'px'; c.style.top = y + 'px';
  g.translate(-x, -y);
  g.beginPath(); trace(g, pts); g.closePath(); g.clip();
  g.drawImage(art, 0, 0, w, h);
  g.globalCompositeOperation = 'source-atop'; // only on the object: its corners stay round
  g.fillStyle = lit > 0 ? `rgba(255,255,255,${lit})` : `rgba(0,32,44,${-lit})`; g.fillRect(x, y, w, h);
  g.lineWidth = 1.8; g.lineJoin = 'round';
  for (const [d, col] of [[-.9, 'rgba(0,40,50,.5)'], [.8, 'rgba(255,255,255,.5)']]) {
    g.beginPath(); for (const l of inner) trace(g, l, d, d);
    g.strokeStyle = col; g.stroke();
  }
  return c;
}

/** The light inside the object, seen where `pieces` have come off: white near the blow `o`, then `color`. */
export function hollow(pieces, o, w, h, [rx, ry], color) {
  const { c, g } = sheet(w, h, 1), f = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, h * .7);
  f.addColorStop(.45, '#fff'); f.addColorStop(1, color);
  g.beginPath(); box(g, 0, 0, w, h, w * rx, h * ry); g.clip();
  g.fillStyle = g.strokeStyle = f; g.lineWidth = .7;
  g.beginPath(); for (const p of pieces) { trace(g, p.pts); g.closePath(); }
  g.fill(); g.stroke();
  return c;
}

/** What `draw(g)` draws, blurred by `blur` px (as CSS's), in `color`: the shadow of the drawing, itself out of sight. */
function blurred(g, k, blur, color, away, draw) {
  g.save();
  g.shadowColor = color; g.shadowBlur = blur * k; g.shadowOffsetX = away * k;
  g.translate(-away, 0);
  draw(g);
  g.restore();
}

/** That light bleeding over the edges of the gaps. */
export function bleed(pieces, w, h, color) {
  const { c, g } = sheet(w, h, 1);
  blurred(g, 1, 7, color, w + 60, () => {
    g.lineWidth = 4; g.lineJoin = 'round'; g.globalAlpha = .75;
    g.beginPath(); for (const p of pieces) for (const l of p.inner) trace(g, l);
    g.stroke();
  });
  return c;
}

/* ---- light ---- */

/** A disc of light: `stops` [[share of the radius, colour], …]; soft, so painted small and shown as large as needed. */
export function disc(stops, px = 128) {
  const { c, g } = sheet(px, px, 1), f = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  for (const [at, col] of stops) f.addColorStop(at, col);
  g.fillStyle = f; g.fillRect(0, 0, px, px);
  return c;
}
export const ringArt = color => disc([[.74, tint(color, .7, 0)], [.9, tint(color, .7)], [1, tint(color, .7, 0)]], 256);
export const blazeArt = color => disc([[0, '#fff'], [.25, '#fff'], [.5, tint(color, .6)], [1, tint(color, .6, 0)]]);
export const heatArt = color => disc([[0, '#fff'], [.45, tint(color, .55)], [1, tint(color, .55, 0)]]);

/** The light around a w × h card, as box-shadow 0 0 blur spread color: nothing under the card itself. */
export function haloArt(w, h, blur, spread, color) {
  const m = blur + spread, k = blur > 30 ? .5 : 1, { c, g } = sheet(w + 2 * m, h + 2 * m, k), r = w * CARD_R[0];
  c.style.left = c.style.top = -m + 'px';
  blurred(g, k, blur, color, w + 4 * m, () => { g.beginPath(); box(g, m - spread, m - spread, w + 2 * spread, h + 2 * spread, r + spread); g.fill(); });
  g.globalCompositeOperation = 'destination-out';
  g.beginPath(); box(g, m, m, w, h, r); g.fill();
  return c;
}

/** The rays turning behind a Legendary, fading toward their ends. */
export function raysArt(color, rnd, n = 400) {
  const { c, g } = sheet(n, n, 1), f = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.fillStyle = color;
  for (let i = 0; i < 14; i++) {
    const a = (i + rnd(-.25, .25)) / 14 * Math.PI * 2, half = rnd(.05, .13);
    g.globalAlpha = rnd(.45, 1);
    g.beginPath(); g.moveTo(n / 2, n / 2); g.arc(n / 2, n / 2, n / 2, a - half, a + half); g.fill();
  }
  f.addColorStop(0, '#000'); f.addColorStop(.35, 'rgba(0,0,0,.75)'); f.addColorStop(1, 'transparent');
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = f;
  g.fillRect(0, 0, n, n);
  return c;
}

/** A spark: the 4-point star of .fx in its halo (card.css), `size` px across the star. */
export function sparkArt(color, size, pale) {
  const all = size * 1.6, { c, g } = sheet(all, all), f = g.createRadialGradient(all / 2, all / 2, 0, all / 2, all / 2, all / 2);
  f.addColorStop(0, tint(color, 1, .6)); f.addColorStop(1, tint(color, 1, 0));
  g.fillStyle = f; g.fillRect(0, 0, all, all);
  const at = v => all / 2 + (v - 50) / 100 * size;
  g.beginPath();
  [[50, 0], [62, 38], [100, 50], [62, 62], [50, 100], [38, 62], [0, 50], [38, 38]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](at(x), at(y)));
  g.fillStyle = tint(color, pale ? .45 : 1); g.fill();
  return c;
}

/* ---- ahead ---- */

const idle = f => typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 40);
/**
 * Something made in steps (`make`: a generator that returns it), one in each idle moment from `wait` ms from now, so
 * that nothing moving on the screen is held up. get() returns it, doing at once whatever is left to do.
 */
export function ahead(make, wait = 0) {
  const steps = make();
  let out = null, done = false;
  const step = () => { if (!done) { const r = steps.next(); if (r.done) { done = true; out = r.value; } } };
  const go = () => { if (!done) idle(() => { step(); go(); }); };
  setTimeout(go, wait);
  return { get() { while (!done) step(); return out; } };
}
