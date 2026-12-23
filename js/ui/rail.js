// The carousel of the collection's card detail, moved by hand (it replaced a scroll-snap row): one card a swipe, as
// before. The row always follows the finger one to one, from the first px, with no lag (you must be able to run
// through your cards fast). Your card in the middle is also CARRIED, taken at the first px in any direction, as a
// card to fidget with: it turns and leans as held from where it was taken and rises off its shadow, with drag.js's
// lag (after lootislife-rpg's hand), and goes up and down with the finger, a little behind; sideways it is the row's.
// Let go, it goes on to the next card if moved far or fast enough sideways, or back; the carried card springs back
// into its slide with a small bounce. A tap (under 8 px) flips it, as before.
//
// The row (`track`) moves with transform only; its parent clips it sideways (overflow-x: clip), so a carried card
// may rise and turn over what is above and below it; onHold(true) lets the page uncut it above that too (the sheet).
// The shadow is the card's sibling: it follows the card's rise, turn and size, falling further as it is lifted. Every
// shadow falls away from the sun (sun.js), so it turns as its card goes along the row: written every frame on the
// shadows near the middle while the row moves, and given to the CSS (aim) when it stops. The collection's sun is
// lower (SUN.album).
import { held, back, rest, settled, leverOf, TUNE, RISE } from './drag.js';
import { lean } from './card.js';
import { aim, ray, grow, screen, restRect, SUN } from './sun.js';

const MOVE = 8;          // px before a press is a swipe and not a tap
const NEXT = .22;        // share of a slide's step that moves on to the next one
const FLING = 500;       // px/s that move on whatever the distance
const ROW = { ...TUNE, spring: 260, damping: .85 }; // the row's spring: no bounce to speak of
// The carried card's lag (its turn, lean and rise, its up and down): quicker than the pack's.
const CARRY = { ...TUNE, follow: 30 };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * track: the row of slides (.cv-slide, data-i). carry(i): whether the card of slide i may be carried (yours).
 * onChange(i): the slide in the middle changes (on letting go, toward where it goes; with go()).
 * onHold(on): a card is carried (true: called before anything is written, so it may measure) or back in its slide
 * (false; taking a card while another one still springs back, true comes before the other's false).
 * Returns { go(i, smooth), active() }.
 */
export function rail(track, { carry, onChange, onHold }) {
  let pos = 0, vel = 0, idx = 0, raf = 0, last = 0;
  let down = null, mode = 'idle', base = 0, finger = null, fvx = 0, prev = null;
  let card = null, shade = null, art = null, st = rest(), lever = { x: 0, y: 0 }, ci = 0;
  const quiet = still();
  const tune = quiet ? { ...CARRY, maxTilt: 0, lean: 0, swing: 0, lift: 0 } : CARRY;

  const slides = () => track.children;
  const count = () => slides().length;
  // From the first slide to the last: offsetLeft is a whole number of px, and one step read from two neighbours
  // (271.4 read as 272) put card i off centre by i times the rounding (60 px near the end of the collection).
  // Read once (on pressing, on go(), after a resize) and not at every frame: read just after the row's transform was
  // written, offsetLeft made the browser redo the style in the middle of each frame.
  // With it, where the middle slide's centre is on the screen (`mid`), and the shadows' height at rest (`Z`, their
  // --z), for the light (sun.js).
  let gap = 0, mid = null, Z = 0;
  const measure = () => {
    const s = slides(), n = s.length, c = restRect(track.parentElement), r = s[0] && restRect(s[0]);
    mid = { x: c.left + c.width / 2, y: r ? r.top + r.height / 2 : c.top + c.height / 2 };
    return gap = n > 1 ? (s[n - 1].offsetLeft - s[0].offsetLeft) / (n - 1) : 1;
  };
  const step = () => gap || measure();
  addEventListener('resize', () => { gap = 0; });
  // The sheet coming up moved the row: measured again where it stands, and its shadows aimed from there.
  track.closest('dialog')?.addEventListener('animationend', e => {
    if (e.target !== e.currentTarget) return;
    gap = 0;
    if (mode === 'idle') place();
  });
  // The panel of an Epic or Legendary card, whose molecule leans (parallax, card.js lean()).
  const artOf = el => el?.querySelector(':is(.r-3,.r-4) .c-art') || null;
  // A slide off the middle is seen sideways, as by an eye in front of the middle: 14 degrees a slide.
  const VIEW = 14;
  // Past the first or the last card the row gives way less and less.
  const edge = p => { const max = (count() - 1) * step(); return p < 0 ? p * .3 : p > max ? max + (p - max) * .3 : p; };
  // The row, and the parallax of the Epic and Legendary cards near the middle: how far off it they are, and for the
  // carried one how it leans (card.css).
  const place = () => {
    track.style.transform = `translateX(${(-pos).toFixed(2)}px)`;
    const s = slides(), d = step(), at = Math.round(pos / d), S = screen(), idle = mode === 'idle' && !down;
    for (let k = Math.max(0, at - 2); k <= Math.min(s.length - 1, at + 2); k++) {
      // The light where the slide is now: its shadow (but the carried card's, drawCard()) and its molecule's.
      const p = { x: mid.x + k * d - pos, y: mid.y }, light = ray(p, S.w, S.h, SUN.album), sh = s[k].querySelector(':scope>.cv-shade');
      if (sh && sh !== shade) {
        if (idle) { aim(s[k], p, SUN.album); sh.style.translate = ''; }
        else {
          Z ||= parseFloat(getComputedStyle(sh).getPropertyValue('--z')) || 0;
          sh.style.translate = `${(light.x * Z).toFixed(2)}px ${(light.y * Z).toFixed(2)}px`;
        }
      }
      if (quiet) continue;
      const a = artOf(s[k]);
      if (!a) continue;
      // The carried card leans too, as it is held (its 3D lean).
      const mine = a === art, v = clamp((k * d - pos) / d, -1.5, 1.5);
      lean(a, mine ? st.rx : 0, v * VIEW + (mine ? st.ry : 0), light);
    }
  };
  const drawCard = () => {
    if (!card) return;
    card.style.translate = `0px ${st.y.toFixed(2)}px`;
    card.style.rotate = `${st.r.toFixed(3)}deg`;
    card.style.scale = st.s.toFixed(4);
    card.style.transform = `perspective(700px) rotateX(${st.rx.toFixed(3)}deg) rotateY(${st.ry.toFixed(3)}deg)`;
    if (shade) {
      // Away from the sun where the card is (its slide, and up or down with the finger), from higher as it rises.
      const S = screen(), h = Z * (1 + RISE * st.lift), r = ray({ x: mid.x + ci * step() - pos, y: mid.y + st.y }, S.w, S.h, SUN.album);
      shade.style.translate = `${(r.x * h).toFixed(2)}px ${(r.y * h + st.y).toFixed(2)}px`;
      shade.style.rotate = card.style.rotate;
      shade.style.scale = (grow(Z) * st.s).toFixed(4);
      shade.style.opacity = (1 - .45 * st.lift).toFixed(3);
    }
  };
  const dropCard = () => {
    if (card) for (const p of ['translate', 'rotate', 'scale', 'transform']) card.style[p] = '';
    if (shade) for (const p of ['translate', 'rotate', 'scale', 'opacity']) shade.style[p] = '';
    if (card) { card.closest('.cv-slide')?.classList.remove('held'); onHold?.(false); }
    card = shade = art = null;
    st = rest();
  };

  const frame = now => {
    const dt = clamp((now - last) / 1000, 1 / 240, 1 / 20);
    last = now;
    if (mode === 'plain' || mode === 'carry') {
      const dx = finger.x - down.x;
      if (mode === 'carry') {
        // The card's x (a little behind the finger) only gives its speed, for the turn: the row itself is the finger's.
        st = held(st, { x: dx, y: finger.y - down.y }, lever, dt, tune);
        drawCard();
      }
      pos = edge(base - dx);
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

  // Your card in the middle: taken at once, in any direction, from where it stands (maybe still springing back).
  // Everything read first (where it is, its shadow's height, and in onHold whether the sheet scrolls), then written:
  // read after the class that lifts it, each of them restyled and laid out the sheet again.
  const take = c => {
    const r = c.getBoundingClientRect(), ow = c.offsetWidth, oh = c.offsetHeight;
    if (card === c) st = { ...st, x: 0, vx: 0 };
    else {
      const sh = c.parentElement.querySelector('.cv-shade');
      if (sh) Z ||= parseFloat(getComputedStyle(sh).getPropertyValue('--z')) || 0;
      onHold?.(true);
      if (card) dropCard();
      card = c;
      shade = sh;
      ci = +c.closest('.cv-slide').dataset.i;
      art = artOf(c.parentElement);
      card.closest('.cv-slide').classList.add('held');
      st = rest();
    }
    lever = leverOf({ x: down.x - (r.left + r.width / 2), y: down.y - (r.top + r.height / 2) }, ow, oh);
    mode = 'carry';
  };
  const move = e => {
    if (e.pointerId !== down?.id) return;
    finger = { x: e.clientX, y: e.clientY };
    const dx = finger.x - down.x, dy = finger.y - down.y;
    if (Math.hypot(dx, dy) >= MOVE) down.far = true;
    if (mode === 'plain' || mode === 'carry') return;
    const k = down.slide;
    const c = k === idx && carry(k) ? slides()[k]?.querySelector('.tcard') : null;
    // From where the row stood when pressed, or, if it was still settling, from where it stands now.
    const from = mode === 'idle' ? down.pos : pos;
    if (c) { base = from; vel = 0; fvx = 0; prev = { ...finger }; take(c); run(); return; }
    if (!down.far) {
      // Not yet a swipe (it may still be a tap or the sheet's scroll), but the row already follows the finger
      // sideways: waiting for the 8 px made it start late and then jump.
      if (mode === 'idle' && Math.abs(dx) >= Math.abs(dy)) { pos = edge(down.pos - dx); place(); }
      return;
    }
    // Up or down first: not a swipe (the sheet may scroll).
    if (Math.abs(dy) > Math.abs(dx)) return end(e);
    if (card && mode === 'settle') dropCard();
    base = from; vel = 0; fvx = 0; prev = { ...finger };
    mode = 'plain';
    run();
  };
  const end = e => {
    if (e.pointerId !== down?.id) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    const far = down.far;
    down = null;
    if (mode === 'carry' && !far) {
      // A tap on your card: it flips (album.js), back in its slide at once so the flip owns its shadow.
      dropCard(); mode = 'settle'; vel = 0; run();
      return;
    }
    if (mode !== 'plain' && mode !== 'carry') {
      // A tap or the sheet's scroll: the row, moved a few px under the finger, goes back.
      if (mode === 'idle' && pos !== idx * step()) { mode = 'settle'; vel = 0; run(); }
      return;
    }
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
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, slide: sl ? +sl.dataset.i : -1, pos };
    measure();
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
        measure(); // the track may be new (the detail opened)
        pos = i * step(); vel = 0; place();
        return;
      }
      if (mode === 'idle' || mode === 'settle') { mode = 'settle'; run(); }
    },
    /** Moving (held or settling): the slides must not be redrawn under it. */
    active: () => mode !== 'idle',
  };
}
