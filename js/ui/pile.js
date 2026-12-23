// The pile of the "Mano di 3" variant, in attack (fight.js, docs/variante-mano.md): your cards one over the other,
// the first in front and whole, each of the others showing below it its name and its statistics (the buttons, built
// by fight.js). A card can be taken and dragged along the pile to reorder it: the others open a gap where it would go,
// and close up at the bottom when it is taken away from the pile. A finger that moves is a drag, one that does not is
// a tap (on a statistic: fight.js plays it).
//
// As the hand of the defence (hand.js): every card has a place and closes on it by a share of the way each frame (a
// lerp), the dragged card follows the finger with drag.js's physics. The place is the CSS `translate` (the coming up
// and the flights of fight.js use `transform`), the lean of the dragged card is the `transform`. Only these move.
import { held, leverOf, TUNE } from './drag.js';
import { aim } from './sun.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = 12;  // the pile closing on its places (per second, as the hand)
const DRAG = 18;   // the dragged card closing on the finger
const MOVE = 8;    // px the finger moves before it is a drag and not a tap
const share = (k, dt) => 1 - Math.exp(-k * dt);

/** The place among n a card dragged with its top at `top` would take, in a pile whose first card's top is top0 and
 *  whose cards are `step` apart: the nearest. */
export const slotAt = (n, top0, step, top) => Math.max(0, Math.min(n - 1, Math.round((top - top0) / step)));

/**
 * The pile in `el` (positioned; its children the cards, .pl-c with data-k, in `keys`' order: the first in front).
 * onOrder(keys): the order changed by a drag. Returns { stop(), order }.
 */
export function makePile(el, keys, { onOrder }) {
  const reduce = still();
  const tune = reduce ? { ...TUNE, follow: DRAG * 2, maxTilt: 0, lean: 0, swing: 0, lift: 0 } : { ...TUNE, follow: DRAG };
  const cards = new Map([...el.children].map(e => [e.dataset.k, { el: e, x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0, r: 0, rx: 0, ry: 0, s: 1, lift: 0 }]));
  let order = keys.filter(k => cards.has(k)), w = 0, h = 0, top0 = 0, step = 0, raf = 0, last = 0;
  let press = null, drag = null, gone = false, eat = false;

  /* As large as the room allows (the whole first card and a strip of each other), at the bottom. The card's insides
     are in cqw, so the strip is a fixed share of the card's width: measured once, on a card 100 px wide. */
  // The pile's box on the screen, read in lay(): where each card stands, for its shadow (sun.js).
  let R = null;
  /** The cards' shadows (their drop-shadow, and the Legendary molecule's) from where they stand: when they stop. */
  const light = () => { for (const c of cards.values()) aim(c.el, { x: R.left + R.width / 2 + c.x, y: R.top + c.y + h / 2 }); };

  function lay() {
    const all = [...cards.values()], room = R = el.getBoundingClientRect();
    if (!all.length) return;
    const one = all[0].el;
    one.style.width = '100px';
    const cr = one.getBoundingClientRect(), nr = one.querySelector('.c-name').getBoundingClientRect();
    const hk = cr.height / 100, sk = (cr.bottom - nr.top) / 100 + .03, n = all.length;
    w = Math.max(90, Math.min(room.width - 36, 330, (room.height - 12) / (hk + (n - 1) * sk)));
    h = w * hk;
    step = w * sk;
    top0 = Math.max(0, room.height - 12 - h - (n - 1) * step);
    for (const c of all) c.el.style.width = w + 'px';
  }

  /** Where each card should be (its top) and how high it is drawn: the places of the pile with the dragged card's gap;
   *  without a gap (taken away), the others close up at the bottom. */
  function aims() {
    const out = new Map(), gap = drag?.gap, n = order.length + (gap != null ? 1 : 0);
    const t0 = top0 + (cards.size - n) * step;
    let k = 0;
    order.forEach((key, i) => {
      if (gap === k) k++;
      out.set(key, { y: t0 + k * step, z: cards.size - i });
      k++;
    });
    return out;
  }

  function draw(c) {
    c.el.style.translate = `calc(-50% + ${c.x.toFixed(2)}px) ${c.y.toFixed(2)}px`;
    c.el.style.transform = c.r || c.rx || c.ry || c.s !== 1
      ? `perspective(700px) rotate(${c.r.toFixed(3)}deg) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) scale(${c.s.toFixed(4)})` : '';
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
  for (const [key, to] of aims()) { const c = cards.get(key); c.y = to.y; c.el.style.zIndex = c.z = to.z; draw(c); }
  light();

  return {
    /** A statistic was chosen: nothing moves any more (the cards go to the flights' layer, as they are). */
    stop() { gone = true; cancelAnimationFrame(raf); raf = 0; unlisten(); press = drag = null; },
    get order() { return order; },
  };
}
