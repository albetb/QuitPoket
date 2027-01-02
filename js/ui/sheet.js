// Bottom sheets: dragging the handle (.grab) down moves the sheet with the finger; let go far enough down,
// or with a quick flick, and it closes, otherwise it slides back. Locked dialogs (data-locked) do not move.
// Delegated on the document, so it also works for handles drawn later (the sheet before a battle).
//
// Closing, every dialog goes away as it came (a sheet slides down off the screen, a pop-up shrinks and fades, a
// full-screen one fades) instead of vanishing: dialog.close() is wrapped once here, so every close() in the app
// animates. While it goes, the dialog has data-closing, takes no taps or keys (deaf()) and does not count as open (.open is false and
// showModal() on it keeps it); it is really closed, and its "close" event fires, at the end. Esc and the phone's
// back gesture (the "cancel" event, when nobody else stops it) go the same way.
//
// A pop-up that waits for its button (data-locked, not full screen: the full-screen ones answer Esc by themselves) is
// closed only by it: Esc and "back" do nothing. `closedby="none"` says so to the browser; where it is not known, the
// browser closes a dialog at the second Esc or "back" whatever the page says, and it is put back at once.
//
// A full-screen dialog (a battle, the deck editor, crafting) covers the page: once it is up, the page under it is
// neither drawn nor animated (html.covered, base.css) until it starts going away. Under a battle the page went on
// being drawn, blurred by the veil, and its packs went on rocking, at every frame of the battle.
//
// A sheet or a pop-up too tall for the screen has .scrolls, for the strips that fade its edges (base.css).

const CLOSE_AT = 0.3;   // share of the sheet's height past which letting go closes it
const FLICK = 0.6;      // px/ms downwards that close it whatever the distance
const BACK = 200;       // ms of the slide back or away

let drag = null;

const OUT = 260;                               // ms of the way out
const EASE = 'cubic-bezier(.4,0,.85,.4)';      // speeding up evenly: the opening's curve the other way
const proto = HTMLDialogElement.prototype;
const nativeClose = proto.close, nativeShow = proto.showModal;
const openProp = Object.getOwnPropertyDescriptor(proto, 'open');
const going = new WeakMap();                    // dialog -> { anims, timer }

const IN = 280;                                // ms of a full-screen dialog's way in (packs.css fadein), and a little more
const risen = new WeakSet();                   // full-screen dialogs that are up
const rising = new WeakMap();                  // full-screen dialog -> the timer of its way in
const unseen = new Set();                       // what is to be done once the page cannot be seen (whenCovered)
/** html.covered while a full-screen dialog is up and not on its way out. */
function cover() {
  const on = [...document.querySelectorAll('dialog.full[open]')].some(d => risen.has(d) && !going.has(d));
  document.documentElement.classList.toggle('covered', on);
  if (!on) return;
  const todo = [...unseen];
  unseen.clear();
  for (const fn of todo) fn();
}
/** Call fn once, as soon as a full-screen dialog covers the page (one on its way in lets it be seen): to put the page in order unseen. */
export const whenCovered = fn => unseen.add(fn);
/** A full-screen dialog is up once its way in is over (at once with reduced motion); `false`: it starts going. */
function rise(d, on = true) {
  if (!d.classList.contains('full')) return;
  clearTimeout(rising.get(d));
  if (!on) { risen.delete(d); return cover(); }
  const now = matchMedia('(prefers-reduced-motion: reduce)').matches;
  rising.set(d, setTimeout(() => { if (openProp.get.call(d) && !going.has(d)) { risen.add(d); cover(); } }, now ? 0 : IN));
}

function stopGoing(d) {
  const g = going.get(d);
  if (!g) return;
  clearTimeout(g.timer);
  for (const a of g.anims) a.cancel();
  delete d.dataset.closing;
  going.delete(d);
}
const must = d => !!d.dataset.locked && !d.classList.contains('full'); // waits for its button
const told = new WeakSet();                    // dialogs closed by the app, whose "close" event is on its way
/** Closed at once, without the way out (the sheet dragged away has already gone). */
export function closeNow(d, v) { stopGoing(d); if (openProp.get.call(d)) told.add(d); rise(d, false); nativeClose.call(d, v); }

/** A dialog on its way out takes no taps nor keys. Not with `inert`: it is inherited, so setting it restyled every
 *  element of the dialog (the 111 cards of the deck editor) before the way out could start. Releases go through:
 *  who was carrying something must be able to let it go. */
function deaf(e) {
  if (!e.isTrusted || !e.target.closest?.('dialog[data-closing]')) return;
  e.stopImmediatePropagation();
  if (e.cancelable) e.preventDefault();
}

function away(d) {
  if (d.classList.contains('full')) return [{ opacity: 1 }, { opacity: 0 }];
  if (d.classList.contains('pop') || matchMedia('(min-width:640px)').matches) return [{ transform: 'none', opacity: 1 }, { transform: 'scale(.92)', opacity: 0 }];
  return [{ transform: 'none' }, { transform: 'translateY(100%)' }];
}

function close(v) {
  if (!openProp.get.call(this) || going.has(this)) return;
  rise(this, false);
  if (document.hidden || !this.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return closeNow(this, v);
  const opt = { duration: OUT, easing: EASE, fill: 'forwards' };
  const anims = [this.animate(away(this), opt)];
  try { anims.push(this.animate([{ opacity: 1 }, { opacity: 0 }], { ...opt, pseudoElement: '::backdrop' })); } catch { /* no veil animation here */ }
  this.dataset.closing = '';
  // As inert did: a field being typed in is left, and the keyboard goes down.
  if (this.contains(document.activeElement)) document.activeElement.blur();
  // A timer and not the animation's end: it may never run (hidden tab, headless browser).
  going.set(this, { anims, timer: setTimeout(() => closeNow(this, v), OUT) });
}
function showModal() {
  if (going.has(this)) { stopGoing(this); return rise(this); } // opened again on its way out: it stays
  if (must(this)) this.setAttribute('closedby', 'none'); else this.removeAttribute('closedby');
  nativeShow.call(this);
  // showModal() gives the focus to the first button, which then shows its ring (B2): the title takes it, if it comes
  // before every control, else the dialog itself, so that Tab still starts from the first control. No ring on either
  // (base.css).
  const top = this.querySelector('h3, button, input, select, a[href]');
  const first = top?.matches('h3') && top.getClientRects().length ? top : this;
  if (!first.hasAttribute('tabindex')) first.tabIndex = -1;
  first.focus({ preventScroll: true });
  rise(this);
}

/** .scrolls on the dialogs that scroll. Told by the browser once they are laid out, before they are drawn: reading their
 *  height here costs no layout. Their own size is enough: what is in a dialog can only outgrow it once it is as tall as it may be. */
const tall = globalThis.ResizeObserver && new ResizeObserver(list => {
  const now = list.map(({ target: d }) => [d, d.clientHeight, d.scrollHeight]);
  for (const [d, h, all] of now) if (h && d.classList.contains('scrolls') !== all > h + 1) d.classList.toggle('scrolls', all > h + 1);
});

function set(d, dy, anim) {
  d.style.transition = anim ? `transform ${BACK}ms ease-out` : 'none';
  d.style.transform = dy ? `translateY(${dy}px)` : '';
  d.style.setProperty('--drag', Math.min(1, dy / d.offsetHeight).toFixed(3));
}

function reset(d) {
  d.style.transition = d.style.transform = '';
  d.style.removeProperty('--drag');
}

function down(e) {
  const g = e.target.closest?.('.grab'), d = g?.closest('dialog');
  if (!d?.open || d.dataset.locked || e.button > 0 || drag) return;
  e.preventDefault();
  g.setPointerCapture(e.pointerId);
  drag = { d, g, id: e.pointerId, y0: e.clientY, dy: 0, t: e.timeStamp, v: 0 };
}

function move(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const dy = Math.max(0, e.clientY - drag.y0), dt = e.timeStamp - drag.t;
  if (dt > 0) drag.v = (dy - drag.dy) / dt;
  drag.dy = dy; drag.t = e.timeStamp;
  set(drag.d, dy, false);
}

function up(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { d, dy, v } = drag, cancel = e.type === 'pointercancel';
  drag = null;
  if (!cancel && dy > 0 && (dy > d.offsetHeight * CLOSE_AT || v > FLICK)) {
    set(d, d.offsetHeight + 24, true);
    // A timer and not transitionend: the transition may never run (hidden tab, headless browser).
    setTimeout(() => { closeNow(d); reset(d); }, BACK);
  } else {
    set(d, 0, true);
    setTimeout(() => { if (!drag || drag.d !== d) reset(d); }, BACK);
  }
}

export function init() {
  proto.close = close;
  proto.showModal = showModal;
  Object.defineProperty(proto, 'open', { ...openProp, get() { return openProp.get.call(this) && !going.has(this); } });
  // Esc, the back gesture: after the dialog's own listeners (added now, on the dialog, they run last).
  document.addEventListener('cancel', e => {
    const d = e.target;
    if (!(d instanceof HTMLDialogElement)) return;
    if (must(d)) return e.preventDefault();
    d.addEventListener('cancel', ev => { if (!ev.defaultPrevented) { ev.preventDefault(); d.close(); } }, { once: true });
  }, true);
  document.addEventListener('close', e => {
    const d = e.target;
    if (!(d instanceof HTMLDialogElement) || told.delete(d) || !must(d)) return;
    e.stopImmediatePropagation();
    d.showModal();
  }, true);
  for (const d of document.querySelectorAll('dialog:not(.full)')) tall?.observe(d);
  for (const k of ['pointerdown', 'mousedown', 'click', 'keydown']) window.addEventListener(k, deaf, true);
  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}
