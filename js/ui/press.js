// The one press effect of every button: pressed, it gets a little smaller and its shadow shorter; let go, it comes
// back with a small bounce. A module and not :active: a very quick tap would not be seen (the press always plays to
// its end here), iOS needs nothing more, and the rule is written once for any button, with whatever shadow it has.
// Web Animations on `scale`, which adds to the element's own transform (and animations), on the pressed button only. The
// shadow is not animated: it changes at once, as the button starts to move. Animated, it was painted again at every frame
// and took the scale with it on the main thread, which is busy just after a tap (a battle or a list that opens). The pure parts are tested in Node (tests/press.test.js).

import { still, clamp, MOVE } from './drag.js';

export const PRESS = {
  ms: 70,                 // going down
  back: 260,              // coming back
  easing: 'ease-out',
  spring: 'cubic-bezier(.3,2.2,.5,1)', // a little past its size and back
  shift: 5,               // px its longer side loses: the same visible movement on every size...
  min: .015, max: .06,    // ...but never less than 1.5% (wide ones) nor more than 6% (small round ones)
  shadow: .4,             // what is left of the shadow's height and blur
};

/** What is pressed like a button: the buttons, the next pack's card (a link) and the switch's row. The tabs have
 *  their own (tabs.js). */
const PRESSED = 'button,a.pkrow,label.switch';
/** Not these: the cards and the pack (their own motion), the see-through layers over the battle, what is locked, off
 *  or already chosen (.dx.on: a deck's tab, one with the banner under it). */
const LEFT = '.dx.on,.tile,.bigpack,.ft-tap,.ft-back,.ct-veil,.locked,.sb.pick,.sb.foe:not(.ask),:disabled,[aria-disabled=true]';

/** Inside a button, what has its own motion: the tiny cards of the chosen deck's banner (minis.js). */
const OWN = '.dx-box .mc>[data-c]';

/** What is drawn as one with a button, and gets smaller with it, around the same point: the tab of the chosen deck, over its banner. */
const joined = el => el.matches('.dx-box') ? el.parentElement.querySelector('.dx.on') : null;

/** The size of a pressed button, from its width and height. */
export const scaleFor = (w, h) => 1 - clamp(PRESS.shift / Math.max(w, h, 1), PRESS.min, PRESS.max);

/** A computed box-shadow with its shadows shorter. Inner ones stay, and those not cast downwards (rings, halos). */
export function shorter(shadow, k = PRESS.shadow) {
  return shadow.split(/,(?![^(]*\))/).map(s => {
    if (s.includes('inset')) return s;
    const px = s.match(/-?[\d.]+px/g);
    if (!px || !parseFloat(px[1])) return s;
    let i = 0;
    // x, y, blur, spread
    return s.replace(/-?[\d.]+px/g, v => i++ ? `${+(parseFloat(v) * k).toFixed(2)}px` : v);
  }).join(',');
}

/** Give `el` a shadow of its own, or take it away (''), at once: also where the CSS would fade it (.fb, .dk). */
function shade(el, shadow) {
  const was = el.style.transition;
  el.style.transition = 'none';
  el.style.boxShadow = shadow;
  getComputedStyle(el).boxShadow; // read, so that it is taken without the fade
  el.style.transition = was;
}

export function initPress() {
  let held = null; // the button under the finger
  let last = null; // the one just let go, for the click near its edge

  function release() {
    if (!held) return;
    const { el, twin, anim, down, from, shadow } = held;
    held = null;
    // Once it has gone all the way down (a quick tap), then back.
    anim.finished.then(() => {
      for (const x of [el, twin]) if (x?.isConnected) x.animate([{ scale: from.scale, offset: 0 }], { duration: PRESS.back, easing: PRESS.spring });
      anim.cancel();
      down?.cancel();
    }, () => { /* gone with its button */ }).then(() => { if (shadow) shade(el, ''); });
  }

  function press(e) {
    release();
    last = null;
    if (!e.isPrimary || e.button > 0 || still()) return;
    const btn = e.target.closest?.(PRESSED);
    if (!btn || e.target.closest(OWN) || btn.matches(LEFT) || btn.closest('.pl.go')) return;
    const el = btn, twin = joined(el);
    const css = getComputedStyle(el), rect = el.getBoundingClientRect(), at = twin?.getBoundingClientRect();
    const from = { scale: scaleFor(el.offsetWidth, el.offsetHeight) };
    const shadow = css.boxShadow !== 'none' && !el.style.boxShadow;
    if (shadow) shade(el, shorter(css.boxShadow));
    if (twin) twin.style.transformOrigin = `${rect.left + rect.width / 2 - at.left}px ${rect.top + rect.height / 2 - at.top}px`;
    const go = x => x?.animate({ scale: from.scale }, { duration: PRESS.ms, easing: PRESS.easing, fill: 'forwards' });
    const anim = go(el), down = go(twin);
    held = { btn, el, twin, anim, down, from, shadow, rect, id: e.pointerId, x: e.clientX, y: e.clientY };
  }

  addEventListener('pointerdown', press, { capture: true, passive: true });
  // A drag is not a press (a statistic of the pile, a mouse going away); a scroll sends pointercancel.
  addEventListener('pointermove', e => {
    if (held?.id === e.pointerId && Math.hypot(e.clientX - held.x, e.clientY - held.y) > MOVE) release();
  }, { capture: true, passive: true });
  addEventListener('pointerup', e => {
    if (held?.id !== e.pointerId) return;
    last = { btn: held.btn, rect: held.rect, at: e.timeStamp };
    release();
  }, true);
  addEventListener('pointercancel', e => { if (held?.id === e.pointerId) release(); }, true);
  addEventListener('blur', release);

  // Smaller under the finger, a button touched on its very edge is no longer there when the click is aimed: the click
  // goes to what is around it. Inside the room the button had, it is its own.
  addEventListener('click', e => {
    const l = last;
    last = null;
    if (!l || !e.isTrusted || e.timeStamp - l.at > 700) return;
    const { btn, rect: r } = l;
    if (btn.contains(e.target) || !e.target.contains?.(btn)) return;
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    btn.click();
  }, true);
}
