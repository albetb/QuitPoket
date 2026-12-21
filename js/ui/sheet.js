// Bottom sheets: dragging the handle (.grab) down moves the sheet with the finger; let go far enough down,
// or with a quick flick, and it closes, otherwise it slides back. Locked dialogs (data-locked) do not move.
// Delegated on the document, so it also works for handles drawn later (the sheet before a battle).

const CLOSE_AT = 0.3;   // share of the sheet's height past which letting go closes it
const FLICK = 0.6;      // px/ms downwards that close it whatever the distance
const BACK = 200;       // ms of the slide back or away

let drag = null;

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
    setTimeout(() => { d.close(); reset(d); }, BACK);
  } else {
    set(d, 0, true);
    setTimeout(() => { if (!drag || drag.d !== d) reset(d); }, BACK);
  }
}

export function init() {
  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}
