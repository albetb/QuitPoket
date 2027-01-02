// Something held under the finger (the pack to open; later the card in the collection): it follows the finger a
// little behind, turns as if pulled from where it was taken, leans in 3D toward that point, rises off its shadow; let
// go, it springs back home with a small bounce. A tap (no movement) is left to the element's own click.
//
// The motion: the card closes on the finger by a share of the way each
// frame; the LEVER is how far from the centre it was taken (-1..1 on each axis, nothing under LEVER0); the turn is a
// torque, movement × lever, up to MAX_TILT degrees, growing with the speed from MIN_SPEED. Here the shares are worked
// out from the frame's length (1 - e^(-k·dt)), so a slow phone moves the same way. The pure part is tested in Node
// (tests/drag.test.js); grab() runs it on an element, on its own translate, rotate and scale (they add to the
// element's transform, so a CSS animation on transform keeps running).

import { ray, screen } from './sun.js';
import { lean } from './card.js';

export const TUNE = {
  follow: 26,       // how fast it closes on the finger (per second; at 18 it fell too far behind)
  turn: 10,         // how fast the turn and the 3D lean reach their aim (per second)
  maxTilt: 12,      // the most it turns (degrees)
  minSpeed: 120,    // px/s below which it does not turn
  lever0: .15,      // taken this close to the centre, it does not turn
  lean: 10,         // the most it leans in 3D toward where it is pressed (degrees)
  swing: 8,         // the most it leans in 3D with the speed (degrees)
  lift: .05,        // how much bigger it gets while held
  spring: 190,      // the spring that brings it home
  damping: .5,      // under 1: it goes a little past home and back
};

// Shared by everything moved by hand (hand.js, pile.js, rail.js) and by the flights (flight.js, reveal.js).
/** The share of the way closed in a frame of dt seconds, at k per second: the same motion on a slow phone. */
export const share = (k, dt) => 1 - Math.exp(-k * dt);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The phone asks for less motion. */
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const MOVE = 8; // px the finger moves before it is a drag and not a tap

/** Where it was taken, from its centre, as a share of its half size (-1..1). */
export const leverOf = (off, w, h) => ({ x: clamp(off.x / (w / 2), -1, 1), y: clamp(off.y / (h / 2), -1, 1) });

/** The turn it aims at (degrees, clockwise), moving at `vel` (px/s), taken at `lever`. */
export function tiltFor(vel, lever, t = TUNE) {
  const speed = Math.hypot(vel.x, vel.y), strength = Math.max(Math.abs(lever.x), Math.abs(lever.y));
  if (speed < t.minSpeed || strength < t.lever0) return 0;
  const mx = vel.x / speed, my = vel.y / speed;
  const torque = my * lever.x - mx * lever.y;
  const fast = clamp((speed - t.minSpeed) / t.minSpeed, 0, 1);
  return clamp(torque * t.maxTilt * strength * fast, -t.maxTilt, t.maxTilt);
}

/** At rest, at home. */
export const rest = () => ({ x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0, r: 0, rx: 0, ry: 0, s: 1, lift: 0 });

/**
 * One frame held: `aim` is where it should be (from home: the finger, less where it was taken), `lever` where it was
 * taken, `dt` seconds. fx, fy: the finger's speed, smoothed (pointer events do not come every frame).
 */
export function held(st, aim, lever, dt, t = TUNE) {
  const a = share(t.follow, dt), b = share(t.turn, dt);
  const x = st.x + (aim.x - st.x) * a, y = st.y + (aim.y - st.y) * a;
  const vx = (x - st.x) / dt, vy = (y - st.y) / dt;
  const fx = st.fx + (vx - st.fx) * share(20, dt), fy = st.fy + (vy - st.fy) * share(20, dt);
  const r = st.r + (tiltFor({ x: fx, y: fy }, lever, t) - st.r) * b;
  // In 3D: lifted where the finger holds it (that side comes toward you), the leading edge lifting with the speed.
  const sw = v => clamp(v / 1500, -1, 1) * t.swing;
  const rx = st.rx + ((lever.y * t.lean + sw(fy)) - st.rx) * b;
  const ry = st.ry + ((-lever.x * t.lean - sw(fx)) - st.ry) * b;
  const s = st.s + (1 + t.lift - st.s) * b, lift = st.lift + (1 - st.lift) * b;
  return { x, y, vx, vy, fx, fy, r, rx, ry, s, lift };
}

/** One frame let go: a spring home for the position (it keeps the speed it had), the rest eases back. */
export function back(st, dt, t = TUNE) {
  const k = t.spring, c = 2 * Math.sqrt(k) * t.damping, b = share(t.turn, dt);
  // Small steps, so the spring stays steady on a long frame.
  let { x, y, vx, vy } = st;
  for (let n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n; n > 0; n--) {
    vx += (-k * x - c * vx) * h; vy += (-k * y - c * vy) * h;
    x += vx * h; y += vy * h;
  }
  return { x, y, vx, vy, fx: 0, fy: 0, r: st.r * (1 - b), rx: st.rx * (1 - b), ry: st.ry * (1 - b), s: 1 + (st.s - 1) * (1 - b), lift: st.lift * (1 - b) };
}

/** Home and still, to the eye. */
export const settled = st => Math.hypot(st.x, st.y) < .3 && Math.hypot(st.vx, st.vy) < 5 && Math.abs(st.r) < .05 && Math.abs(st.rx) + Math.abs(st.ry) < .1 && st.lift < .01;

/* ---- in the page ---- */

// The cards moved in a battle (hand.js, pile.js): c = { el, sh: its shadow, art: a Legendary's panel, x, y, r, s, lift… }.
/** Write a style only when it changes: most cards of a hand stand still while one is dragged, and a style written, even
 *  the same, is parsed again. What was written is kept on the card (c.css). */
export function write(c, name, el, prop, v) {
  c.css ??= {};
  if (c.css[name] === v) return;
  c.css[name] = v;
  el.style[prop] = v;
}
// The Legendary molecule's light changes by these steps while its card moves: each change paints the card again (its
// shadow is a filter). A step is under 1 px of shadow on a card of the hand, 2 on one of the pile. Once the card is
// still it has the exact light again.
const MOL_STEP = .03;
/** The shadow of a moving card, `z` px high, in the light `l` (sun.js ray()): away from the sun, turned back into the
 *  card's own axes and size (the shadow is inside the turned, grown card). The Legendary molecule's by the same light.
 *  `drop`: px further down (a card drawn a little up from where it lies, its shadow staying on the ground). */
export function castShade(c, l, z, drop = 0) {
  const a = -c.r * Math.PI / 180, ox = l.x * z / c.s, oy = (l.y * z + drop) / c.s;
  write(c, 'shade', c.sh, 'translate', `${(ox * Math.cos(a) - oy * Math.sin(a)).toFixed(2)}px ${(ox * Math.sin(a) + oy * Math.cos(a)).toFixed(2)}px`);
  write(c, 'fade', c.sh, 'opacity', (1 - .45 * c.lift).toFixed(3));
  if (c.art) { const q = v => Math.round(v / MOL_STEP) * MOL_STEP; lean(c.art, 0, 0, { x: q(l.x), y: q(l.y) }); }
}

/** How much higher than at rest a thing is at the top of its lift, for its shadow (sun.js): 1 + RISE times its height. */
export const RISE = 1.8;

/**
 * Make `el` something to hold. `tilt`: the element inside it that leans in 3D (its own transform); `shade`: its
 * shadow (translate and opacity: away from the sun where the thing is, sun.js, from its height at rest, the shade's
 * --z, it falls further and fades as it rises; `sun`: the sun's y, as for ray(); `rise`: as RISE; `raise`: for a shadow the CSS
 * already puts in its place, the px the thing goes up, and only that moves it); `art`: the panel of an Epic or a Legendary, whose molecule leans
 * with it (card.js lean()). onSettle: when it is back home after a drag. While it is held or going
 * home, el has the class "held". Returns { active() }: true while held or going home (a redraw must not replace it then).
 */
export function grab(el, { tilt = null, shade = null, art = null, sun, rise = RISE, raise = 0, onSettle } = {}) {
  let st = rest(), down = null, holding = false, raf = 0, last = 0, home = null, lever = { x: 0, y: 0 }, off = null, finger = null;
  let z = 0, S = null; // the shade's height at rest and the screen, read when it is taken
  const t = still() ? { ...TUNE, maxTilt: 0, lean: 0, swing: 0, lift: 0, damping: 1 } : TUNE;
  el.style.touchAction = 'none';

  const draw = () => {
    el.style.translate = `${st.x.toFixed(2)}px ${st.y.toFixed(2)}px`;
    el.style.rotate = `${st.r.toFixed(3)}deg`;
    el.style.scale = st.s.toFixed(4);
    if (tilt) tilt.style.transform = `perspective(700px) rotateX(${st.rx.toFixed(3)}deg) rotateY(${st.ry.toFixed(3)}deg)`;
    if (shade) {
      const h = raise ? raise * st.lift : z * (1 + rise * st.lift), r = ray({ x: home.x + st.x, y: home.y + st.y }, S.w, S.h, sun);
      shade.style.translate = `${(r.x * h).toFixed(2)}px ${(r.y * h).toFixed(2)}px`;
      shade.style.opacity = (1 - .45 * st.lift).toFixed(3);
      if (art) lean(art, st.rx, st.ry, r);
    }
  };
  const clear = () => {
    for (const p of ['translate', 'rotate', 'scale']) el.style[p] = '';
    if (tilt) tilt.style.transform = '';
    if (shade) { shade.style.translate = ''; shade.style.opacity = ''; }
    if (art) lean(art, 0, 0);
    el.classList.remove('held');
  };
  const frame = now => {
    const dt = clamp((now - last) / 1000, 1 / 240, 1 / 20);
    last = now;
    if (holding) st = held(st, { x: finger.x - home.x - off.x, y: finger.y - home.y - off.y }, lever, dt, t);
    else st = back(st, dt, t);
    if (!holding && settled(st)) { raf = 0; st = rest(); clear(); onSettle?.(); return; }
    draw();
    raf = requestAnimationFrame(frame);
  };

  const move = e => {
    if (e.pointerId !== down?.id) return;
    finger = { x: e.clientX, y: e.clientY };
    if (holding || Math.hypot(finger.x - down.x, finger.y - down.y) < MOVE) return;
    // It becomes a drag: from where it stands now (maybe still on its way home), the point under the finger.
    holding = true;
    const r = el.getBoundingClientRect();
    home = { x: r.left + r.width / 2 - st.x, y: r.top + r.height / 2 - st.y };
    if (shade) { z = parseFloat(getComputedStyle(shade).getPropertyValue('--z')) || 0; S = screen(); }
    off = { x: down.x - (home.x + st.x), y: down.y - (home.y + st.y) };
    lever = leverOf(off, el.offsetWidth, el.offsetHeight);
    el.classList.add('held');
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  const up = e => {
    if (e.pointerId !== down?.id) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    down = null;
    if (!holding) return;
    holding = false;
    // The click that follows a drag is not a tap: on the thing, nor on the button it is in (the finger went faster than it).
    const eat = ev => { if (el.contains(ev.target) || ev.target.contains?.(el)) { ev.stopPropagation(); ev.preventDefault(); } };
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, { capture: true }), 400);
  };
  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button > 0 || down) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY };
    finger = { x: e.clientX, y: e.clientY };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  return { active: () => holding || !!raf };
}

/** The packs to win in `root` (card.js heldPackHTML) can be taken and carried, as the one to open in Pacchetti. Call it each time they are
 *  drawn. A tap is still of what they are in (a battle's button). */
export function holdPacks(root) {
  for (const el of root.querySelectorAll('.pk-hold')) grab(el, { tilt: el.querySelector('.pk-lean'), shade: el.querySelector('.pk-under'), raise: 150 });
}
