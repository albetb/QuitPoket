// The tabs in the bar at the bottom: pressed, each icon makes its own movement (S8). On the press and not on the click,
// so a quick tap shows it too. Web Animations on transform, on the layers of the icon (index.html .ti: one svg for each
// part, data-p): the graphics card moves them. Inside one svg they would move on the main thread, which is busy just
// after the tap with the page that opens: on a slow phone the collection's first opening would hide most of the movement.

import { still } from './drag.js';

const OUT = 'cubic-bezier(.3,.35,.4,1)', FALL = 'cubic-bezier(.5,0,.8,.5)', IO = 'ease-in-out';
/** A part's movement: its steps are [when (0-1), transform, easing towards the next one]. */
const move = (part, origin, ...steps) => ({
  part, origin,
  frames: steps.map(([offset, transform, easing = 'linear']) => ({ offset, transform, easing })),
});
const PLACE = 'translate(0%,0%) rotate(0deg)'; // written in full: the steps are mixed function by function

// By the view of the tab (data-v). Lengths and origins in shares of the icon. Without a part, the whole icon.
export const MOVES = {
  // the outer ring squeezes, the centre stays still
  tracker: { ms: 380, parts: [
    move('out', '50% 50%', [0, 'scale(1)', OUT], [.35, 'scale(.76)', IO], [.72, 'scale(1.08)', IO], [1, 'scale(1)']),
  ] },
  // the whole pack dips and springs back
  pacchetti: { ms: 320, parts: [
    move(null, '50% 50%', [0, 'scale(1)', IO], [.35, 'scale(.8)', IO], [.7, 'scale(1.1)', IO], [1, 'scale(1)']),
  ] },
  // the two cards close into a small deck, then fan out
  album: { ms: 520, parts: [
    move('back', '50% 83.3%', [0, PLACE, IO], [.32, 'translate(6.7%,0%) rotate(14deg)', IO], [.7, 'translate(-4.2%,0%) rotate(-7deg)', IO], [1, PLACE]),
    move('front', '50% 83.3%', [0, PLACE, IO], [.32, 'translate(-8.3%,0%) rotate(-9deg)', IO], [.7, 'translate(4.2%,0%) rotate(7deg)', IO], [1, PLACE]),
  ] },
  // the swords open, each around its pommel, and strike one another
  sfida: { ms: 480, parts: [['left', 1, '81.8% 81.8%'], ['right', -1, '18.2% 81.8%']].map(([part, d, pommel]) =>
    move(part, pommel, [0, 'rotate(0deg)', OUT], [.42, `rotate(${36 * d}deg)`, FALL], [.64, `rotate(${-6 * d}deg)`, OUT], [.8, `rotate(${5 * d}deg)`, IO], [1, 'rotate(0deg)'])) },
};

const running = new WeakMap(); // tab -> its movement

function play(tab, { ms, parts }) {
  // Pressed again halfway: from the start.
  running.get(tab)?.forEach(a => a.cancel());
  const all = parts.map(({ part, origin, frames }) => {
    const el = tab.querySelector(part ? `[data-p=${part}]` : 'svg');
    el.style.transformOrigin = origin;
    return el.animate(frames, { duration: ms });
  });
  running.set(tab, all);
  tab.classList.add('go');
  // Not when it was cancelled by a new press: then the class is the new one's.
  Promise.all(all.map(a => a.finished)).then(() => tab.classList.remove('go'), () => {});
}

export function initTabs() {
  for (const a of document.querySelectorAll('.tabs a')) a.addEventListener('pointerdown', () => {
    if (!still() && a.getAttribute('aria-disabled') !== 'true') play(a, MOVES[a.dataset.v]);
  });
}
