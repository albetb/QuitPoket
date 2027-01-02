// The tiny cards in the banner of the chosen deck (Sfida tab, deck.js minis()), to play with: a tap turns one over and shows a simplified
// card (backHTML: its molecule and its statistics), and another tap turns it back; dragged, it follows the finger and the others make room for it, as in the hand of a battle
// (hand.js); let go away from the row, it goes back to the place it was taken from. Only for fun: nothing is saved, and the cards are as
// before when another deck is chosen (the banner is new) or the screen is left (reset()).
//
// How it moves: as the hand, every card closes on its place by a share of the way each frame, and the dragged one has drag.js's physics.
// Only transforms, on layers that are there while something moves (.mv). Once all is still the cards are put in the new order in the
// page and the transforms go, so that the row is a plain grid again (a phone turned, a narrower window).
import { STATS, STAT_MAX } from '../cards.js';
import { lookOf } from './card.js';
import { moleculeSVG } from './molecule.js';
import { held, leverOf, TUNE, still, share, clamp, MOVE } from './drag.js';

const CARD = '.dx-box .mc>i[data-c]';
const SPEED = 12;  // the cards closing on their places, and turning over (per second): as the hand
const LIFT = .16;  // how much bigger one gets while held: more than a card of the hand, as the finger covers it
const NEAR = .9;   // how far from the row, in card heights, it still is over it

/** The place, of n, of a card whose left side is at x: `step` px from one place to the next. */
export const placeAt = (x, step, n) => clamp(Math.round(x / step), 0, n - 1);

/** The five statistics as bars, in the order of a card, the longer the more of it; a pale dot, none. One drawing, so that they are all as wide:
 *  as boxes, each was rounded to the pixels of the screen on its own. */
const W = 3.4, STEP = 5.4, UP = 1.7, BASE = W / 2 + UP * (STAT_MAX - 1);
export const barsSVG = stats => `<svg class="mc-st" viewBox="0 0 ${STEP * (STATS.length - 1) + W} ${BASE + W / 2}" fill="none" stroke="currentColor" stroke-width="${W}" stroke-linecap="round">${STATS.map(({ id }, i) => {
  const n = stats[id] || 0;
  return `<path d="M${+(W / 2 + i * STEP).toFixed(1)} ${BASE}v${n > 1 ? +(-UP * (n - 1)).toFixed(1) : -.01}"${n ? '' : ' opacity=".35"'}/>`;
}).join('')}</svg>`;

/** A tiny card turned over: only an idea of the real one, as its text could not be read. Molecules of many atoms in a thinner line. */
const backHTML = c => `<span class="mc-back ${lookOf(c)}${c.mol?.a.length > 9 ? ' fine' : ''}" aria-hidden="true">${moleculeSVG(c.mol, 'currentColor')}${barsSVG(c.stats)}</span>`;

/** The cards of the banner in `root`, which stays while its content is redrawn. byId(id) -> the card. Returns { reset() }. */
export function makeMinis(root, byId) {
  let row = null;   // { mc, home: the cards as the deck has them, cards: as they are in the page, order: as they go, w, h, step, left, top }
  let drag = null;  // { c, pid, off, lever, finger, from, gap }
  let press = null; // a finger down on a card, not yet a drag: { c, x, y, pid }
  let raf = 0, last = 0, eaten = 0;

  const fresh = (el, i) => ({ el, i, x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0, r: 0, rx: 0, ry: 0, s: 1, lift: 0, deg: 0, open: false });

  /** The row a card is in: known already, or read now (the first touch on this banner). */
  function rowOf(el) {
    const mc = el.parentElement;
    if (row?.mc !== mc) {
      stop();
      const cards = [...mc.querySelectorAll(':scope>[data-c]')].map(fresh);
      row = { mc, home: [...cards], cards, order: [...cards] };
    }
    // Places of equal width, with the grid's gap between them: worked out from the row, as the cards may be on their way.
    const r = mc.getBoundingClientRect(), n = mc.children.length, gap = parseFloat(getComputedStyle(mc).columnGap) || 0;
    const w = (r.width - gap * (n - 1)) / n;
    Object.assign(row, { w, h: w * 7 / 5, step: w + gap, left: r.left, top: r.top });
    return row;
  }

  /** c.x, c.y: from the first place of the row; c.i: its place in the page, which the transform starts from. */
  function draw(c) {
    const back = c.deg > 90, ry = c.ry + (back ? c.deg - 180 : c.deg);
    c.el.classList.toggle('open', back);
    c.el.style.transform = `translate(${(c.x - c.i * row.step).toFixed(2)}px,${c.y.toFixed(2)}px) rotate(${c.r.toFixed(3)}deg) scale(${c.s.toFixed(4)}) perspective(${(row.w * 7).toFixed(0)}px) rotateX(${c.rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
  }

  function frame(now) {
    raf = 0;
    if (!row?.mc.isConnected) return stop(); // redrawn meanwhile: these cards are gone
    const dt = clamp((now - last) / 1000, 1 / 240, 1 / 20), calm = still();
    last = now;
    const tune = calm ? { ...TUNE, follow: TUNE.follow * 2, maxTilt: 0, lean: 0, swing: 0, lift: 0 } : { ...TUNE, lift: LIFT };
    const a = share(calm ? SPEED * 2 : SPEED, dt), b = share(TUNE.turn, dt);
    let moving = !!drag || !!press; // with a finger down the cards are not moved in the page (settle())
    for (const c of row.cards) {
      const deg = c.open ? 180 : 0;
      c.deg += (deg - c.deg) * a;
      if (calm || Math.abs(deg - c.deg) < .5) c.deg = deg;
      if (c === drag?.c) Object.assign(c, held(c, { x: drag.finger.x - drag.off.x, y: drag.finger.y - drag.off.y }, drag.lever, dt, tune));
      else {
        let k = row.order.indexOf(c);
        if (drag && k >= drag.gap) k++;
        const x = k * row.step;
        c.x += (x - c.x) * a; c.y -= c.y * a;
        c.r *= 1 - b; c.rx *= 1 - b; c.ry *= 1 - b; c.s += (1 - c.s) * b; c.lift *= 1 - b;
        if (Math.hypot(x - c.x, c.y) < .3 && Math.abs(c.s - 1) < .003 && Math.abs(c.r) + Math.abs(c.rx) + Math.abs(c.ry) < .1) {
          Object.assign(c, { x, y: 0, r: 0, rx: 0, ry: 0, s: 1, lift: 0 });
          c.el.style.zIndex = '';
        } else moving = true;
        if (c.deg !== deg) moving = true;
      }
      draw(c);
    }
    if (moving) raf = requestAnimationFrame(frame);
    else settle(row.order);
  }

  // The first frame moves by a whole frame already (as the hand).
  function run() {
    if (raf) return;
    // Cards still being dealt (.now) would not follow the finger: at their place at once.
    for (const c of row.cards) for (const a of c.el.getAnimations()) a.finish();
    row.mc.classList.add('mv');
    last = performance.now() - 1000 / 60;
    raf = requestAnimationFrame(frame);
  }

  /** All still: the cards in this order in the page, with no transform. */
  function settle(order) {
    const { mc } = row;
    if (order.some((c, i) => c.i !== i)) {
      mc.closest('.dx-box').classList.remove('now'); // a card moved in the page would be dealt again
      mc.prepend(...order.map(c => c.el));
    }
    order.forEach((c, i) => { c.i = i; c.x = i * row.step; c.el.style.transform = c.el.style.zIndex = ''; });
    row.cards = [...order];
    row.order = [...order];
    mc.classList.remove('mv');
  }

  /** The finger and the motion are forgotten, and with them the row. */
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    unlisten();
    row = drag = press = null;
  }

  /** The cards as the deck has them, face down. */
  function reset() {
    if (row?.mc.isConnected) {
      for (const c of row.home) { c.el.classList.remove('open'); c.el.querySelector('.mc-back')?.remove(); }
      settle(row.home);
    }
    stop();
  }

  /* ---- the finger ---- */
  const unlisten = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };

  root.addEventListener('pointerdown', e => {
    const el = e.target.closest(CARD);
    if (!el || !e.isPrimary || e.button > 0 || press || drag) return;
    const c = rowOf(el).cards.find(x => x.el === el);
    if (!raf) for (const x of row.cards) x.x = x.i * row.step;
    press = { c, x: e.clientX, y: e.clientY, pid: e.pointerId };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });

  function move(e) {
    if (e.pointerId !== (press ?? drag)?.pid) return;
    const f = { x: e.clientX, y: e.clientY };
    if (press) {
      if (Math.hypot(f.x - press.x, f.y - press.y) < MOVE) return;
      const { c, pid } = press, from = row.order.indexOf(c);
      press = null;
      const off = { x: f.x - c.x, y: f.y - c.y };
      drag = { c, pid, off, finger: f, from, gap: from, lever: leverOf({ x: f.x - row.left - c.x - row.w / 2, y: f.y - row.top - c.y - row.h / 2 }, row.w, row.h) };
      row.order.splice(from, 1);
      for (const x of row.cards) x.el.style.zIndex = x === c ? 2 : '';
      run();
    }
    drag.finger = f;
    // Over the row the others open a gap where it would go; away from it, where it was taken.
    const x = f.x - drag.off.x, y = f.y - drag.off.y;
    const over = Math.abs(y) < row.h * NEAR && x > -row.step && x < row.cards.length * row.step;
    drag.gap = over ? placeAt(x, row.step, row.cards.length) : drag.from;
  }

  function up(e) {
    if (e.pointerId !== (press ?? drag)?.pid) return;
    unlisten();
    press = null;
    if (!drag) return;
    row.order.splice(e.type === 'pointercancel' ? drag.from : drag.gap, 0, drag.c);
    drag = null;
    eaten = e.timeStamp; // the click that follows a drag is not a tap
  }

  // Before the banner's own click, which opens the editor (duel.js). From the keyboard the click is on the banner itself, not on a card.
  root.addEventListener('click', e => {
    const after = eaten && e.timeStamp - eaten < 400;
    eaten = 0;
    const el = e.target.closest(CARD);
    if (!after && !el) return;
    e.stopPropagation();
    if (after) return;
    const c = rowOf(el).cards.find(x => x.el === el);
    if (!raf) for (const x of row.cards) x.x = x.i * row.step;
    // Its other side is made at the first turn.
    if (!el.querySelector('.mc-back')) el.insertAdjacentHTML('beforeend', backHTML(byId(+el.dataset.c)));
    c.open = !c.open;
    run();
  }, true);

  return { reset };
}
