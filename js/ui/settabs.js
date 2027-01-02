// The settings' three panels (Tracker, Aspetto, Dati), one in sight at a time: a tab, or a swipe sideways, shows its own at once, and only the
// accent's tile of the tabs (the thumb) slides to it (base.css). The view is as tall as the panel shown, or as the screen allows (then the panel
// scrolls): the sheet stands on the bottom of the screen, so its top moves and the tabs never leave the finger.
//
// The panel shown is in the flow and gives the height; the others lie under it, out of sight and out of reach (inert).
import { pick } from './days.js';

const MOVE = 8; // px before a press becomes a swipe or a scroll

/** The panel on letting go: days.js pick(), stopped at both ends. at: the one shown, of n. */
export function landing(at, n, g) {
  return Math.max(0, Math.min(n - 1, at + pick({ ...g, canNext: at < n - 1 })));
}
/**
 * view: the window on the panels. track: their box, its children the panels. bar: the tabs, one button for each panel, and the
 * thumb (the last child). shown(i): the panel i is the one shown.
 * Returns { show(i), at() }.
 */
export function panels({ view, track, bar, shown }) {
  const all = [...track.children], thumb = bar.lastElementChild, tabs = [...bar.children].slice(0, -1), n = all.length;
  let at = 0, down = null;

  const show = i => {
    at = i;
    all.forEach((p, k) => { p.classList.toggle('on', k === i); p.inert = k !== i; });
    tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    thumb.style.transform = `translateX(calc(${i} * (100% + var(--gap))))`;
    shown(i);
  };

  const move = e => {
    if (e.pointerId !== down?.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.on) {
      if (Math.hypot(dx, dy) < MOVE) return;
      if (Math.abs(dy) >= Math.abs(dx)) return end(e); // up or down: not a swipe
      down.on = true;
    }
    const dt = e.timeStamp - down.t;
    if (dt > 0) down.v += ((e.clientX - down.px) / dt - down.v) * Math.min(1, dt / 40);
    down.t = e.timeStamp; down.px = e.clientX;
  };
  const end = e => {
    if (e.pointerId !== down?.id) return;
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    const g = down;
    down = null;
    if (!g.on) return;
    const v = e.timeStamp - g.t > 80 ? 0 : g.v; // a finger that stopped before lifting has no speed
    const moved = e.clientX - g.x;
    if (e.type !== 'pointercancel') {
      const to = landing(at, n, { off: moved, moved, v, width: view.clientWidth || 1 });
      if (to !== at) show(to);
    }
    // The click that follows a swipe is not a tap (a colour, "Elimina").
    const eat = ev => { ev.stopPropagation(); ev.preventDefault(); };
    view.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => view.removeEventListener('click', eat, { capture: true }), 50);
  };
  view.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button > 0 || down || e.target.closest('input')) return;
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, t: e.timeStamp, v: 0, on: false };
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
