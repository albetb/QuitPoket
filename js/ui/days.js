// The day sheet's carousel: dragged sideways, the day before or after follows the finger and comes in; let go far
// enough or with a flick it takes the place, else it springs back. To the right: the day before; to the left: the day
// after, never past today (there the row gives way less and less).
//
// Three slides, always the same elements: the day shown in the flow (it gives the height), the days at its sides out
// of the view. A change of day is written at once, on letting go (the caller's step() redraws the three slides), and
// the row is moved by a whole slide so that nothing seems to change; then it slides home. So what is in the middle is
// always the day the sheet's buttons act on, also while it is still sliding, and a redraw (every save, every 30 s)
// never touches the row's position. The view's height goes from the shown day's to the next one's with the finger.
//
// The gesture starts anywhere on the sheet but its handle (sheet.js closes with that) and the fields; up or down
// first is not a swipe (the sheet may scroll).

const NEXT = .22;        // share of the width past which letting go changes day
const FLICK = .4;        // px/ms that change it whatever the distance
const MOVE = 8;          // px before a press becomes a swipe or a scroll
const GIVE = .3;         // how much the row gives way past today
const EASE = 'cubic-bezier(.32,.72,0,1)'; // the sheet's own curve

/** The row's offset (px, positive: toward the day before) for a finger that would put it at `x`. */
export const resist = (x, canNext) => x < 0 && !canNext ? x * GIVE : x;

/**
 * Which day on letting go: -1 the one before, 1 the one after, 0 the same.
 * off: where the row would be without resistance; moved: how far the finger went since pressing; v: its speed (px/ms).
 */
export function pick({ off, moved, v, width, canNext }) {
  let d = 0;
  // A flick goes where it goes, unless it takes the finger back where it came from: then nothing changes.
  if (Math.abs(v) >= FLICK && Math.abs(moved) >= MOVE) d = Math.sign(v) === Math.sign(moved) ? -Math.sign(v) : 0;
  else if (Math.abs(off) > width * NEXT) d = -Math.sign(off);
  return d === 1 && !canNext ? 0 : d;
}

/**
 * sheet: where the swipe starts. view: the window on the row. track: the row. slides: { prev, mid, next }.
 * canNext(): whether there is a day after the shown one. step(d): show the day d (-1 or 1) from the shown one, redrawing
 * the slides. settled(): the row is still again.
 * Returns { go(d), reset(), measure() }.
 */
export function dayCarousel({ sheet, view, track, slides, canNext, step, settled }) {
  let x = 0, width = 1, heights = null, down = null, anims = [], timer = 0;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Read before writing: the sizes of the three slides.
  const measure = () => {
    if (!view.classList.contains('moving')) return;
    heights = { mid: slides.mid.offsetHeight, prev: slides.prev.offsetHeight, next: slides.next.offsetHeight };
  };
  const moving = () => {
    width = view.clientWidth || 1;
    view.classList.add('moving');
    measure();
  };
  const place = off => {
    x = off;
    track.style.transform = `translateX(${x.toFixed(2)}px)`;
    // Between this day's height and the one coming in (none after today: it stays).
    const to = x > 0 ? heights.prev : heights.next, p = Math.min(1, Math.abs(x) / width);
    view.style.height = `${(heights.mid + ((to || heights.mid) - heights.mid) * p).toFixed(1)}px`;
  };
  const halt = () => {
    clearTimeout(timer);
    for (const a of anims) a.cancel();
    anims = [];
  };
  const reset = () => {
    halt();
    x = 0; heights = null;
    track.style.transform = view.style.height = '';
    view.classList.remove('moving');
  };
  const finish = () => { reset(); settled(); };

  // From offset `from` and height `h` back home.
  const slide = (from, h, ms) => {
    halt();
    if (still()) return finish();
    measure();
    track.style.transform = '';
    view.style.height = `${heights.mid}px`;
    const opt = { duration: ms, easing: EASE };
    anims = [
      track.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(0)' }], opt),
      view.animate([{ height: `${h}px` }, { height: `${heights.mid}px` }], opt),
    ];
    // A timer and not the animation's end: it may never run (hidden tab, headless browser).
    timer = setTimeout(finish, ms);
  };

  /** Change to the day d with the row at `off` and as tall as `h`. */
  const change = (d, off, h, ms) => {
    step(d);
    slide(off + d * width, h, ms);
  };

  const go = d => {
    if (d === 1 && !canNext()) return;
    halt();
    down = null;
    moving();
    change(d, 0, heights.mid, 320);
  };

  const move = e => {
    if (e.pointerId !== down?.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.on) {
      if (Math.hypot(dx, dy) < MOVE) return;
      if (Math.abs(dy) >= Math.abs(dx)) return end(e); // up or down: not a swipe
      // Taken: from where the row is now, also if still sliding.
      const running = anims.length, at = running ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 : x;
      const h = running ? view.getBoundingClientRect().height : 0;
      moving();
      halt();
      if (h) view.style.height = `${h}px`;
      down.on = true;
      // The first px already count: the row is under the finger, not 8 px behind.
      down.base = at;
    }
    const dt = e.timeStamp - down.t;
    if (dt > 0) down.v += ((e.clientX - down.px) / dt - down.v) * Math.min(1, dt / 40);
    down.t = e.timeStamp; down.px = e.clientX;
    down.off = Math.max(-width, Math.min(width, down.base + dx));
    place(resist(down.off, canNext()));
  };
  const end = e => {
    if (e.pointerId !== down?.id) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    const g = down;
    down = null;
    if (!g.on) return;
    // A finger that stopped before lifting has no speed.
    const v = e.timeStamp - g.t > 80 ? 0 : g.v, moved = e.clientX - g.x;
    const d = e.type === 'pointercancel' ? 0 : pick({ off: g.off, moved, v, width, canNext: canNext() });
    const h = view.getBoundingClientRect().height, ms = Math.abs(v) >= FLICK ? 260 : 320;
    if (d) change(d, x, h, ms); else slide(x, h, ms);
    // The click that follows a swipe is not a tap (a delete button, "Close").
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
    sheet.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => sheet.removeEventListener('click', eat, { capture: true }), 50);
  };

  sheet.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button > 0 || down || e.target.closest('.grab, input')) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, t: e.timeStamp, v: 0, on: false, base: 0, off: 0 };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  });

  return { go, reset, measure };
}
