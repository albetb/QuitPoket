// The settings' three panels (Tracker, Aspetto, Dati), side by side: a tab brings its own in, sliding, and the accent's tile of the tabs (the
// thumb) slides with it; dragged sideways, they follow the finger. The view is as tall as the panel shown, or as the screen allows (then the panel
// scrolls): the sheet stands on the bottom of the screen, so its top moves and the tabs never leave the finger.
//
// The panel shown is in the flow and gives the height; the others lie at its sides, out of sight and out of reach (inert). A change is written at
// once, and the row is moved back by as much so that nothing seems to change; then it slides home.
import { pick, resist } from './days.js';

const MOVE = 8;          // px before a press becomes a swipe or a scroll
const EASE = 'cubic-bezier(.32,.72,0,1)'; // the sheet's own curve
const MS = 320, QUICK = 260; // the slide; after a flick

/** The panel on letting go: days.js pick(), stopped at both ends. at: the one shown, of n. */
export function landing(at, n, g) {
  return Math.max(0, Math.min(n - 1, at + pick({ ...g, canNext: at < n - 1 })));
}
/** The row's offset for a finger that would put it at x: past either end it gives way less. */
export const give = (x, at, n) => (x > 0 && at === 0 ? -resist(-x, false) : resist(x, at < n - 1));

/**
 * view: the window on the row. track: the row, its children the panels, each with one child, as tall as its content. bar: the tabs, one button
 * for each panel, and the thumb (the last child). shown(i): the panel i is the one shown.
 * Returns { show(i, slide), at() }.
 */
export function panels({ view, track, bar, shown }) {
  const all = [...track.children], thumb = bar.lastElementChild, tabs = [...bar.children].slice(0, -1), n = all.length;
  let at = 0, x = 0, down = null, anims = [], timer = 0, size = null;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Read before writing.
  const measure = () => { size = { width: view.clientWidth || 1, step: n > 1 ? tabs[1].offsetLeft - tabs[0].offsetLeft : 0, tall: all.map(p => p.firstElementChild.offsetHeight) }; };
  const moving = () => { view.classList.add('moving'); measure(); };
  const halt = () => { clearTimeout(timer); for (const a of anims) a.cancel(); anims = []; };
  const rest = () => {
    halt();
    x = 0;
    track.style.transform = thumb.style.translate = view.style.height = '';
    view.classList.remove('moving');
  };
  const write = i => {
    at = i;
    all.forEach((p, k) => { p.classList.toggle('on', k === i); p.inert = k !== i; p.style.left = `${(k - i) * 100}%`; });
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    thumb.style.transform = `translateX(calc(${i} * (100% + var(--gap))))`;
    shown(i);
  };
  const place = off => {
    x = off;
    track.style.transform = `translateX(${x.toFixed(2)}px)`;
    thumb.style.translate = `${(-x / size.width * size.step).toFixed(2)}px`;
    const from = size.tall[at], to = size.tall[at - Math.sign(x)] ?? from;
    view.style.height = `${(from + (to - from) * Math.min(1, Math.abs(x) / size.width)).toFixed(1)}px`;
  };
  // From offset `from` and height `h` home.
  const slide = (from, h, ms) => {
    halt();
    if (still() || !from) return rest();
    track.style.transform = thumb.style.translate = '';
    view.style.height = `${size.tall[at]}px`;
    const opt = { duration: ms, easing: EASE };
    anims = [
      track.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(0)' }], opt),
      thumb.animate([{ translate: `${-from / size.width * size.step}px` }, { translate: '0px' }], opt),
      view.animate([{ height: `${h}px` }, { height: `${size.tall[at]}px` }], opt),
    ];
    // A timer and not the animation's end: it may never run (hidden tab, headless browser).
    timer = setTimeout(rest, ms);
  };
  /** Where the row and the height are now, also in the middle of a slide. */
  const now = () => ({ x: anims.length ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 : x, h: view.getBoundingClientRect().height });

  const show = (i, sliding = true) => {
    if (!sliding) { rest(); return write(i); }
    if (i === at) return;
    down = null;
    const was = now(), d = i - at;
    halt(); moving(); write(i);
    slide(was.x + d * size.width, was.h, MS);
  };

  const move = e => {
    if (e.pointerId !== down?.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.on) {
      if (Math.hypot(dx, dy) < MOVE) return;
      if (Math.abs(dy) >= Math.abs(dx)) return end(e); // up or down: not a swipe
      const was = now(); // taken from where it is, also if still sliding
      halt(); moving();
      view.style.height = `${was.h}px`;
      down.on = true; down.base = was.x;
    }
    const dt = e.timeStamp - down.t;
    if (dt > 0) down.v += ((e.clientX - down.px) / dt - down.v) * Math.min(1, dt / 40);
    down.t = e.timeStamp; down.px = e.clientX;
    down.off = Math.max(-size.width, Math.min(size.width, down.base + dx));
    place(give(down.off, at, n));
  };
  const end = e => {
    if (e.pointerId !== down?.id) return;
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    const g = down;
    down = null;
    if (!g.on) return;
    const v = e.timeStamp - g.t > 80 ? 0 : g.v; // a finger that stopped before lifting has no speed
    const to = e.type === 'pointercancel' ? at : landing(at, n, { off: g.off, moved: e.clientX - g.x, v, width: size.width });
    const h = view.getBoundingClientRect().height, from = x + (to - at) * size.width, ms = Math.abs(v) >= .4 ? QUICK : MS;
    if (to !== at) write(to);
    slide(from, h, ms);
    // The click that follows a swipe is not a tap (a colour, "Elimina").
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
    view.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => view.removeEventListener('click', eat, { capture: true }), 50);
  };
  view.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button > 0 || down || e.target.closest('input')) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, t: e.timeStamp, v: 0, on: false, base: 0, off: 0 };
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });

  const open = e => { const i = tabs.indexOf(e.target.closest('button')); if (i >= 0) show(i); };
  bar.addEventListener('click', open);
  // And on lifting the finger: for a third of a second after a flick Chrome makes no click of a tap. (The click, if it comes, changes nothing more.)
  let tap = null;
  bar.addEventListener('pointerdown', e => { tap = e.isPrimary && !e.button ? e : null; });
  bar.addEventListener('pointerup', e => { if (tap?.pointerId === e.pointerId && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) < MOVE) open(e); tap = null; });
  // The arrows, as in every row of tabs.
  bar.addEventListener('keydown', e => {
    const i = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: n - 1 }[e.key];
    if (i === undefined) return;
    e.preventDefault();
    show(Math.max(0, Math.min(n - 1, i)));
    tabs[at].focus({ preventScroll: true });
  });
  return { show, at: () => at };
}
