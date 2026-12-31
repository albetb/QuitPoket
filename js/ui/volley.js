// Many packs opened at once ("Apri 10", ui/packs.js). The pack touched turns out to be all of them: they come out from
// under it into rows, then blow up one after the other, clockwise and faster and faster, the cards of each flying to the
// middle, into a pile; the last ones, in front of the pile, blow up together, and the first card is there.
//
// The formation is pure (tests/volley.test.js). In the page every pack, splinter, light and card is a small picture
// (paint.js), painted ahead while the pack waits (prepareVolley(); what is not ready, a few at a time while the packs come
// out), each given its whole part at once: Web Animations of transform and opacity only, with their delays, that the
// browser plays with no help from the page.
// Never made with "reduce motion" (packs.js checks still()).
import { buzz } from '../util.js';
import { rnd, shatter, massOf, layerOver, pointIn, throwPieces, throwBits, ring, blaze, centred, unseen, kick, uncut, afterBlow, PACK_COLORS } from './burst.js';
import { ahead, soon, sheet, packArt, coverArt, splinter, disc, ringArt, blazeArt, colorOf, tint, PACK_R } from './paint.js';
import { ray, screen, SUN } from './sun.js';

/**
 * Where `n` packs stand: { x, y } in places from the middle, in rows as even as can be, the longest in the middle (10: 3,
 * 4, 3). In the order they blow up: clockwise from the top left, then (`last`) the nearest to the middle, together.
 */
export function formation(n) {
  const rows = Math.max(1, Math.round(Math.sqrt(n * .9))), size = Array(rows).fill(Math.floor(n / rows)), mid = (rows - 1) / 2;
  const inner = [...size.keys()].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  for (let k = 0; k < n % rows; k++) size[inner[k]]++;
  const all = size.flatMap((c, r) => Array.from({ length: c }, (_, i) => ({ x: i - (c - 1) / 2, y: r - mid })));
  const far = p => Math.hypot(p.x, p.y * 1.25), near = Math.min(...all.map(far)) + .01, turn = p => (Math.atan2(p.y, p.x) + Math.PI * 2.8) % (Math.PI * 2);
  return [...all.filter(p => far(p) > near).sort((a, b) => turn(a) - turn(b)), ...all.filter(p => far(p) <= near).map(p => ({ ...p, last: true }))];
}

/** When the packs are all in their places, when the first blows up (ms from the touch), how long from one to the next, from the
 *  first to the last, and how long the last ones wait after them: the cards take FLY to get to the pile. */
const SPREAD = 340, FIRST = 440, GAPS = [72, 38], TAIL = 250, FLY = 260;
/** The moment each of the `spots` (formation) blows up is written in it (`at`); returns the last one. */
export function schedule(spots) {
  const outer = spots.filter(p => !p.last).length;
  let at = FIRST;
  spots.forEach((p, i) => { if (!p.last) { p.at = at; at += GAPS[0] + (GAPS[1] - GAPS[0]) * i / outer; } });
  const end = outer ? spots[outer - 1].at + TAIL : FIRST;
  for (const p of spots) if (p.last) p.at = end;
  return end;
}

/** From the middle of a place to that of the next one, sideways and down, in packs; the cards piling up, as large as this many packs. */
const STEP = [1.17, 1.13], PILE = 1.45;
/** How high over the ground the packs fly, for their shadows (sun.js); the edge around a pack in its picture, for its shadow (px). */
const Z = 70, EDGE = 14;

/**
 * Where everything goes, measured: `n` packs around the middle of the screen, `c` in the stage and `on` on the screen, as large
 * (w × h) as they can be and still be all in the stage. `from`: how far from there the pack in `box` stands (over its hint and
 * button, so higher). `grow`: how much taller the stage is about to be, upward.
 */
function plan(box, n, grow = 0) {
  const pack = box.querySelector('.pack'), stage = box.closest('.stage'), pw = pack.offsetWidth, ph = pack.offsetHeight;
  const S = stage.getBoundingClientRect(), W = stage.clientWidth, H = stage.clientHeight + grow, up = S.top - grow - stage.scrollTop;
  // The middle of the box, not of the pack from the box's edge: the button has a padding of its own.
  // On a very low screen its middle is too near the top of the stage to leave the packs any room: a little lower.
  const c = { x: W / 2, y: Math.max(screen().h / 2 - up, H * .4) }, from = { x: box.offsetLeft + box.offsetWidth / 2 - c.x, y: box.offsetTop + box.offsetHeight / 2 + grow / 2 - c.y };
  const spots = formation(n), end = schedule(spots), most = k => Math.max(...spots.map(p => p[k])) * 2;
  const w = Math.min(pw * .62, (W - 20) / (most('x') * STEP[0] + 1), 2 * Math.min(c.y, H - c.y) / (most('y') * STEP[1] + 1) * pw / ph), h = w * ph / pw, cw = Math.min(w * PILE, pw);
  for (const p of spots) { p.px = p.x * STEP[0] * w; p.py = p.y * STEP[1] * h; p.rot = rnd(-3.5, 3.5); }
  return { spots, end, pw, w, h, cw, ch: cw * 1.4, c, from, on: { x: S.left + c.x, y: up + c.y }, shadow: getComputedStyle(box.querySelector('.pk-shade')).backgroundColor };
}

/** All the pictures of a volley, as planned: { packs, broken: { pieces, light, cards } of each, light, ring, blaze }. A generator (paint.js). */
function* volleyKit({ spots, w, h, cw, ch, on, shadow }, label) {
  const art = packArt(w, h, label), color = colorOf('--pack-a'), scr = screen(), packs = [], broken = [];
  yield;
  for (const p of spots.slice(0, -1)) { // the last one is the pack touched
    // Its shadow is in the picture: as far as it falls at its place. Drawn by a shape out of sight, 999 px to the left.
    const { c, g } = sheet(w + 2 * EDGE, h + 2 * EDGE), k = c.width / (w + 2 * EDGE), r = ray({ x: on.x + p.px, y: on.y + p.py }, scr.w, scr.h, SUN.pack);
    g.save();
    g.shadowColor = shadow; g.shadowBlur = 10 * k; g.shadowOffsetX = 999 * k;
    g.beginPath(); g.roundRect(EDGE + r.x * Z - 999, EDGE + r.y * Z, w, h, w * PACK_R[0]); g.fill();
    g.restore();
    g.drawImage(art, EDGE, EDGE, w, h);
    packs.push(c);
    yield;
  }
  const back = coverArt(cw, ch);
  yield;
  for (const p of spots) {
    const s = shatter(w, h, { n: p.last ? 7 : 5 });
    // Thrown away from where the pack broke, and from the middle, where the cards are going.
    const pieces = s.pieces.map(q => {
      const m = massOf(q.pts), e = splinter(art, q, w, h, rnd(-.14, .2));
      e.className = 'bx-piece';
      e.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
      return { el: e, dx: m.x - s.o.x + p.px * .3, dy: m.y - s.o.y + p.py * .3 };
    });
    yield;
    const cards = p.last ? [] : [0, 1].map(() => { const { c, g } = sheet(cw, ch); g.drawImage(back, 0, 0, cw, ch); return c; });
    broken.push({ pieces, cards, light: p.last ? null : blazeArt(color) });
    yield;
  }
  return { packs, broken, light: disc([[0, tint(color, .85)], [.3, tint(color, .85, .8)], [1, tint(color, .85, 0)]]), ring: ringArt(color), blaze: blazeArt(color) };
}
// The pictures of the next volley, made while the pack waits, used once.
let next = null;
const kitFor = (p, label, wait) => {
  const key = `${p.spots.length} ${p.w.toFixed(1)} ${p.shadow} ${label}`;
  if (next?.key !== key) next = { key, job: ahead(() => volleyKit(p, label), wait) };
  return next.job;
};
/** Make ready the volley of `n` packs from the one waiting in `box`. `grow`: as for plan(), when it is opened. */
export function prepareVolley(box, n, label, grow) { if (box.querySelector('.pack').offsetWidth) kitFor(plan(box, n, grow), label, 600); }

const pose = (x, y, r, s) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${s.toFixed(3)})`;
const point = () => { const e = document.createElement('div'); e.className = 'vl'; return e; };
/** Put `e` (w × h) in `layer`, its middle on the layer's point. */
const put = (layer, e, w, h) => { e.className = 'vl-p'; e.style.left = -w / 2 + 'px'; e.style.top = -h / 2 + 'px'; layer.append(e); return e; };

/**
 * The pack in `box` (it holds a .pack, `label` on its band) opened with others, `n` in all. Then `then(rect)` puts the first
 * card in the place of the pile (`rect`). `dy`: how far from its place the pack is seen at first (as in burst.js explode).
 */
export function volley(box, n, label, then, { dy = 0 } = {}) {
  const t0 = performance.now(), past = () => performance.now() - t0;
  const p0 = plan(box, n), { spots, end, pw, w, h, cw, ch, c, from: b, on } = p0, stage = box.closest('.stage'), job = kitFor(p0, label, 0);
  next = null;
  /** A pack out to its place `p` from that of the one touched (`b`), from `from` times its size there; it trembles, then it is gone.
   *  `k`: how much smaller than laid out it is there; `o`: where it is laid out, from the middle. */
  const send = (e, p, from, k = 1, o = { x: 0, y: 0 }) => {
    const f = (ms, x, y, r, s, easing = 'linear') => ({ offset: ms / p.at, easing, transform: pose(x - o.x, y - o.y, r, s * k) }), q = p.last ? 1.5 : 1;
    e.animate([
      f(0, b.x, b.y + dy, 0, from, 'ease-out'), f(60, b.x, b.y + dy * .6, 0, from * .94, 'cubic-bezier(.2,.75,.3,1)'),
      f(SPREAD * .74, p.px * 1.08, p.py * 1.08, p.rot * 1.6, 1.07, 'ease-in-out'), f(SPREAD, p.px, p.py, p.rot, 1), f(p.at - 90 * q, p.px, p.py, p.rot, 1),
      ...[[66, 5, 1.05], [42, -6, 1.1], [18, 6, 1.16], [0, 0, 1.2]].map(([ms, r, s]) => f(p.at - ms * q, p.px, p.py, p.rot + r, s)),
      { offset: 1, transform: 'scale(0)' }, // not by its opacity, that would have it all drawn apart at every frame
    ], { duration: p.at, delay: -past(), fill: 'both' });
  };
  send(box, spots.at(-1), pw / w, w / pw, b);
  uncut(stage, end + 700);
  const times = [0, ...new Set(spots.map(p => p.at))];
  buzz(times.flatMap((t, i) => i < times.length - 1 ? [16, Math.round(times[i + 1] - t) - 16] : [90]));

  // Under the pack, in the stage: the light growing, the cards, the packs still whole; they go when the stage is filled
  // again. Over everything: what is thrown.
  const under = point(), pile = point(), over = layerOver({ left: on.x, top: on.y, width: 0, height: 0 }, document.body);
  under.style.cssText = `left:${c.x}px;top:${c.y}px`;
  under.ariaHidden = 'true';
  function* play() {
    const kit = yield* job.rest();
    under.append(pile);
    kit.packs.forEach(e => put(under, e, w + 2 * EDGE, h + 2 * EDGE));
    stage.prepend(under);
    kit.packs.forEach((e, i) => send(e, spots[i], pw / w * .8));
    centred(under, kit.light, w * 4.4);
    under.prepend(kit.light);
    kit.light.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: end - FIRST, delay: FIRST - past(), easing: 'ease-in', fill: 'both' });
    yield;
    for (const [i, p] of spots.entries()) {
      const { pieces, light, cards } = kit.broken[i], at = pointIn(over, { x: p.px, y: p.py }), delay = p.at - past();
      throwPieces(at, pieces, { far: w * (p.last ? 2.1 : 1.4), fall: h * .8, ms: p.last ? 900 : 620, delay });
      if (light) blaze(at, light, w * 1.9, 240, delay);
      // Its cards, one after the other, in an arc to the pile.
      cards.forEach((e, j) => {
        const bow = 34 / Math.hypot(p.px, p.py), r = rnd(-28, 28);
        put(pile, e, cw, ch).animate(unseen([
          { transform: pose(p.px, p.py, r, .6), easing: 'cubic-bezier(.3,.2,.6,1)' },
          { transform: pose(p.px * .55 - p.py * bow, p.py * .55 + p.px * bow, r * .4, .95), offset: .5, easing: 'cubic-bezier(.4,0,.6,1)' },
          { transform: pose(0, 0, rnd(-5, 5), 1) },
        ]), { duration: FLY - 40, delay: delay + j * 40, fill: 'both' });
      });
      yield;
    }
    const mid = pointIn(over, { x: 0, y: 0 }), delay = end - past();
    ring(mid, kit.ring, w * 6, { delay });
    throwBits(mid, 12, PACK_COLORS, { far: w * 2.6, fall: h, ms: 1000, delay });
    blaze(mid, kit.blaze, w * 4.6, 420, delay);
  }
  const show = soon(play, () => {});
  setTimeout(() => {
    show.get(); // a very slow phone: whatever is left, now
    if (!box.isConnected) { over.remove(); return then(); }
    kick(stage);
    afterBlow(() => then({ x: on.x, y: on.y, width: cw, height: ch }));
    setTimeout(() => over.remove(), 1050);
  }, end);
}
