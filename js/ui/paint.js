// The pictures of what blows up (burst.js, reveal.js), painted ahead on small canvases while nothing moves: the pack and
// the card's back, cut into splinters, the light in the gaps, rings, halos, sparks. During the animation the browser
// then only moves ready pictures. Made of page elements (copies of the pack cut by clip-path, blurs, gradients) all of
// them were drawn by the graphics chip in the middle of the animation: on a phone the first time was hardly seen.
//
// The canvases are kept out of the graphics chip (willReadFrequently): painted by the processor, ahead, they only have
// to be handed over. Colours come from the page's (base.css); the pack and the back look as .pack and .cover (card.css).
import { ICONS, packText } from './card.js';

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
function hexagon(g, x, y, size, color = '#fff') {
  g.save();
  g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  g.strokeStyle = color; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
  for (const [, d] of ICONS.hex.matchAll(/ d="([^"]+)"/g)) g.stroke(new Path2D(d));
  g.beginPath(); g.arc(12, 12, 2.6, 0, Math.PI * 2); g.stroke();
  g.restore();
}

const packFill = (g, w, h) => linear(g, w, h, 160, [[0, colorOf('--pack-a')], [.4, colorOf('--pack-b')], [1, colorOf('--pack-c')]]);

/** The corners of the two objects, as shares of their width and height. */
export const PACK_R = [.12, .09], CARD_R = [.055, .0393];

/** The symbol carved in the pack, as card.css .pack.named>svg: its dark colour over a light edge, the two together see-through. */
function carved(g, w, h) {
  const { c, g: s } = sheet(w, h), n = parseInt(colorOf('--pack-c').slice(1), 16), mix = (sh, to) => Math.round((n >> sh & 255) * .78 + to * .22);
  hexagon(s, w / 2, h / 2 + w * .0075, w * .92, 'rgba(255,255,255,.55)');
  s.globalCompositeOperation = 'destination-out'; hexagon(s, w / 2, h / 2, w * .92, '#000');
  s.globalCompositeOperation = 'source-over'; hexagon(s, w / 2, h / 2, w * .92, `rgb(${mix(16, 5)},${mix(8, 63)},${mix(0, 74)})`);
  g.globalAlpha = .34; g.drawImage(c, 0, 0, w, h); g.globalAlpha = 1;
}
/** White text with the shadows of the CSS, each [x, y, blur, colour] (px); `k`: pixels of the canvas for each. */
function lit(g, k, shadows, draw) {
  g.fillStyle = '#fff';
  for (const [x, y, blur, color] of shadows) { g.shadowColor = color; g.shadowOffsetX = x * k; g.shadowOffsetY = y * k; g.shadowBlur = blur * k; draw(); }
  g.shadowColor = 'transparent';
}
const LOGO = { x: .05, top: .135, w: .92 }; // where the logo begins and its width, in shares of the pack (card.css .pk-lg)
const BASE = .329; // em from the middle of a line of Nunito down to its baseline

/** The logos already asked for (by file), to be drawn as soon as they have come: the same the page shows. */
const logos = new Map();
export function logoImage(src) {
  if (!logos.has(src)) { const i = new Image(); i.src = src; logos.set(src, i); }
  const i = logos.get(src);
  return i.complete && i.naturalWidth ? i : null;
}
/** Whether the logo of `label` still has to come: then `then()` once it has (or has failed: the words are drawn). */
export function logoDue(label, then) {
  const { logo } = packText(label);
  if (!logo || logoImage(logo) || logos.get(logo).complete) return false;
  logos.get(logo).decode().then(then, then);
  return true;
}
/** The large pack (.pack.named) with its `label` (card.js packText). Its name is the logo, or the words when it has none (or it has not come). */
export function packArt(w, h, label) {
  const { c, g } = sheet(w, h), [rx, ry] = [w * PACK_R[0], h * PACK_R[1]];
  g.beginPath(); box(g, 0, 0, w, h, rx, ry); g.clip();
  g.fillStyle = packFill(g, w, h); g.fillRect(0, 0, w, h);
  for (const [dy, col] of [[2, 'rgba(255,255,255,.5)'], [-4, 'rgba(0,0,0,.08)']]) { // the light and dark filets
    g.beginPath(); g.rect(-1, -9, w + 2, h + 18); box(g, 0, dy, w, h, rx, ry); g.fillStyle = col; g.fill('evenodd');
  }
  for (const y of [0, h]) { // its two ends, the lower one upside down: the drawing of card.css (.pack::before)
    g.save();
    g.translate(0, y); g.scale(w / 90, (y ? -w : w) / 90);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.stroke(new Path2D('M3 0V9.4M9 0V9.4M15 0V9.4M21 0V9.4M27 0V9.4M33 0V9.4M39 0V9.4M45 0V9.4M51 0V9.4M57 0V9.4M63 0V9.4M69 0V9.4M75 0V9.4M81 0V9.4M87 0V9.4'));
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 9.4, 90, 1.2);
    g.restore();
  }
  carved(g, w, h);
  const { band, lines, size: big, logo } = packText(label), art = logo && logoImage(logo), k = c.width / w, size = w * .11, bh = size * 1.6, y = h * .82 - bh;
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, w, bh);
  const font = px => { g.font = `900 ${px}px Nunito, sans-serif`; };
  font(size); g.textAlign = 'center';
  if ('letterSpacing' in g) g.letterSpacing = '.5px';
  lit(g, k, [[0, 0, 2, 'rgba(0,50,60,.25)'], [0, 1, 2, 'rgba(0,45,55,.45)']], () => g.fillText(band, w / 2, y + bh / 2 + size * BASE));
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  if (art) { // as .pk-lg
    const lw = w * LOGO.w, lh = lw * art.naturalHeight / art.naturalWidth;
    g.save();
    g.translate(w * LOGO.x + lw / 2, h * LOGO.top + lh / 2); g.rotate(-6 * Math.PI / 180); g.drawImage(art, -lw / 2, -lh / 2, lw, lh);
    g.restore();
    return c;
  }
  // the name: around the middle of its box, as the CSS turns it
  const em = w * big / 100, row = em * .98;
  g.save();
  g.translate(w / 2, h * .24 + row * lines.length / 2); g.rotate(-6 * Math.PI / 180);
  g.textAlign = 'left';
  lines.forEach((l, i) => {
    font(em * .6); const s = l.small ? g.measureText(l.small).width : 0;
    font(em); const text = (l.small ? ' ' : '') + l.big, x = -(s + g.measureText(text).width) / 2, base = (i - (lines.length - 1) / 2) * row + em * BASE;
    lit(g, k, [[0, 0, 3, 'rgba(0,50,60,.35)'], [0, 1.5, 3, 'rgba(0,45,55,.6)']], () => {
      if (s) { font(em * .6); g.fillText(l.small, x, base); }
      font(em); g.fillText(text, x + s, base);
    });
  });
  g.restore();
  return c;
}

/** The back of a card (.cover). */
export function coverArt(w, h) {
  const { c, g } = sheet(w, h), r = w * CARD_R[0], P = d => new Path2D(d);
  g.beginPath(); box(g, 0, 0, w, h, r); g.clip();
  g.fillStyle = packFill(g, w, h); g.fillRect(0, 0, w, h);
  g.save(); g.scale(w / 100, h / 140); // from here on, the drawing of card.css
  const dark = g.createRadialGradient(50, 70, 0, 50, 70, 80);
  for (const [at, col] of [[0, 'rgba(0,80,95,0)'], [0.4, 'rgba(0,80,95,.08)'], [1, 'rgba(0,70,95,.42)']]) dark.addColorStop(at, col);
  const light = g.createRadialGradient(50, 70, 0, 50, 70, 80);
  for (const [at, col] of [[0, 'rgba(255,255,255,0)'], [0.38, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,.5)']]) light.addColorStop(at, col);
  g.fillStyle = dark; g.fillRect(0, 0, 100, 140);
  g.strokeStyle = light; g.lineWidth = .9; g.stroke(P('M-19.28 -10v-8l6.93 -4l6.93 4M-5.43 -10v-8l6.93 -4l6.93 4M8.43 -10v-8l6.93 -4l6.93 4M22.29 -10v-8l6.93 -4l6.93 4M36.14 -10v-8l6.93 -4l6.93 4M50 -10v-8l6.93 -4l6.93 4M63.86 -10v-8l6.93 -4l6.93 4M77.71 -10v-8l6.93 -4l6.93 4M91.57 -10v-8l6.93 -4l6.93 4M105.43 -10v-8l6.93 -4l6.93 4M-12.35 2v-8l6.93 -4l6.93 4M1.5 2v-8l6.93 -4l6.93 4M15.36 2v-8l6.93 -4l6.93 4M29.22 2v-8l6.93 -4l6.93 4M43.07 2v-8l6.93 -4l6.93 4M56.93 2v-8l6.93 -4l6.93 4M70.78 2v-8l6.93 -4l6.93 4M84.64 2v-8l6.93 -4l6.93 4M98.5 2v-8l6.93 -4l6.93 4M-19.28 14v-8l6.93 -4l6.93 4M-5.43 14v-8l6.93 -4l6.93 4M8.43 14v-8l6.93 -4l6.93 4M22.29 14v-8l6.93 -4l6.93 4M36.14 14v-8l6.93 -4l6.93 4M50 14v-8l6.93 -4l6.93 4M63.86 14v-8l6.93 -4l6.93 4M77.71 14v-8l6.93 -4l6.93 4M91.57 14v-8l6.93 -4l6.93 4M105.43 14v-8l6.93 -4l6.93 4M-12.35 26v-8l6.93 -4l6.93 4M1.5 26v-8l6.93 -4l6.93 4M15.36 26v-8l6.93 -4l6.93 4M29.22 26v-8l6.93 -4l6.93 4M43.07 26v-8l6.93 -4l6.93 4M56.93 26v-8l6.93 -4l6.93 4M70.78 26v-8l6.93 -4l6.93 4M84.64 26v-8l6.93 -4l6.93 4M98.5 26v-8l6.93 -4l6.93 4M-19.28 38v-8l6.93 -4l6.93 4M-5.43 38v-8l6.93 -4l6.93 4M8.43 38v-8l6.93 -4l6.93 4M22.29 38v-8l6.93 -4l6.93 4M36.14 38v-8l6.93 -4l6.93 4M50 38v-8l6.93 -4l6.93 4M63.86 38v-8l6.93 -4l6.93 4M77.71 38v-8l6.93 -4l6.93 4M91.57 38v-8l6.93 -4l6.93 4M105.43 38v-8l6.93 -4l6.93 4M-12.35 50v-8l6.93 -4l6.93 4M1.5 50v-8l6.93 -4l6.93 4M15.36 50v-8l6.93 -4l6.93 4M29.22 50v-8l6.93 -4l6.93 4M43.07 50v-8l6.93 -4l6.93 4M56.93 50v-8l6.93 -4l6.93 4M70.78 50v-8l6.93 -4l6.93 4M84.64 50v-8l6.93 -4l6.93 4M98.5 50v-8l6.93 -4l6.93 4M-19.28 62v-8l6.93 -4l6.93 4M-5.43 62v-8l6.93 -4l6.93 4M8.43 62v-8l6.93 -4l6.93 4M22.29 62v-8l6.93 -4l6.93 4M36.14 62v-8l6.93 -4l6.93 4M50 62v-8l6.93 -4l6.93 4M63.86 62v-8l6.93 -4l6.93 4M77.71 62v-8l6.93 -4l6.93 4M91.57 62v-8l6.93 -4l6.93 4M105.43 62v-8l6.93 -4l6.93 4M-12.35 74v-8l6.93 -4l6.93 4M1.5 74v-8l6.93 -4l6.93 4M15.36 74v-8l6.93 -4l6.93 4M29.22 74v-8l6.93 -4l6.93 4M43.07 74v-8l6.93 -4l6.93 4M56.93 74v-8l6.93 -4l6.93 4M70.78 74v-8l6.93 -4l6.93 4M84.64 74v-8l6.93 -4l6.93 4M98.5 74v-8l6.93 -4l6.93 4M-19.28 86v-8l6.93 -4l6.93 4M-5.43 86v-8l6.93 -4l6.93 4M8.43 86v-8l6.93 -4l6.93 4M22.29 86v-8l6.93 -4l6.93 4M36.14 86v-8l6.93 -4l6.93 4M50 86v-8l6.93 -4l6.93 4M63.86 86v-8l6.93 -4l6.93 4M77.71 86v-8l6.93 -4l6.93 4M91.57 86v-8l6.93 -4l6.93 4M105.43 86v-8l6.93 -4l6.93 4M-12.35 98v-8l6.93 -4l6.93 4M1.5 98v-8l6.93 -4l6.93 4M15.36 98v-8l6.93 -4l6.93 4M29.22 98v-8l6.93 -4l6.93 4M43.07 98v-8l6.93 -4l6.93 4M56.93 98v-8l6.93 -4l6.93 4M70.78 98v-8l6.93 -4l6.93 4M84.64 98v-8l6.93 -4l6.93 4M98.5 98v-8l6.93 -4l6.93 4M-19.28 110v-8l6.93 -4l6.93 4M-5.43 110v-8l6.93 -4l6.93 4M8.43 110v-8l6.93 -4l6.93 4M22.29 110v-8l6.93 -4l6.93 4M36.14 110v-8l6.93 -4l6.93 4M50 110v-8l6.93 -4l6.93 4M63.86 110v-8l6.93 -4l6.93 4M77.71 110v-8l6.93 -4l6.93 4M91.57 110v-8l6.93 -4l6.93 4M105.43 110v-8l6.93 -4l6.93 4M-12.35 122v-8l6.93 -4l6.93 4M1.5 122v-8l6.93 -4l6.93 4M15.36 122v-8l6.93 -4l6.93 4M29.22 122v-8l6.93 -4l6.93 4M43.07 122v-8l6.93 -4l6.93 4M56.93 122v-8l6.93 -4l6.93 4M70.78 122v-8l6.93 -4l6.93 4M84.64 122v-8l6.93 -4l6.93 4M98.5 122v-8l6.93 -4l6.93 4M-19.28 134v-8l6.93 -4l6.93 4M-5.43 134v-8l6.93 -4l6.93 4M8.43 134v-8l6.93 -4l6.93 4M22.29 134v-8l6.93 -4l6.93 4M36.14 134v-8l6.93 -4l6.93 4M50 134v-8l6.93 -4l6.93 4M63.86 134v-8l6.93 -4l6.93 4M77.71 134v-8l6.93 -4l6.93 4M91.57 134v-8l6.93 -4l6.93 4M105.43 134v-8l6.93 -4l6.93 4M-12.35 146v-8l6.93 -4l6.93 4M1.5 146v-8l6.93 -4l6.93 4M15.36 146v-8l6.93 -4l6.93 4M29.22 146v-8l6.93 -4l6.93 4M43.07 146v-8l6.93 -4l6.93 4M56.93 146v-8l6.93 -4l6.93 4M70.78 146v-8l6.93 -4l6.93 4M84.64 146v-8l6.93 -4l6.93 4M98.5 146v-8l6.93 -4l6.93 4M-19.28 158v-8l6.93 -4l6.93 4M-5.43 158v-8l6.93 -4l6.93 4M8.43 158v-8l6.93 -4l6.93 4M22.29 158v-8l6.93 -4l6.93 4M36.14 158v-8l6.93 -4l6.93 4M50 158v-8l6.93 -4l6.93 4M63.86 158v-8l6.93 -4l6.93 4M77.71 158v-8l6.93 -4l6.93 4M91.57 158v-8l6.93 -4l6.93 4M105.43 158v-8l6.93 -4l6.93 4'));
  g.fillStyle = '#f3fbf8'; g.fill(P('M0 0H100V140H0zM8.7 3.2A5.5 5.5 0 0 0 3.2 8.7V131.3A5.5 5.5 0 0 0 8.7 136.8H91.3A5.5 5.5 0 0 0 96.8 131.3V8.7A5.5 5.5 0 0 0 91.3 3.2z'), 'evenodd');
  g.restore();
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
  // Each stretch of its broken edge by the way it faces (the piece is on one side of it): clear up and to the left, dark
  // down and to the right, hardly anything in between.
  const m = pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p.x * q.y - q.x * p.y; }, 0) > 0 ? 1 : -1;
  g.lineWidth = 2.2; g.lineCap = 'round';
  for (const l of inner) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i], f = m * ((b.x - a.x) * .86 - (b.y - a.y) * .5) / (Math.hypot(b.x - a.x, b.y - a.y) || 1);
    g.strokeStyle = f > 0 ? `rgba(255,255,255,${(.12 + .6 * f).toFixed(2)})` : `rgba(0,40,50,${(.08 - .4 * f).toFixed(2)})`;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  return c;
}

/** The light inside the object `art`, seen where `pieces` have come off: white near the blow `o` (as far as `white`, a share of the way), then `color`. */
export function hollow(pieces, o, w, h, art, color, white = .45) {
  const { c, g } = sheet(w, h, 1), f = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, h * .7);
  f.addColorStop(white, '#fff'); f.addColorStop(Math.min(1, white + .55), color);
  g.fillStyle = g.strokeStyle = f; g.lineWidth = .7;
  g.beginPath(); for (const p of pieces) { trace(g, p.pts); g.closePath(); }
  g.fill(); g.stroke();
  g.globalCompositeOperation = 'destination-in'; g.drawImage(art, 0, 0, w, h); // no light past the object's own edge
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

/** The rays turning behind a Legendary, fading toward their ends. `color`: one, or several taken in turn. */
export function raysArt(color, rnd, n = 400) {
  const { c, g } = sheet(n, n, 1), f = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  const colors = [].concat(color), N = colors.length > 1 ? 15 : 14; // several: a number they divide
  for (let i = 0; i < N; i++) {
    g.fillStyle = colors[i % colors.length];
    const a = (i + rnd(-.25, .25)) / N * Math.PI * 2, half = rnd(.05, .13);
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

const SLICE = 6; // ms
/**
 * Something made in steps (as for ahead()), but now: a few ms of steps at a time, so that the page can draw in between,
 * then `then(it)`. get() does at once whatever is left to do (`then` is called before it returns).
 */
export function soon(make, then) {
  const steps = make();
  let out = null, done = false;
  const step = () => { const r = steps.next(); if (r.done) { done = true; out = r.value; then(out); } };
  const go = () => { for (const t0 = performance.now(); !done && performance.now() - t0 < SLICE;) step(); if (!done) setTimeout(go); };
  go();
  return { get() { while (!done) step(); return out; } };
}

const idle = f => typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 40);
/**
 * Something made in steps (`make`: a generator that returns it), one in each idle moment from `wait` ms from now, so
 * that nothing moving on the screen is held up. get() returns it, doing at once whatever is left to do; rest() is a
 * generator doing the same in steps, for soon().
 */
export function ahead(make, wait = 0) {
  const steps = make();
  let out = null, done = false;
  const step = () => { if (!done) { const r = steps.next(); if (r.done) { done = true; out = r.value; } } };
  const go = () => { if (!done) idle(() => { step(); go(); }); };
  setTimeout(go, wait);
  return { get() { while (!done) step(); return out; }, *rest() { while (!done) { step(); yield; } return out; } };
}
