// The pile of the "Mano di 3" variant, in attack (fight.js, docs/variante-mano.md): your cards one over the other,
// the first in front and whole, each of the others showing below it its name and its statistics (the buttons, built
// by fight.js). A card can be taken and dragged along the pile to reorder it: the others open a gap where it would go,
// and close up at the bottom when it is taken away from the pile. A finger that moves is a drag, one that does not is
// a tap (on a statistic: fight.js plays it).
//
// As the hand of the defence (hand.js): every card has a place and closes on it by a share of the way each frame (a
// lerp), the dragged card follows the finger with drag.js's physics. The place is the CSS `translate` (the coming up
// and the flights of fight.js use `transform`), the lean of the dragged card is the `transform`. Only these move.
import { held, leverOf, TUNE, still, share, clamp, MOVE } from './drag.js';
import { aim, ray, screen } from './sun.js';
import { lean } from './card.js';

const SPEED = 12;  // the pile closing on its places (per second, as the hand)
const DRAG = 18;   // the dragged card closing on the finger
// How much higher a card of the pile is at the top of its lift, for its shadow: as the hand's (hand.js HAND_RISE).
const PILE_RISE = .8;

/** The place among n a card dragged with its top at `top` would take, in a pile whose first card's top is top0 and
 *  whose cards are `step` apart: the nearest. */
export const slotAt = (n, top0, step, top) => clamp(Math.round((top - top0) / step), 0, n - 1);

/* A card of the pile is as tall as `hk` times its width, and shows under the one in front of it a strip of `sk` times
   its width (its name, its family and its statistics). The card's insides are in cqw, so these are the same at any
   width: measured once, on a card 100 px wide, the first time a pile is made. Measured on every pile (a card at 100
   px, then all of them at their width), the pile was laid out three times over as it came up. */
let RATIO = null;
function ratios(el, html) {
  if (RATIO) return RATIO;
  el.innerHTML = `<div class="pl-c" style="width:100px;visibility:hidden">${html}</div>`;
  const one = el.firstElementChild, cr = one.getBoundingClientRect(), nr = one.querySelector('.c-name').getBoundingClientRect();
  RATIO = { hk: cr.height / 100, sk: (cr.bottom - nr.top) / 100 + .03 };
  el.innerHTML = '';
  return RATIO;
}

/**
 * The pile in `el` (positioned, empty): the cards of `keys` (the first in front), each a .pl-c with data-k whose
 * insides are html(key). They are made here, already at their size and in their place, so the pile is laid out once.
 * onOrder(keys): the order changed by a drag. Returns { stop(), order, top(key) } (top: where a card's top is on the
 * screen, at rest).
 */
export function makePile(el, keys, { html, onOrder }) {
  const reduce = still();
  const tune = reduce ? { ...TUNE, follow: DRAG * 2, maxTilt: 0, lean: 0, swing: 0, lift: 0 } : { ...TUNE, follow: DRAG };
  const cards = new Map();
  let order = [...keys], w = 0, h = 0, top0 = 0, step = 0, raf = 0, last = 0;
  let press = null, drag = null, gone = false, eat = false;

  /* As large as the room allows (the whole first card and a strip of each other), at the bottom. */
  // The pile's box on the screen, read in lay() (empty): where each card stands, for its shadow (sun.js).
  let R = null;
  // The shadows' height at rest (.pl-sh --z) and the screen, read at the first frame that moves a card.
  let Z = null, S = null;
  /** The cards' shadows (their shadow, and the Legendary molecule's) from where they stand: when they stop. The
   *  styles written while they moved are taken away, the CSS (from --sx, --sy) is the same there. */
  const light = () => {
    for (const c of cards.values()) {
      aim(c.el, { x: R.left + R.width / 2 + c.x, y: R.top + c.y + h / 2 });
      if (c.lit) { c.sh.style.translate = c.sh.style.opacity = ''; if (c.art) lean(c.art, 0, 0); c.lit = false; }
    }
  };

  function lay() {
    R = el.getBoundingClientRect();
    const n = keys.length;
    if (!n) return;
    const { hk, sk } = ratios(el, html(keys[0]));
    w = Math.max(90, Math.min(R.width - 36, 330, (R.height - 12) / (hk + (n - 1) * sk)));
    h = w * hk;
    step = w * sk;
    top0 = Math.max(0, R.height - 12 - h - (n - 1) * step);
    // Each card at its width and in its place from the start: one layout, when the page is drawn.
    const at = aims(n);
    el.innerHTML = keys.map(k => { const a = at.get(k); return `<div class="pl-c" data-k="${k}" style="width:${w}px;translate:calc(-50% + 0px) ${a.y.toFixed(2)}px;z-index:${a.z}">${html(k)}</div>`; }).join('');
    for (const e of el.children) { const a = at.get(e.dataset.k); cards.set(e.dataset.k, { el: e, sh: e.querySelector('.pl-sh'), art: e.querySelector('.r-4 .c-art'), lit: false, x: 0, y: a.y, z: a.z, vx: 0, vy: 0, fx: 0, fy: 0, r: 0, rx: 0, ry: 0, s: 1, lift: 0 }); }
  }

  /** Where each card should be (its top) and how high it is drawn: the places of the pile with the dragged card's gap;
   *  without a gap (taken away), the others close up at the bottom. `size`: the cards in the pile. */
  function aims(size = cards.size) {
    const out = new Map(), gap = drag?.gap, n = order.length + (gap != null ? 1 : 0);
    const t0 = top0 + (size - n) * step;
    let k = 0;
    order.forEach((key, i) => {
      if (gap === k) k++;
      out.set(key, { y: t0 + k * step, z: size - i });
      k++;
    });
    return out;
  }

  function draw(c) {
    c.el.style.translate = `calc(-50% + ${c.x.toFixed(2)}px) ${c.y.toFixed(2)}px`;
    c.el.style.transform = c.r || c.rx || c.ry || c.s !== 1
      ? `perspective(700px) rotate(${c.r.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) scale(${c.s.toFixed(4)})` : '';
    // Moving, the shadow falls away from the sun where the card is now, from higher as it is lifted (sun.js), turned
    // back into the card's own axes and size (it is inside the card); the Legendary molecule's by the same light
    // (written only when it changes). Before, both stayed as they were at rest and jumped when the card stopped.
    if (!c.sh) return;
    if (Z == null) { S = screen(); Z = parseFloat(getComputedStyle(c.sh).getPropertyValue('--z')) || 0; }
    const l = ray({ x: R.left + R.width / 2 + c.x, y: R.top + c.y + h / 2 }, S.w, S.h), z = Z * (1 + PILE_RISE * c.lift), a = -c.r * Math.PI / 180;
    const ox = l.x * z / c.s, oy = l.y * z / c.s;
    c.sh.style.translate = `${(ox * Math.cos(a) - oy * Math.sin(a)).toFixed(2)}px ${(ox * Math.sin(a) + oy * Math.cos(a)).toFixed(2)}px`;
    c.sh.style.opacity = (1 - .45 * c.lift).toFixed(3);
    if (c.art) lean(c.art, 0, 0, l);
    c.lit = true;
  }

  function frame(now) {
    const dt = Math.min(1 / 20, Math.max(1 / 240, (now - last) / 1000));
    last = now;
    const a = share(reduce ? SPEED * 2 : SPEED, dt), b = share(TUNE.turn, dt), at = aims();
    let moving = false;
    for (const [key, c] of cards) {
      if (drag?.key === key) {
        Object.assign(c, held(c, { x: drag.f.x - drag.off.x, y: drag.f.y - drag.off.y }, drag.lever, dt, tune));
        moving = true;
      } else {
        const to = at.get(key);
        c.x -= c.x * a; c.y += (to.y - c.y) * a; c.s += (1 - c.s) * a;
        c.r *= 1 - b; c.rx *= 1 - b; c.ry *= 1 - b; c.lift *= 1 - b;
        if (c.z !== to.z) c.el.style.zIndex = c.z = to.z;
        if (Math.abs(c.x) + Math.abs(to.y - c.y) < .4 && Math.abs(1 - c.s) < .002 && Math.abs(c.r) + Math.abs(c.rx) + Math.abs(c.ry) < .05) {
          Object.assign(c, { x: 0, y: to.y, s: 1, r: 0, rx: 0, ry: 0, lift: 0 });
        } else moving = true;
      }
      draw(c);
    }
    raf = moving ? requestAnimationFrame(frame) : 0;
    if (!raf) light();
  }
  const run = () => { if (!raf && !gone) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  /* ---- the finger ---- */
  // The pile's box, measured when the finger goes down (not at each move, after the frame wrote the styles).
  let box = null;
  const fingerAt = e => ({ x: e.clientX - box.left - box.width / 2, y: e.clientY - box.top });
  // Near the pile: the dragged card over it, not lifted above it by more than a share of its height.
  const near = c => c.y > top0 - h * .4 && Math.abs(c.x) < w * .6;
  const listen = () => { addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  const unlisten = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };

  function down(e) {
    const ce = e.target.closest('.pl-c');
    eat = false;
    // Not while the pile is still coming up (its cards are animated).
    if (!ce || gone || !e.isPrimary || e.button > 0 || press || drag || ce.getAnimations().length) return;
    box = el.getBoundingClientRect();
    press = { key: ce.dataset.k, x: e.clientX, y: e.clientY, pid: e.pointerId };
    listen();
  }

  function move(e) {
    if (e.pointerId !== press?.pid && e.pointerId !== drag?.pid) return;
    const f = fingerAt(e);
    if (press) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < MOVE) return;
      // A drag: the tap that would end it (a statistic) does not count.
      const { key, pid } = press, c = cards.get(key), from = order.indexOf(key);
      press = null;
      eat = true;
      order = order.filter(k => k !== key);
      const off = { x: f.x - c.x, y: f.y - c.y };
      drag = { key, pid, from, off, lever: leverOf({ x: off.x, y: off.y - h / 2 }, w, h), f, gap: from };
      c.el.classList.add('held');
      c.el.style.zIndex = c.z = cards.size + 1;
      run();
    }
    if (!drag) return;
    drag.f = f;
    const c = cards.get(drag.key);
    drag.gap = near(c) ? slotAt(cards.size, top0, step, c.y) : null;
  }

  function up(e) {
    if (e.pointerId !== press?.pid && e.pointerId !== drag?.pid) return;
    unlisten();
    press = null;
    if (!drag) return;
    // Into its gap, at once drawn at its height in the pile (it is close to it); let go away: back where it was.
    const { key, from } = drag, gap = drag.gap ?? from;
    drag = null;
    order.splice(gap, 0, key);
    const c = cards.get(key);
    c.el.classList.remove('held');
    c.el.style.zIndex = c.z = cards.size - gap;
    if (order.join() !== keys.join()) { keys = [...order]; onOrder([...order]); }
    run();
  }

  el.addEventListener('pointerdown', down);
  // The click that ends a drag (if the finger was let go on a statistic) does not play it.
  el.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  lay();
  light();

  return {
    /** A statistic was chosen: nothing moves any more (the cards fly from where they are). */
    stop() { gone = true; cancelAnimationFrame(raf); raf = 0; unlisten(); press = drag = null; },
    get order() { return order; },
    top: key => R.top + (cards.get(key)?.y ?? 0),
  };
}
