// The cards of a battle in motion (fight.js): thrown onto the field; flown into a deck;
// the deck's box pulsing as each one lands. The geometry is pure (tests/flight.test.js); the functions at the bottom
// run it with the Web Animations API, on transform and opacity only (filter only on the box that pulses and the Legendary molecule's shadow).
//
// The flight is a cubic Bézier whose two ends say which way the
// card leaves and which way it arrives. Its head (the top edge) points along the curve all the way, so a curve that
// turns smoothly turns the card smoothly; the more it has to turn, the longer the handles, so the arc widens to give
// it room. It shrinks early (an ease out): a whole card sailing over the screen would hide it.
import { leanStyle } from './card.js';
import { aim, ray, grow, screen, restRect, FIELD_Z, LANDED } from './sun.js';
import { still, clamp } from './drag.js';

/** How long a card takes to fly into a deck, and a small one from the pot (ms). */
export const FLY_MS = 640, MINI_MS = 480;
// A card leaving the field starts from its height there (sun.js); in the air it rises to 3.5 times that.
const FL_Z = FIELD_Z;
// Perspective of the 3D tilts, in the card's own pixels.
const PERSP = 700;

const norm = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
const turnOf = (a, b) => Math.acos(clamp(a.x * b.x + a.y * b.y, -1, 1));
const rot = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });

/** The four points of a flight from `from` leaving along `out`, to `to` arriving along `into`, the handles `reach` (the second `last`) long. */
export const path = (from, out, to, into, reach, last = reach) => {
  const o = norm(out), i = norm(into);
  return [from, { x: from.x + o.x * reach, y: from.y + o.y * reach }, { x: to.x - i.x * last, y: to.y - i.y * last }, to];
};

/** The point at `s` (0..1) of `p`. */
export function point(p, s) {
  const u = 1 - s, a = u * u * u, b = 3 * u * u * s, c = 3 * u * s * s, d = s * s * s;
  return { x: a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x, y: a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y };
}

/** The way `p` goes at `s` (not normalised; zero where the curve stands still). */
export function tangent(p, s) {
  const u = 1 - s, a = 3 * u * u, b = 6 * u * s, c = 3 * s * s;
  return {
    x: a * (p[1].x - p[0].x) + b * (p[2].x - p[1].x) + c * (p[3].x - p[2].x),
    y: a * (p[1].y - p[0].y) + b * (p[2].y - p[1].y) + c * (p[3].y - p[2].y),
  };
}

/**
 * From the field into a deck's box (above the cards): the card leaves upward, the way its head points (so it does not
 * snap round on the first frame), and arrives moving sideways into the box, leaning `slant` upward. A card under its
 * own box rises, swings out and hooks back in; one across the screen sweeps over in a long arc. near, far: how wide it is
 * as it leaves and as it arrives (times the usual).
 */
export function intoDeck(from, to, { pull = .3, perTurn = .35, slant = .4, near = 1, far = 1 } = {}) {
  const side = Math.sign(to.x - from.x) || -1;
  const out = { x: 0, y: -1 }, into = norm({ x: side, y: -slant });
  const reach = Math.hypot(to.x - from.x, to.y - from.y) * (pull + perTurn * turnOf(out, into) / Math.PI);
  return path(from, out, to, into, reach * near, reach * far);
}

/** A plain lob (the pot to a deck): it sets off `deg` above the straight line and comes down at the same angle. */
export function lob(from, to, { deg = 40 } = {}) {
  const line = { x: to.x - from.x, y: to.y - from.y }, len = Math.hypot(line.x, line.y);
  if (len < .01) return path(from, { x: 0, y: -1 }, to, { x: 0, y: 1 }, 0);
  const a = deg * Math.PI / 180, dir = norm(line);
  // Of the two ways to turn the line by the angle, the one that rises (screen y grows downward).
  const turn = rot(dir, a).y < rot(dir, -a).y ? a : -a;
  return path(from, rot(dir, turn), to, rot(dir, -turn), len / (3 * Math.cos(a)));
}

/** A sine in and out, at the share `u` of the time (kept between 0 and 1). */
export const sine = u => (1 - Math.cos(Math.PI * clamp(u, 0, 1))) / 2;

/**
 * The flight sampled in time: n + 1 steps of { u (time, 0..1), x, y (from the start), r (degrees, the head along the
 * curve, without jumps), s (scale), lift (0 on the ground, 1 at the top of the flight) }. The way along the curve is
 * a sine in and out; the scale goes from 1 to `small`, early, after a small `pop` as the card is picked up.
 */
export function samples(p, { n = 36, small = .25, pop = .08 } = {}) {
  const out = [];
  let r = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, s = sine(u), at = point(p, s), tg = tangent(p, s);
    if (Math.hypot(tg.x, tg.y) > 1e-6) {
      let a = Math.atan2(tg.y, tg.x) * 180 / Math.PI + 90;
      if (i) { while (a - r > 180) a -= 360; while (a - r < -180) a += 360; }
      r = a;
    }
    const scale = (1 + (small - 1) * (1 - (1 - s) ** 2.2)) * (1 + pop * Math.sin(Math.PI * Math.min(u / .4, 1)));
    out.push({ u, x: at.x - p[0].x, y: at.y - p[0].y, r, s: scale, lift: Math.sin(Math.PI * s) });
  }
  return out;
}

/**
 * How far past the box's centre a card, `w` x `h` as it lands, has to go for its back corners too to be behind the
 * round middle (radius `r`) of the box (0 when they are already).
 */
export const beyond = (w, h, r) => Math.max(0, h / 2 - Math.sqrt(Math.max(0, r * r - w * w / 4)));

// The mask is put on this many steps before it is needed: the card moves on the compositor and the mask may come a
// frame or two late.
const EARLY = 3;
/**
 * When (u) to cut away what is past the centre `to` of a box (its round middle: radius `r`) from a card, `w` x `h` at
 * full size, flying along `p` (its steps: `ks`): a little before its corners come out on the far side, while all of its
 * front is behind the box, so the cut is never seen. 1 when they never come out.
 */
export function hiddenAt(p, ks, w, h, r, to = p[3]) {
  const dir = norm({ x: p[3].x - p[2].x, y: p[3].y - p[2].y });
  const inside = k => {
    // The card's corners from the box's centre: how far past it (f), and to the side (g).
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      const q = rot({ x: i * w * k.s / 2, y: j * h * k.s / 2 }, k.r * Math.PI / 180);
      const x = p[0].x + k.x + q.x - to.x, y = p[0].y + k.y + q.y - to.y;
      return { f: x * dir.x + y * dir.y, g: y * dir.x - x * dir.y };
    });
    // The part past the centre: its corners there, and where its sides cross the centre's line.
    return c.every((a, i) => {
      const b = c[(i + 1) % 4];
      if (a.f > 0 && Math.hypot(a.f, a.g) > r) return false;
      return a.f * b.f >= 0 || Math.abs(a.g + (b.g - a.g) * a.f / (a.f - b.f)) <= r;
    });
  };
  if (inside(ks.at(-1))) return 1;
  const last = ks.findLastIndex(inside);
  if (last < 0) return 1;
  let i = last;
  while (i > 0 && last - i < EARLY && inside(ks[i - 1])) i--;
  return ks[i].u;
}

/* ---- a card played: struck down onto the table ---- */
// In attack from the pile (fight.js pickPile), in defence from the hand (hand.js flight()): the same throw, intoSlot(). Up, down, the
// hit and the bounce are one animation of the card already drawn, all given to the browser at the tap: nothing is left to do at the hit, the
// moment where a wait is seen most. The slot's own card takes its place once it lies still; impact() is what the hit sets off around it.

/** A little chance in every motion, so that no two are the same: each from -1 to 1, but `tilt` (degrees: how crooked the
 *  card hits the table) and `tempo` (its time, in times the usual one). EVEN: none of it. r() -> 0..1. */
export const EVEN = { bow: 0, tilt: 0, lean: 0, tempo: 1 };
const swing = r => r() * 2 - 1;
export const vary = (r = Math.random) => ({ bow: swing(r), tilt: (r() < .5 ? -1 : 1) * (1.6 + 2 * r()), lean: swing(r), tempo: 1 + .07 * swing(r) });
/** The same for a flight into a deck (or, `small`, of the pot's cards): what intoDeck() (lob()) takes. */
export const swerve = (small, r = Math.random) => small ? { deg: 40 + 9 * swing(r) } : { near: 1 + .45 * swing(r), far: 1 + .4 * swing(r), slant: .4 + .25 * swing(r) };

/** As it hits the table a card is lower than it then floats: its size, and its shadow's height, as shares of the field's. */
export const DOWN = .95, FLAT = .35;
// The throw: at this share of its time it is at its highest, this far along its way.
const TOP = .56, HANG = .6, pick = bezier(.3, .3, .3, 1);
/** The throw at `u` (0..1): picked up toward you, slower and slower, then struck down, faster and faster until it hits. e: how far along
 *  its way; h: how high (0..1); top: how far its top edge is up, toward you (0..1), as a card held by its bottom: it comes
 *  down last, and slaps the table; end: how far down (0 until its highest point, then to 1). */
export function throwAt(u) {
  if (u < TOP) { const o = pick(u / TOP); return { e: HANG * o, h: o, top: o, end: 0 }; }
  const x = Math.min(1, (u - TOP) / (1 - TOP)), end = x ** 2.1;
  return { e: HANG + (1 - HANG) * end, h: 1 - x ** 2.5, top: 1 - x ** 4.5, end };
}
/** Its way from `from` to `to` (centres): bent to one side by chance (`v`, vary()), and onto the slot from a little above it. side: how much of
 *  its way sideways it goes at first (little out of the pile: it comes up from behind the other cards). push: where it was
 *  going already (px: thrown by the finger). */
export function throwWay(from, to, v, { side = .25, push = { x: 0, y: 0 } } = {}) {
  const dx = to.x - from.x, dy = to.y - from.y, b = .1 * v.bow;
  return [from, { x: from.x + dx * side - dy * b + push.x, y: from.y + dy * (.62 - side) + dx * b + push.y },
    { x: to.x - dx * (.66 - 2 * side) - dy * b, y: to.y - dy * .06 - 26 - 8 * v.lean }, to];
}

/** How hard a card hits the table: by its rarity (0 Common … 4 Legendary), 10% more in its alternative version, 15% the secret one. How
 *  long it then bounces (ms). */
export const FORCE = [.75, .85, 1, 1.2, 1.5];
const VERSION_FORCE = [1, 1.1, 1.15]; // by `ver` (cards.js VERSIONS)
export const forceOf = c => FORCE[c.rarity] * VERSION_FORCE[c.ver || 0];
/** How much the card `on` the field jumps when `c` hits the table beside it: the blow over its own weight, which goes by rarity (and version) as well. Two alike: always 1. */
export const shock = (c, on) => forceOf(c) / forceOf(on);
/** How wide the wave under it opens (shares of the card's width and height past its edges) and how much dust (pieces) a card raises: by its rarity, and wholly
 *  that much more in its other versions. */
export function spread(c) {
  const f = FORCE[c.rarity], more = VERSION_FORCE[c.ver || 0];
  return { x: (.14 + .1 * f) * more, y: (.1 + .07 * f) * more, dust: Math.round((9 + 5 * f) * more), far: f * more, size: Math.sqrt(f) * more };
}
export const bounceMs = f => 360 + 80 * f;
/** The bounce at `u` (0..1), after a hit of force `f`, `t` degrees crooked: pressed down, up again, straight. As a card in its place:
 *  y (px), r, rx, ry (degrees), s (its size), z (its shadow's height, as a share of the field's). */
export function bounceAt(u, f, t) {
  const keys = [
    [0, 0, t, DOWN, 0, 0, FLAT, bezier(0, 0, .58, 1)],
    [.1, 2 * f, t * .8, DOWN - .03 * f, 2 * f, 0, FLAT * .8, bezier(.2, .7, .4, 1)],
    [.42, -7 * f, -t * .45, 1 + .035 * f, -7 * f, -t * 1.5, 1.7, sine],
    [.74, 1, t * .12, .992, 1.5, t * .4, .9, sine],
    [1, 0, 0, 1, 0, 0, 1],
  ];
  const i = Math.max(0, keys.findLastIndex((k, n) => n < keys.length - 1 && u >= k[0])), a = keys[i], b = keys[i + 1], e = a[7](clamp((u - a[0]) / (b[0] - a[0]), 0, 1));
  const [y, r, s, rx, ry, z] = a.slice(1, 7).map((x, n) => x + (b[n + 1] - x) * e);
  return { y, r, s, rx, ry, z };
}

/**
 * A card thrown into its slot: the frames (Web Animations, with their offsets) of the card and of its shadow, until it lies
 * still there, in the pose the slot's rocking starts from (LANDED, sun.js); `hit`: when it hits the table, `ms`: how long it all takes.
 * from: the card now, { x, y (its centre), r, rx, ry, s (its size), lift (0..1), high (its shadow's height, px) }. to: the
 * slot, { x, y, s }, on the same scale. o: the centre of the card as it is laid out. All in the coordinates of its box, which is at `org` on a
 * screen w x h. ms: until the hit. v: its chance (vary()). f: how hard it hits (forceOf()). peak: how much larger it gets on its way.
 * side, push: as throwWay(). facing: 1, thrown by you; -1, by who sits in front of you (the other edge up).
 * plain: straight there, with less motion.
 */
export function intoSlot(from, to, { o, org = { x: 0, y: 0 }, w, h, ms, v = EVEN, f = 1, peak = .3, side, push, facing = 1, plain = false }) {
  const way = throwWay(from, to, plain ? EVEN : v, { side, push }), dir = Math.sign(to.x - from.x) || 1, small = to.s < from.s;
  const rest = plain ? 0 : bounceMs(f), all = ms + rest, card = [], shade = [];
  const add = (t, c) => {
    const offset = t / all, l = ray({ x: org.x + c.x, y: org.y + c.y }, w, h);
    // The perspective comes after the translate, from the card's own middle: before it, it pulled the card out of shape the
    // further it went.
    card.push({ offset, transform: `translate(${(c.x - o.x).toFixed(2)}px,${(c.y - o.y - c.up).toFixed(2)}px) rotate(${c.r.toFixed(2)}deg) perspective(${PERSP}px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale(${c.s.toFixed(4)})` });
    // Its shadow (sun.js): far under it at its highest, closing in as it hits; turned back into the card's axes and its size (it is
    // inside the card, which turns and changes size). Not up with the card: it stays on the ground.
    const far = c.z * (1 + LANDED.far * c.land), off = rot({ x: l.x * far / c.s, y: (l.y * far + c.up) / c.s }, -c.r * Math.PI / 180);
    shade.push({ offset, translate: `${off.x.toFixed(2)}px ${off.y.toFixed(2)}px`, scale: (grow(c.z) * (1 - LANDED.small * c.land)).toFixed(4), opacity: (1 - .45 * c.lift).toFixed(3) });
  };
  const n = Math.round(ms / 12), m = Math.round(rest / 12);
  for (let i = 0; i <= n; i++) {
    if (plain) {
      const e = sine(i / n), on = (a, b) => a + (b - a) * e;
      add(ms * i / n, { ...point(way, e), up: 0, r: from.r * (1 - e), rx: 0, ry: 0, s: on(from.s, to.s), z: on(from.high, FIELD_Z), land: 0, lift: 0 });
      continue;
    }
    // `was`: how much is left of the pose it started from, none at its highest point. One that gets smaller does it all along its way, one
    // that grows as it is picked up.
    const { e, h: up, top, end } = throwAt(i / n), was = end ? 0 : 1 - up, size = small ? e ** 1.15 : 1 - was;
    add(ms * i / n, { ...point(way, e), up: LANDED.up * e, r: from.r * was + (5.5 * dir + 4 * v.lean) * up + v.tilt * end, rx: from.rx * was - 25 * top * facing, ry: from.ry * was + (-10 * dir + 5 * v.bow) * up,
      s: (from.s + (to.s * DOWN - from.s) * size) * (1 + peak * up), z: from.high + (FIELD_Z * FLAT - from.high) * e + FIELD_Z * 1.9 * up, land: e, lift: Math.max(up, from.lift * was) });
  }
  for (let i = 1; i <= m; i++) {
    const b = bounceAt(i / m, f, v.tilt);
    add(ms + rest * i / m, { x: to.x, y: to.y, up: LANDED.up - b.y, r: b.r, rx: b.rx * facing, ry: b.ry, s: to.s * b.s, z: FIELD_Z * b.z, land: 1, lift: 0 });
  }
  return { card, shade, hit: ms, ms: all };
}

/* ---- in the page ---- */

export const center = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
export const tf = (x, y, r, s, rx = 0, ry = 0) =>
  `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)}) perspective(${PERSP}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

/**
 * Fly `node` (a card's copy, or a small back) from the rectangle `from` into the box `to` (both from
 * getBoundingClientRect), in `layer`: it is placed where it stands, flies, and is removed as it lands, calling
 * `onLand`. kind 'deck' (from the field) or 'lob' (from the pot). `alpha`: its opacity at the start (a losing card is
 * faded), back to full on the way. `cls`: classes of the flying card. `L`: the layer's rect, when already measured
 * (several flights at once: read after the first was put in the layer, it laid the page out again). Returns the time
 * it lands, from now (ms). `hides`: the box covers what goes into it (a deck's; the pot is only a number).
 */
export function fly(layer, node, from, to, { kind = 'deck', delay = 0, cls = '', alpha = 1, hides = true, L = layer.getBoundingClientRect(), onStart, onLand } = {}) {
  const a = center(from), b = center(to);
  const el = document.createElement('div');
  el.className = 'fl ' + cls;
  Object.assign(el.style, { left: from.left - L.left + 'px', top: from.top - L.top + 'px', width: from.width + 'px', height: from.height + 'px' });
  const shade = document.createElement('span');
  shade.className = 'fl-shade';
  el.append(shade, node);
  // A still box around the flight, for the mask at its end.
  const mask = document.createElement('div');
  mask.className = 'fl-mask';
  mask.append(el);
  layer.append(mask);
  const ms = (kind === 'lob' ? MINI_MS : FLY_MS) * (1 + .05 * swing(Math.random));
  // It ends about as tall as the box it goes into, so it disappears behind it (the layer is under the scoreboard).
  const small = Math.min(1, to.height * 1.05 / from.height);
  // It goes on past the box's centre until its back is behind the box too (its front is masked, below).
  const curve = kind === 'lob' ? lob : intoDeck, r = to.height * .48;
  // Never the same way twice: the curve, how much it leans, and its time (above) change a little.
  const chance = swerve(kind === 'lob'), tip = 1 + .35 * swing(Math.random);
  let p = curve(a, b, chance);
  const d = norm({ x: p[3].x - p[2].x, y: p[3].y - p[2].y });
  const more = hides ? beyond(from.width * small, from.height * small, r) : 0;
  if (more) p = curve(a, { x: b.x + d.x * more, y: b.y + d.y * more }, chance);
  const side = Math.sign(b.x - a.x) || -1;
  const steps = samples(p, kind === 'lob' ? { n: 24, small, pop: .25 } : { small });
  const card = [], sh = [], lean = [], legend = !!node.matches?.('.r-4, .r-4 *') || !!node.querySelector?.('.r-4');
  const S = screen(), z = kind === 'lob' ? FL_Z * .5 : FL_Z;
  for (const k of steps) {
    // In the air it leans back (its head into the deck) and rolls toward where it goes.
    const t = tf(k.x, k.y, k.r, k.s, 20 * tip * k.lift, -16 * tip * side * k.lift);
    // The sun's light where it is now (sun.js): its shadow, and the Legendary molecule's on it.
    const light = ray({ x: a.x + k.x, y: a.y + k.y }, S.w, S.h);
    lean.push(leanStyle(legend, 20 * tip * k.lift, -16 * tip * side * k.lift, light));
    const fadeIn = kind === 'lob' ? Math.min(1, k.u / .15) : alpha + (1 - alpha) * Math.min(1, k.u / .35);
    const opacity = Math.min(fadeIn, k.u > .86 ? 1 - (k.u - .86) / .14 : 1);
    card.push({ transform: t, opacity });
    // The shadow falls away from the sun, further the higher the card (sun.js): turned back into the card's own axes
    // (it is inside the turned card), and in its own size, so a small card has a near shadow.
    const h = z * (1 + 2.5 * k.lift), off = rot({ x: light.x * h, y: light.y * h }, -k.r * Math.PI / 180);
    sh.push({ transform: `translate(${off.x.toFixed(1)}px,${off.y.toFixed(1)}px)`, opacity: 1 - .6 * k.lift });
  }
  const opts = { duration: ms, delay, easing: 'linear', fill: 'backwards' };
  const anim = el.animate(card, opts);
  shade.animate(sh, opts);
  // It arrives turned: its front corners would show past the box's far side. Once its front is all behind the box, what
  // is past the box's centre is cut away (a fixed mask, only for the last moments; just around the box, to keep it small).
  const cut = hides ? hiddenAt(p, steps, from.width, from.height, r, b) : 1;
  if (cut < 1) {
    const R = to.height * 4, c = { x: b.x - L.left, y: b.y - L.top };
    const at = (f, g) => `${(c.x + d.x * f - d.y * g).toFixed(1)}px ${(c.y + d.y * f + d.x * g).toFixed(1)}px`;
    const clipPath = `polygon(${at(0, -R)},${at(0, R)},${at(-R, R)},${at(-R, -R)})`;
    mask.animate([{ clipPath }, { clipPath }], { duration: ms * (1 - cut) + 300, delay: delay + ms * cut });
  }
  // An Epic or Legendary card's molecule (and the Epic's wall) leans with it (parallax, card.css): animations of
  // their own translate (and the Legendary's shadow), so the card's own stays on the compositor.
  const art = still() ? null : node.querySelector?.(':is(.r-3,.r-4) .c-art');
  if (art) {
    const mol = art.querySelector(':scope>svg'), wall = art.querySelector('.c-wall');
    if (mol) mol.animate(lean.map(L => L.mol), opts);
    if (wall) wall.animate(lean.map(L => L.wall), opts);
  }
  if (onStart) setTimeout(onStart, delay);
  // It lands when the animation ends, or at the latest a moment after its time (an animation that never ends, in a
  // page that stopped drawing, still counts the card).
  let done = false;
  const land = () => { if (done) return; done = true; mask.remove(); onLand?.(side); };
  anim.onfinish = land;
  setTimeout(land, delay + ms + 250);
  return delay + ms;
}

// The card being dealt and its shadow: a battle's slot (.ft-lift, .ft-shade) or the card turned in a pack (.rv-lift,
// .rv-shade, reveal.js), given as the box holding it or as the lift itself. The shadow's place at rest is its own CSS
// translate.
const LIFT = '.ft-lift,.rv-lift';
/**
 * The card taken out of a pack has its shadow out of it (reveal.js liftHTML): in the ground layer of its .rv-spot, in
 * a box of its own (.rv-gm, "the mover") that every motion of the card moves the same way, so that the shadows of two
 * cards crossing are one shadow and not darker (the layer is drawn at once, with one opacity). The mover of a lift: the
 * first in its spot's layer, kept once read (a card leaving takes its mover into the next card's layer).
 */
const movers = new WeakMap();
export function moverOf(lift) {
  if (!lift) return null;
  if (!movers.has(lift)) movers.set(lift, lift.parentElement?.matches('.rv-spot') ? lift.parentElement.querySelector(':scope>.rv-ground>.rv-gm') : null);
  return movers.get(lift);
}
// The shadow's place comes from the sun's light where the card is (sun.js): `aimed` takes it there first, for a card
// just put down and about to come in (read before its animation moves it).
const parts = (box, aimed = false) => {
  const lift = box.matches(LIFT) ? box : box.querySelector(LIFT), mover = moverOf(lift);
  const shade = (mover ?? lift)?.querySelector('.ft-shade,.rv-shade');
  if (lift && aimed) { aim(lift); if (mover) aim(mover); }
  return lift && !still() ? { lift, mover, shade, at: getComputedStyle(shade).translate } : null;
};
/** Move the card (its lift), and its shadow's mover the same way. Returns the card's animation. */
const move = (p, frames, opts) => { p.mover?.animate(frames, opts); return p.lift.animate(frames, opts); };
const along = (at, k) => (at === 'none' ? '0px' : at).split(' ').map(v => `${(parseFloat(v) * k).toFixed(1)}px`).join(' ');

/** How long a card takes to leave the screen, and how long the next one waits to come in after it (ms). */
export const LEAVE_MS = 420, AFTER_LEAVE = 120;

/**
 * A card that was looked at leaves on its side (dir 1 right, -1 left), leaning into its
 * way: it is picked up (toward you, its shadow falling further), then swept off the screen tilted in 3D. It
 * never goes back toward the middle, where the next card comes in under it. It starts
 * from where it is now, so a card still coming in turns round without a jump. Calls `then` once it is off.
 */
export function leave(box, dir = 1, then = () => {}) {
  const p = parts(box);
  if (!p) return then();
  const from = getComputedStyle(p.lift).transform, shFrom = getComputedStyle(p.shade);
  for (const a of [p.lift, p.mover, p.shade].flatMap(e => e?.getAnimations() ?? [])) if (!(a instanceof CSSAnimation)) a.cancel();
  const r = p.lift.getBoundingClientRect(), w = screen().w;
  const off = dir > 0 ? w - r.left + 40 : -(r.right + 40);
  const anim = move(p, [
    { transform: from === 'none' ? tf(0, 0, 0, 1) : from, easing: 'ease-out' },
    { transform: tf(18 * dir, -12, 2.5 * dir, 1.05, 5, -9 * dir), offset: .24, easing: 'cubic-bezier(.4,.15,.85,.55)' },
    { transform: tf(off, -34, 11 * dir, 1.07, 8, -34 * dir) },
  ], { duration: LEAVE_MS, fill: 'forwards' });
  p.shade.animate([
    { translate: shFrom.translate, opacity: shFrom.opacity },
    { translate: along(p.at, 2.2), opacity: .7, offset: .24, easing: 'cubic-bezier(.4,.15,.85,.55)' },
    { translate: along(p.at, 4.5), opacity: .2 },
  ], { duration: LEAVE_MS, fill: 'forwards' });
  // Gone when it ends, or a moment after its time (a page that stopped drawing does not end animations).
  let done = false;
  const end = () => { if (!done) { done = true; then(); } };
  anim.onfinish = end;
  setTimeout(end, LEAVE_MS + 250);
}

/**
 * The card taken out of a pack: it comes up from below, lying back (its top far away, as if pulled out of the pack)
 * and a little turned, rises past its place toward you and settles, the shadow coming in under it. Its pile, if it has one
 * (the next of many packs), comes up with it.
 */
export function rise(box, delay = 0) {
  const p = parts(box, true);
  if (!p) return;
  const k = (y, rr, s, rx, ry, offset, easing) => ({ transform: tf(0, y, rr, s, rx, ry), opacity: offset ? 1 : 0, offset, easing });
  move(p, [
    k(150, -7, .78, 58, -10, 0, 'cubic-bezier(.2,.75,.3,1)'),
    k(-10, 1.6, 1.035, -6, 3, .55, 'ease-in-out'),
    k(2, -.5, .995, 2, -1, .8, 'ease-in-out'),
    k(0, 0, 1, 0, 0, 1),
  ], { duration: 620, delay, fill: 'backwards' });
  p.shade.animate([
    { translate: along(p.at, 3.5), opacity: 0, offset: 0, easing: 'cubic-bezier(.2,.75,.3,1)' },
    { translate: along(p.at, 1.8), opacity: .7, offset: .55 },
    { translate: p.at, opacity: 1, offset: 1 },
  ], { duration: 620, delay, fill: 'backwards' });
  pileOf(box)?.animate([{ transform: 'translateY(150px) scale(.78)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay, easing: 'cubic-bezier(.2,.75,.3,1)', fill: 'backwards' });
}

/* ---- the pile of a pack's cards (reveal.js) ---- */

/** The cards still to turn lie in a pile under the one looked at, at levels 1 (its top), 2…: each `step` px lower than the
 *  one over it at its bottom edge, and smaller by `shrink`, being further away. The same in packs.css (.rv-pile);
 *  tests/flight.test.js checks them. */
export const PILE = { step: 4, shrink: .01 };
/** The pose of the card at `level` of the pile, `h` px high, from the place of the card looked at: { y, s }, about its centre. */
export const pileAt = (level, h) => ({ y: level * PILE.step + h / 2 * level * PILE.shrink, s: 1 - level * PILE.shrink });
/** How long the pile takes to move up (ms). */
const PILE_MS = 340;
/** How long after the blow the pile comes out (ms). */
const PILE_OUT = 210;
/** The cards of a `pile` (.rv-pile) go to their levels, each from the level `from(its own)`. */
function pileFrom(pile, from, delay = 0) {
  for (const c of pile?.children ?? []) {
    const l = Number(c.style.getPropertyValue('--l')), at = n => ({ transform: `translateY(${n * PILE.step}px) scale(${1 - n * PILE.shrink})` });
    c.animate([at(from(l)), at(l)], { duration: PILE_MS, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
  }
}
const pileOf = box => box.querySelector(':scope>.rv-pile');

/**
 * The next card, taken from the top of the pile it lies on (level 1): it rises off it toward you, past its place, and
 * settles, its shadow, none while it lay there, coming out from under it; the pile under it moves up by one.
 */
export function draw(box, delay = 0) {
  const p = parts(box, true);
  if (!p) return;
  const { y, s } = pileAt(1, p.lift.offsetHeight), opts = { duration: 520, delay, fill: 'backwards' };
  const k = (y, rr, s, rx, ry, offset, easing) => ({ transform: tf(0, y, rr, s, rx, ry), offset, easing });
  move(p, [
    k(y, 0, s, 0, 0, 0, 'cubic-bezier(.3,.6,.3,1)'),
    k(-12, -1.2, 1.045, 7, -4, .5, 'ease-in-out'),
    k(1.5, .3, .997, -1, 1, .82, 'ease-in-out'),
    k(0, 0, 1, 0, 0, 1),
  ], opts);
  p.shade.animate([
    { translate: '0px 0px', opacity: 0, offset: 0, easing: 'cubic-bezier(.3,.6,.3,1)' },
    { translate: along(p.at, 1.8), opacity: .8, offset: .5, easing: 'ease-in-out' },
    { translate: along(p.at, .95), opacity: 1, offset: .82 },
    { translate: p.at, opacity: 1, offset: 1 },
  ], opts);
  pileFrom(pileOf(box), l => l + 1, delay);
}

/**
 * The cards of a pack, there where the pack has just flown to pieces (burst.js explode), as large as it was (`from`: its
 * rect, or null): the first swells toward you with the blow and settles in its place, and the pile comes out from under
 * it. The pile is not seen at first, wholly under the first card: drawn with it, it held up the frames of the blow.
 */
export function unveil(box, from) {
  const p = parts(box, true);
  if (!p) return;
  const r = restRect(box), a = from ? { x: from.x - (r.left + r.width / 2), y: from.y - (r.top + r.height / 2), s: Math.min(1, from.width * .96 / r.width) } : { x: 0, y: 0, s: .9 };
  const k = (x, y, rr, s, rx, ry, offset, easing) => ({ transform: tf(x, y, rr, s, rx, ry), offset, easing }), opts = { duration: 640 };
  move(p, [
    k(a.x, a.y, 0, a.s, 0, 0, 0, 'cubic-bezier(.15,.7,.3,1)'),
    k(0, -12, -1.6, 1.09, 7, -5, .42, 'ease-in-out'),
    k(0, 3, .5, .99, -1.5, 2, .74, 'ease-in-out'),
    k(0, 0, 0, 1, 0, 0, 1),
  ], opts);
  p.shade.animate([
    { translate: '0px 0px', opacity: 0, offset: 0, easing: 'cubic-bezier(.15,.7,.3,1)' },
    { translate: along(p.at, 2.4), opacity: .6, offset: .42, easing: 'ease-in-out' },
    { translate: along(p.at, .9), opacity: 1, offset: .74 },
    { translate: p.at, opacity: 1, offset: 1 },
  ], opts);
  const pile = pileOf(box);
  if (!pile) return;
  pile.style.visibility = 'hidden';
  setTimeout(() => { pile.style.visibility = ''; pileFrom(pile, () => 0); }, PILE_OUT);
}

/* ---- to the places of a summary ---- */

/** How long a card takes to go home() (ms). */
export const HOME_MS = 560;
/**
 * The card that was looked at (`spot`, its .rv-spot, pinned out of the layout) goes to its place in a summary, `el` (a
 * .tile), and `then()` is called once it has landed there. It is that very card that goes, already drawn: el's own, as
 * large, would have to be drawn at the moment of the tap. El's waits in its place unseen (.homing, packs.css; drawn, still
 * unseen, on the way: .drawn), and takes over when the other has landed on it, as large, its corners as round. Its shadow
 * is its own from the start (.hm-sh): it comes down with the card, closing in.
 * `was` (reveal.js poseOf): where the card is, its centre x, y, its width w, and `m`, how its floating turned it; `to`:
 * el's rect; both measured before anything moves.
 */
export function home(spot, el, was, to, then) {
  const c = center(to), dx = c.x - was.x, dy = c.y - was.y, small = to.width / was.w, side = Math.sign(dx) || 1, ease = bezier(.45, .05, .2, 1), n = 22;
  const lift = spot.querySelector(':scope>.rv-lift'), float = lift.querySelector('.rv-float'), sh = document.createElement('span');
  sh.className = 'hm-sh';
  sh.style.boxShadow = getComputedStyle(el.querySelector('.front')).boxShadow;
  el.classList.add('homing');
  el.prepend(sh);
  // The same way for both, each from its own place and size: at `u`, `x`, `y`, `s` from where and as large as it is laid out.
  const steps = (at, size) => Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, e = ease(u), up = Math.sin(Math.PI * u), land = u > .7 ? Math.sin(Math.PI * (u - .7) / .3) : 0;
    return { transform: tf(dx * (e - at), dy * (e - at) - 26 * up, 4 * side * up, size * small ** e * (1 - .035 * land), 10 * up, 14 * side * up) };
  });
  const opts = { duration: HOME_MS, fill: 'both' };
  const anim = lift.animate(steps(0, 1), opts), under = sh.animate(steps(1, 1 / small), opts);
  float.animate([{ transform: was.m.toString() }, { transform: 'none' }], { duration: HOME_MS * .6, easing: 'ease-out', fill: 'both' });
  let done = false;
  setTimeout(() => { if (!done) el.classList.add('drawn'); }, HOME_MS * .45);
  const land = () => {
    if (done) return;
    done = true;
    under.cancel();
    el.classList.remove('homing', 'drawn');
    sh.remove();
    then?.();
  };
  anim.onfinish = land;
  setTimeout(land, HOME_MS + 250); // a page that stopped drawing does not end animations
}

/** A card of a summary comes in from off the screen on the left to its place (`to`: its rect there), tilted as the ones dealt in a battle. */
export function slideIn(el, to, delay = 0) {
  const k = (x, y, rr, s, rx, ry, offset, easing) => ({ transform: tf(x, y, rr, s, rx, ry), offset, easing });
  return el.animate([
    k(-(to.right + 40), -18, -10, 1.12, 8, -30, 0, 'cubic-bezier(.16,.72,.32,1)'),
    k(6, 1, 1.6, 1.01, -2, 5, .68, 'ease-in-out'),
    k(0, 0, 0, 1, 0, 0, 1),
  ], { duration: 520, delay, fill: 'backwards' });
}

/** How long slam() takes (ms), and the share of it at which the card hits the table. */
export const SLAM_MS = 860, SLAM_AT = .46;
/**
 * A Legendary out of its broken back (reveal.js chargeUp): it hangs close to you, leaning, then drops onto the table,
 * bounces once and settles; its shadow, far below, closes in as it drops.
 */
export function slam(box) {
  const p = parts(box);
  if (!p) return;
  const k = (y, rr, s, rx, ry, offset, easing) => ({ transform: tf(0, y, rr, s, rx, ry), offset, easing });
  move(p, [
    k(-14, 0, 1.08, 0, 0, 0, 'cubic-bezier(.1,.8,.3,1)'),
    k(-30, -5, 1.36, 12, -20, .27, 'cubic-bezier(.6,0,.9,.5)'),
    k(4, 1.2, .955, -3, 3, SLAM_AT, 'ease-out'),
    k(-9, -.8, 1.03, 3, -3, .66, 'ease-in-out'),
    k(1, .2, .996, 0, .5, .86, 'ease-in-out'),
    k(0, 0, 1, 0, 0, 1),
  ], { duration: SLAM_MS });
  p.shade.animate([
    { translate: along(p.at, 1.5), opacity: .7, offset: 0, easing: 'cubic-bezier(.1,.8,.3,1)' },
    { translate: along(p.at, 4.2), opacity: .3, offset: .27, easing: 'cubic-bezier(.6,0,.9,.5)' },
    { translate: along(p.at, .7), opacity: 1, offset: SLAM_AT, easing: 'ease-out' },
    { translate: along(p.at, 1.4), opacity: .85, offset: .66, easing: 'ease-in-out' },
    { translate: p.at, opacity: 1, offset: 1 },
  ], { duration: SLAM_MS });
}

/**
 * A card that stays on the stage but whose place moved by `dy` px (what is around it changed): it goes there from
 * where it was with a little jump, its shadow falling further at the top. Nothing when it hardly moved.
 */
export function settle(box, dy) {
  const p = parts(box, true);
  if (!p || Math.abs(dy) < 1) return;
  move(p, [
    { transform: tf(0, dy, 0, 1) },
    { transform: tf(0, dy * .45 - 14, -1.2, 1.04, -6, 0), offset: .45, easing: 'ease-in-out' },
    { transform: tf(0, 0, 0, 1) },
  ], { duration: 560, easing: 'ease-out' });
  p.shade.animate([{ translate: p.at }, { translate: along(p.at, 2.2), opacity: .6, offset: .45 }, { translate: p.at }], { duration: 560, easing: 'ease-out' });
}

/**
 * The card turned face up jumps a little toward you while it turns, its shadow falling further away. The jump is
 * added to the card's motion (composite 'add'): a card turned while still coming in (holding down deals the cards by
 * itself) jumps on its way instead of snapping to its place. At rest there is nothing under it to add to.
 */
export function hop(box) {
  const p = parts(box);
  if (!p) return;
  move(p, [
    { transform: tf(0, 0, 0, 1) },
    { transform: tf(0, -16, 0, 1.07, -7, 0), offset: .4, easing: 'ease-in' },
    { transform: tf(0, 0, 0, 1) },
  ], { duration: 460, easing: 'ease-out', composite: 'add' });
  p.shade.animate([{ translate: p.at }, { translate: along(p.at, 2.5), opacity: .55, offset: .4 }, { translate: p.at }], { duration: 460, easing: 'ease-out' });
}

/** The CSS cubic-bezier(x1, y1, x2, y2) timing function, as a function of the time's share u (0..1). */
export function bezier(x1, y1, x2, y2) {
  const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return u => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let t = u;
    for (let i = 0; i < 8; i++) { // the curve's t where its x is u (Newton, then halving if it strays)
      const x = at(x1, x2, t) - u, d = 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
      if (Math.abs(x) < 1e-5) break;
      t = Math.abs(d) > 1e-6 ? t - x / d : t;
      if (t < 0 || t > 1) { t = u; break; }
    }
    return at(y1, y2, t);
  };
}
/** The turn of a card (.tcard .in in card.css: transform .55s cubic-bezier(.3,.7,.3,1.2)). */
const TURN_MS = 550, turnEase = bezier(.3, .7, .3, 1.2);

/**
 * While a card turns over (its .in, in the CSS transition of .flipped), its shadow turns with it: as wide as the card
 * is seen from the front (|cos| of the angle, overshoot included) and lighter when thin. The angle is worked out from
 * the transition's own duration and curve (from where it was, if it turns back halfway): read from the card's
 * computed style at each frame, it restyled the page in the middle of every frame of the turn. On the shadow's own
 * `scale` and `opacity`: its CSS animations move `transform`, hop() moves `translate` (and `opacity`, which wins while
 * it runs, dimming it about when the card is edge-on anyway). The shadow's own opacity transition is off meanwhile, or
 * it would trail behind each frame.
 */
const turning = new WeakMap(); // shade -> { raf, deg (where the card is now) }
export function turnShade(card, shade) {
  const turn = card?.querySelector('.in');
  if (!turn || !shade || still()) return;
  const was = turning.get(shade), to = card.classList.contains('flipped') ? 180 : 0, from = was ? was.deg : 180 - to;
  if (was) cancelAnimationFrame(was.raf);
  const s = shade.style;
  const clear = () => { s.scale = s.opacity = s.transitionProperty = ''; turning.delete(shade); };
  if (!was) clear();
  const cs = was ? was.base : getComputedStyle(shade).scale;
  const [bx, by = bx] = (cs === 'none' ? '1' : cs).split(' ').map(Number);
  s.transitionProperty = 'translate';
  // Turned back halfway, the CSS transition takes as much shorter as it has less way to go.
  const ms = TURN_MS * Math.min(1, Math.abs(to - from) / 180), t0 = performance.now(), st = { raf: 0, deg: from, base: cs };
  const frame = now => {
    const u = ms ? (now - t0) / ms : 1;
    if (!shade.isConnected || u >= 1.15) return clear();
    st.deg = from + (to - from) * turnEase(Math.min(1, u));
    const c = Math.abs(Math.cos(st.deg * Math.PI / 180));
    s.scale = `${(bx * Math.max(.12, c)).toFixed(3)} ${by}`;
    s.opacity = (.45 + .55 * c).toFixed(3);
    st.raf = requestAnimationFrame(frame);
  };
  st.raf = requestAnimationFrame(frame);
  turning.set(shade, st);
}

/** A box takes a card: a quick pulse, leaning away from where the card came (`side`: the way it was going). Each
 *  landing starts it again, so cards landing one after another make it beat fast. */
const pulses = new WeakMap();
export function pulse(el, side = 0) {
  if (still()) return;
  pulses.get(el)?.cancel();
  pulses.set(el, el.animate([
    { scale: 1, rotate: '0deg', filter: 'brightness(1)' },
    { scale: 1.24, rotate: `${side * 5}deg`, filter: 'brightness(1.35)', offset: .3 },
    { scale: 1, rotate: '0deg', filter: 'brightness(1)' },
  ], { duration: 280, easing: 'ease-out' }));
}

/** How long the other's card takes to hit the table (ms). */
const THROW_MS = 400;
/**
 * The other's card, just put in its `slot`, is thrown there from over the top of the screen, as by who sits in front of you. f: how hard.
 * Returns what hand.js gives for yours, { anim, hit, ms, v, f }, and then(): to call once it lies still, when its rocking starts (meanwhile the
 * slot has .air: two animations of the same thing would not be the graphics card's). Null with less motion (it is there).
 */
export function throwIn(slot, f) {
  const p = parts(slot);
  if (!p) return null;
  const r = restRect(slot), c = center(r), S = screen(), v = vary(), o = { x: 0, y: 0 };
  // In the slot's own coordinates, from its middle.
  const way = intoSlot({ x: 34 + 22 * v.lean, y: -(c.y + r.height * .9), r: -6, rx: 0, ry: 0, s: 1.3, lift: 1, high: FIELD_Z * 2 }, { x: 0, y: 0, s: 1 },
    { o, org: c, w: S.w, h: S.h, ms: THROW_MS * v.tempo, v, f, facing: -1 });
  const opts = { duration: way.ms, fill: 'both' };
  slot.classList.add('air');
  const shade = p.shade.animate(way.shade, opts), anim = move(p, way.card, opts);
  return { anim, hit: way.hit, ms: way.ms, v, f, then: () => {
    // The result may have moved its shadow meanwhile (fight.css .win, .lose), unseen: it goes there from where it is.
    const { translate, scale, opacity } = getComputedStyle(p.shade), moved = slot.matches('.win,.lose');
    slot.classList.remove('air'); anim.cancel(); shade.cancel();
    if (moved) p.shade.animate([{ translate, scale, opacity }, {}], { duration: 250, easing: 'ease-out' });
  } };
}

/**
 * What a card thrown into `slot` sets off as it hits the table, `f` hard: a wave of its shape opens under it (two for
 * the best cards), dust goes out from its edges, and the other card (`on`; `other`: what of it can move by itself), if it is there, jumps. Called while the card is
 * still up, and played when it hits: `ms` after the start of its animation `anim`. c: the card (its rarity, for the colours too, and its version). v: its chance.
 */
export function impact(slot, { anim, ms, v, f, c, other = null, on = null }) {
  if (still()) return;
  const w = slot.offsetWidth, h = w * 1.4, t = v.tilt, out = 'cubic-bezier(.1,.7,.3,1)';
  const k = other ? other.offsetWidth / w : 1, away = slot.matches('.foe') ? -k : k; // px of the other card, which may be drawn larger than it is seen; the way it jumps
  const begun = anim.startTime ?? document.timeline.currentTime;
  // At the hit on the page's own clock: kept by the browser, whatever the page is doing then.
  const play = (el, frames, duration, more = {}) => { const a = el.animate(frames, { duration, easing: out, fill: 'forwards', ...more }); a.startTime = begun + ms + (more.wait ?? 0); return a; };
  const box = document.createElement('div'), waves = c.rarity > 2 ? 2 : 1, wide = spread(c);
  box.className = `ft-hit r${c.rarity} v${c.ver || 0}`;
  box.innerHTML = '<i class="hw"></i>'.repeat(waves) + '<i class="hp"></i>'.repeat(wide.dust);
  slot.prepend(box);
  const all = [...box.children];
  // Every piece starts unseen, this one too (for 2% of its time): made ahead, it would light the slot up under the card still in the air, were its first frame drawn early.
  play(all[0], [{ transform: `rotate(${t}deg) scale(.96)`, opacity: 0 }, { opacity: .95, offset: .02 }, { transform: `rotate(${t}deg) scale(${1 + wide.x},${1 + wide.y})`, opacity: 0 }], 300 + 90 * f);
  if (waves > 1) play(all[1], [{ transform: 'scale(.96)', opacity: 0 }, { opacity: .8, offset: .15 }, { transform: `scale(${1 + wide.x * 1.45},${1 + wide.y * 1.48})`, opacity: 0 }], 520, { wait: 50 });
  all.slice(waves).forEach((d, i, { length }) => {
    // From a point of the card's edge, outward.
    const a = (i + Math.random() * .9) / length * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a), edge = .47 / Math.max(Math.abs(dx), Math.abs(dy));
    const x = dx * edge * w, y = dy * edge * h, far = (16 + 22 * Math.random()) * wide.far, z = (.7 + .7 * Math.random()) * wide.size;
    play(d, [{ transform: `translate(${x}px,${y}px) scale(${z * .5})`, opacity: 0 }, { opacity: .75, offset: .08 }, { transform: `translate(${x + dx * far}px,${y + dy * far}px) scale(${z})`, opacity: 0 }], 340 + 200 * Math.random());
  });
  // The table shakes.
  const j = other ? shock(c, on) : 0;
  if (other) play(other, [
    { transform: tf(0, 0, 0, 1) },
    { transform: tf(4 * j * away, -5 * j * k, 1.3 * j * Math.sign(away), 1 + .012 * j), offset: .3, easing: 'ease-in-out' },
    { transform: tf(-j * away, k, -.4 * j * Math.sign(away), 1), offset: .7, easing: 'ease-in-out' },
    { transform: tf(0, 0, 0, 1) },
  ], 380, { easing: 'ease-out', fill: 'none' });
  setTimeout(() => box.remove(), ms + 800);
}
