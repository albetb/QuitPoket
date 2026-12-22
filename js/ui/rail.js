// The carousel of the collection's card detail, moved by hand (it replaced a scroll-snap row): one card a swipe, as
// before. Swiping on the card in the middle, when it is yours, CARRIES it: the card follows the finger a little
// behind, turns and leans as held from where it was taken, rises off its shadow (drag.js, after lootislife-rpg's
// hand), and the row follows the card. Anywhere else (a card not found yet, a neighbour's edge) the row follows the
// finger one to one. Let go, it goes on to the next card if moved far or fast enough, or back; the carried card
// settles back into its slide.
//
// The row (`track`) moves with transform only; its parent clips it sideways (overflow-x: clip), so a carried card
// may rise and turn over what is above and below it; onHold(true) lets the page uncut it above that too (the sheet).
// The shadow is the card's sibling: it follows the card's rise, turn and size, falling further as it is lifted.
import { held, back, rest, settled, leverOf, TUNE } from './drag.js';

const MOVE = 8;          // px before a press is a swipe and not a tap
const NEXT = .22;        // share of a slide's step that moves on to the next one
const FLING = 500;       // px/s that move on whatever the distance
const ROW = { ...TUNE, spring: 260, damping: .85 }; // the row's spring: no bounce to speak of
// The carried card closes on the finger quicker than the pack: the whole row follows it, so its lag is the row's.
const CARRY = { ...TUNE, follow: 30 };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * track: the row of slides (.cv-slide, data-i). carry(i): whether the card of slide i may be carried (yours).
 * onChange(i): the slide in the middle changes (on letting go, toward where it goes; with go()).
 * onHold(on): a card is carried (true) or back in its slide (false).
 * Returns { go(i, smooth), active() }.
 */
export function rail(track, { carry, onChange, onHold }) {
  let pos = 0, vel = 0, idx = 0, raf = 0, last = 0;
  let down = null, mode = 'idle', base = 0, finger = null, fvx = 0, prev = null;
  let card = null, shade = null, st = rest(), lever = { x: 0, y: 0 };
  const quiet = still();
  const tune = quiet ? { ...CARRY, maxTilt: 0, lean: 0, swing: 0, lift: 0 } : CARRY;

  const slides = () => track.children;
  const count = () => slides().length;
  // From the first slide to the last: offsetLeft is a whole number of px, and one step read from two neighbours
  // (271.4 read as 272) put card i off centre by i times the rounding (60 px near the end of the collection).
  const step = () => { const s = slides(), n = s.length; return n > 1 ? (s[n - 1].offsetLeft - s[0].offsetLeft) / (n - 1) : 1; };
  // Past the first or the last card the row gives way less and less.
  const edge = p => { const max = (count() - 1) * step(); return p < 0 ? p * .3 : p > max ? max + (p - max) * .3 : p; };
  const place = () => { track.style.transform = `translateX(${(-pos).toFixed(2)}px)`; };
  const drawCard = () => {
    if (!card) return;
    card.style.translate = `0px ${st.y.toFixed(2)}px`;
    card.style.rotate = `${st.r.toFixed(3)}deg`;
    card.style.scale = st.s.toFixed(4);
    card.style.transform = `perspective(700px) rotateX(${st.rx.toFixed(3)}deg) rotateY(${st.ry.toFixed(3)}deg)`;
    if (shade) {
      shade.style.translate = `${(7 + 16 * st.lift).toFixed(2)}px ${(16 + 26 * st.lift + st.y).toFixed(2)}px`;
      shade.style.rotate = card.style.rotate;
      shade.style.scale = (.95 * st.s).toFixed(4);
      shade.style.opacity = (1 - .45 * st.lift).toFixed(3);
    }
  };
  const dropCard = () => {
    if (card) for (const p of ['translate', 'rotate', 'scale', 'transform']) card.style[p] = '';
    if (shade) for (const p of ['translate', 'rotate', 'scale', 'opacity']) shade.style[p] = '';
    if (card) { card.closest('.cv-slide')?.classList.remove('held'); onHold?.(false); }
    card = shade = null;
    st = rest();
  };

  const frame = now => {
    const dt = clamp((now - last) / 1000, 1 / 240, 1 / 20);
    last = now;
    if (mode === 'plain' || mode === 'carry') {
      const dx = finger.x - down.x;
      if (mode === 'carry') {
        // The card's lag is the row's: the row moves with the card's x, the card itself only up and down.
        st = held(st, { x: dx, y: (finger.y - down.y) * .35 }, lever, dt, tune);
        pos = edge(base - st.x);
        drawCard();
      } else pos = edge(base - dx);
      // The finger's speed, smoothed (pointer events do not come every frame).
      fvx += ((finger.x - prev.x) / dt - fvx) * (1 - Math.exp(-20 * dt));
      prev = { ...finger };
    } else if (mode === 'settle') {
      const target = idx * step();
      const s = back({ ...rest(), x: pos - target, vx: vel }, dt, quiet ? { ...ROW, damping: 1 } : ROW);
      pos = target + s.x; vel = s.vx;
      if (card) { st = back({ ...st, x: 0, vx: 0 }, dt, tune); drawCard(); }
      if (Math.abs(pos - target) < .3 && Math.abs(vel) < 5 && (!card || settled(st))) {
        pos = target; vel = 0; mode = 'idle'; dropCard(); place(); raf = 0; return;
      }
    }
    place();
    raf = requestAnimationFrame(frame);
  };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const move = e => {
    if (e.pointerId !== down?.id) return;
    finger = { x: e.clientX, y: e.clientY };
    if (mode === 'plain' || mode === 'carry') return;
    const dx = finger.x - down.x, dy = finger.y - down.y;
    if (Math.hypot(dx, dy) < MOVE) return;
    // Up or down first: not a swipe (the sheet may scroll).
    if (Math.abs(dy) > Math.abs(dx)) return end(e);
    // A swipe: from where the row stands now (maybe still settling).
    if (card && mode === 'settle') dropCard();
    base = pos; vel = 0; fvx = 0; prev = { ...finger };
    const k = down.slide;
    const c = k === idx && carry(k) ? slides()[k]?.querySelector('.tcard') : null;
    if (c) {
      mode = 'carry';
      card = c;
      shade = c.parentElement.querySelector('.cv-shade');
      card.closest('.cv-slide').classList.add('held');
      onHold?.(true);
      const r = c.getBoundingClientRect();
      lever = leverOf({ x: down.x - (r.left + r.width / 2), y: down.y - (r.top + r.height / 2) }, c.offsetWidth, c.offsetHeight);
      st = rest();
    } else mode = 'plain';
    run();
  };
  const end = e => {
    if (e.pointerId !== down?.id) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    down = null;
    if (mode !== 'plain' && mode !== 'carry') return;
    // On to the next card if moved far or fast enough, else back; one card at a time.
    const moved = pos - idx * step(), s = step();
    const to = moved > s * NEXT || fvx < -FLING ? idx + 1 : moved < -s * NEXT || fvx > FLING ? idx - 1 : idx;
    vel = -fvx;
    mode = 'settle';
    const i = clamp(to, 0, count() - 1);
    if (i !== idx) { idx = i; onChange(i); }
    run();
    // The click that follows a swipe is not a tap.
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
    track.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => track.removeEventListener('click', eat, { capture: true }), 400);
  };
  track.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button > 0 || down) return;
    const sl = e.target.closest('.cv-slide');
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, slide: sl ? +sl.dataset.i : -1 };
    finger = { x: e.clientX, y: e.clientY };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });

  return {
    /** Bring slide i to the middle: sliding there, or at once (opening the detail). */
    go(i, smooth) {
      i = clamp(i, 0, count() - 1);
      if (i !== idx || !smooth) { idx = i; onChange(i); }
      if (!smooth || quiet) {
        cancelAnimationFrame(raf); raf = 0; mode = 'idle'; dropCard();
        pos = i * step(); vel = 0; place();
        return;
      }
      if (mode === 'idle' || mode === 'settle') { mode = 'settle'; run(); }
    },
    /** Moving (held or settling): the slides must not be redrawn under it. */
    active: () => mode !== 'idle',
  };
}
