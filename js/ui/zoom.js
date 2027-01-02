// A card of a pack's summary, looked at large: tapped, it leaves its place and flies to the middle of the screen while the
// rest goes dark; a tap anywhere (Esc, "back") sends it home. Large, it can be carried with the finger (drag.js grab()).
//
// The large card is a second one, laid out as large as it will be seen and flown from the size of the small one: the
// small one made larger would be blurred. The small one is hidden meanwhile (.away, packs.css: its place stays empty)
// and takes over when the large one has landed on it, as large: the two are never seen together.
// It is in a dialog of its own (#zoomDlg), over everything: no pop-up comes over it, and the page under it takes no taps.

import { $, esc } from '../util.js';
import { t } from '../i18n.js';
import { cardHTML, cardName } from './card.js';
import { bezier, tf, center } from './flight.js';
import { sheenOf } from './reveal.js';
import { grab, still, clamp } from './drag.js';
import { aim, SUN } from './sun.js';
import { closeNow } from './sheet.js';

export const OPEN_MS = 420, CLOSE_MS = 380;
const STEPS = 20;
const OUT = bezier(.3, 1.3, .5, 1);   // a little past its size, and back
const BACK = bezier(.45, .05, .25, 1);
const FLAT = { x: 0, y: 0, s: 1, r: 0, rx: 0, ry: 0 };

/**
 * Where the card is at `u` (0..1) of its way from the pose `a` to `b` (x, y: px from the middle; s: its size; r, rx, ry:
 * degrees). In between it rises and leans, toward the side it goes to. The size changes by the same share at every
 * moment, as of something that comes closer.
 */
export function way(a, b, u, ease = v => v) {
  const e = ease(u), up = Math.sin(Math.PI * u), side = Math.sign(b.x - a.x), mix = k => a[k] + (b[k] - a[k]) * e;
  return {
    x: mix('x'), y: mix('y') - 20 * up, s: a.s * (b.s / a.s) ** e,
    r: mix('r') + 3 * side * up, rx: mix('rx') + 8 * up, ry: mix('ry') + 12 * side * up,
  };
}
/** How far the list must scroll for what goes from `top` to `bottom` to be all between `from` and `to` (its box), if it can: between `min` and `max`. */
export const scrollFor = (top, bottom, from, to, min, max) => clamp(top < from ? top - from : bottom > to ? bottom - to : 0, min, max);

const frames = (a, b, ease) => Array.from({ length: STEPS + 1 }, (_, i) => {
  const p = way(a, b, i / STEPS, ease);
  return { transform: tf(p.x, p.y, p.r, p.s, p.rx, p.ry) };
});

// The card looked at: { dlg, tile, fly, shade, held, pose(): where it is now, anims, goal: where its list is scrolling to, key, closing }
let now = null;

/** Look at `card`, the one in `tile` (.summary .tile). `key`: asked for from the keyboard. */
export function enlarge(tile, card, key = false) {
  if (now) return;
  const dlg = $('zoomDlg'), small = tile.querySelector('.tcard'), from = small.getBoundingClientRect(), quiet = still();
  const sheen = sheenOf(small)[0]?.currentTime, shadow = getComputedStyle(small.querySelector('.front')).boxShadow;
  // Half out of its list, it would come home under the list's edge: the list moves meanwhile, under the veil.
  const list = tile.closest('.sum-many'), l = list?.getBoundingClientRect();
  const goal = list ? list.scrollTop + scrollFor(from.top - 28, from.bottom, l.top + 14, l.bottom - 14, -list.scrollTop, list.scrollHeight - list.clientHeight - list.scrollTop) : 0;

  dlg.setAttribute('aria-label', cardName(card));
  dlg.innerHTML = `<div class="zm-fly"><button class="zm-card" aria-label="${esc(t('common.close'))}"><span class="cv-shade" aria-hidden="true"></span><span class="zm-lean">${cardHTML(card, { mode: 'flat' })}</span></button></div>`;
  dlg.showModal();
  const fly = dlg.firstElementChild, btn = fly.firstElementChild, [shade, leaning] = btn.children, box = fly.getBoundingClientRect();
  aim(fly, box, SUN.album);
  if (key) btn.focus({ preventScroll: true });

  // Its place: empty, with the shadow it had going away.
  const ground = document.createElement('span');
  ground.className = 'hm-sh';
  ground.style.boxShadow = shadow;
  tile.prepend(ground);
  tile.classList.add('away');
  if (sheen != null) for (const s of sheenOf(leaning)) s.currentTime = sheen;

  const c = center(box), poseAt = r => { const p = center(r); return { ...FLAT, x: p.x - c.x, y: p.y - c.y, s: r.width / box.width }; };
  now = { dlg, tile, small, fly, shade, ground, goal, list, key, poseAt, held: null, pose: () => FLAT, anims: [], closing: false };
  const me = now;
  const ready = () => {
    if (now !== me || me.closing || me.held) return;
    me.pose = () => FLAT;
    fly.classList.add('up');
    me.held = grab(btn, { tilt: leaning, shade, art: leaning.querySelector(':is(.r-3,.r-4) .c-art'), sun: SUN.album, onSettle: () => me.settled?.() });
  };
  if (quiet) { ground.style.opacity = 0; if (list) list.scrollTop = goal; return ready(); }
  if (list && Math.abs(goal - list.scrollTop) > 1) list.scrollTo({ top: goal, behavior: 'smooth' });
  const start = poseAt(from), anim = fly.animate(frames(start, FLAT, OUT), { duration: OPEN_MS, fill: 'backwards' });
  me.pose = () => way(start, FLAT, anim.effect.getComputedTiming().progress ?? 1, OUT);
  me.anims = [
    anim,
    shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN_MS * .6, fill: 'backwards' }),
    ground.animate([{ opacity: 1 }, { opacity: 0 }], { duration: OPEN_MS * .4, fill: 'forwards' }),
  ];
  anim.onfinish = ready;
  setTimeout(ready, OPEN_MS + 250); // a page that stopped drawing does not end animations
}

/** Send it home. */
function back() {
  const me = now;
  if (!me || me.closing) return;
  me.closing = true;
  if (still() || !me.tile.isConnected) return drop();
  const to = me.small.getBoundingClientRect(), left = me.list ? me.goal - me.list.scrollTop : 0; // the list may still be on its way
  const a = me.pose(), b = me.poseAt(new DOMRect(to.x, to.y - left, to.width, to.height)), opts = { duration: CLOSE_MS, fill: 'both' };
  me.fly.classList.remove('up');
  const anim = me.fly.animate(frames(a, b, BACK), opts);
  me.shade.animate([{ opacity: 1 }, { opacity: 1, offset: .4 }, { opacity: 0 }], opts);
  me.ground.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], opts);
  try { me.dlg.animate([{ opacity: 1 }, { opacity: 0 }], { ...opts, easing: 'ease-in', pseudoElement: '::backdrop' }); } catch { /* no veil animation here */ }
  // The small one is drawn, unseen, before its turn comes.
  setTimeout(() => { if (now === me) me.tile.classList.add('drawn'); }, CLOSE_MS * .45);
  let done = false;
  const land = () => {
    if (done || now !== me) return;
    if (me.held?.active()) { me.settled = land; return; } // let go a moment ago, it is still springing back to the middle
    done = true;
    drop();
  };
  anim.onfinish = land;
  setTimeout(land, CLOSE_MS + 250);
}

/** Put away at once (the summary is left). */
export function drop() {
  const me = now;
  if (!me) return;
  now = null;
  me.ground.remove();
  me.tile.classList.remove('away', 'drawn');
  closeNow(me.dlg);
  me.dlg.replaceChildren();
  for (const a of me.dlg.getAnimations({ subtree: true })) a.cancel();
  if (me.key) me.tile.focus({ preventScroll: true });
  else if (document.activeElement === me.tile) me.tile.blur(); // given back by the dialog: no ring after a tap
}

export function init() {
  const dlg = $('zoomDlg');
  dlg.addEventListener('click', back);
  dlg.addEventListener('cancel', e => { e.preventDefault(); back(); });
}
