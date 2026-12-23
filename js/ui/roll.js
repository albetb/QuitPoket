// Numbers that roll to their new value (savings, week's average, time to the next pack and its bar).
// They share one clock: whatever changes rolls together and ends at the same time. Pressed many times in a row the
// times don't add up: each change starts from what is shown and lasts only a little longer than what was left,
// never more than ROLL_MAX.
import { still } from './drag.js';

const ROLL_MS = 450, ROLL_MORE = 120, ROLL_MAX = 900;
const ease = p => 1 - (1 - p) * (1 - p);

// key -> { shown, from, to, paint(v, last), text(v) }
const items = new Map();
let wave = null, raf = 0, fresh = false;

/** The value shown now for `key` (undefined before its first drawing). */
export const shownOf = k => items.get(k)?.shown;

/** Forget `key`: its next value is drawn straight away (e.g. the timer paused, shown as text). */
export const stop = k => { items.delete(k); };

/** Roll `key` to `to`, drawing every frame with paint(value, last). With `text`, a change that would not show
 *  (same text) is not animated. The first value, a hidden page and "reduce motion" go straight to the value. */
export function roll(k, to, paint, text) {
  const it = items.get(k);
  if (!it || document.hidden || still()) {
    items.set(k, { shown: to, from: to, to, paint, text });
    paint(to, true);
    return;
  }
  it.paint = paint; it.text = text;
  const moving = wave && it.shown !== it.to;
  if (!moving && (to === it.shown || (text && text(to) === text(it.shown)))) {
    it.shown = it.from = it.to = to; paint(to, true); return;
  }
  if (moving && to === it.to) return;
  restart();
  it.from = it.shown; it.to = to;
}

/** A new wave for everything that changes in this task: the ones still rolling go on from where they are. */
function restart() {
  if (fresh) return;
  fresh = true; queueMicrotask(() => { fresh = false; });
  const now = performance.now();
  const left = wave ? Math.max(0, wave.t0 + wave.dur - now) : 0;
  const dur = wave ? Math.min(ROLL_MAX, Math.max(ROLL_MS, left + ROLL_MORE)) : ROLL_MS;
  for (const it of items.values()) it.from = it.shown;
  wave = { t0: now, dur };
  if (!raf) raf = requestAnimationFrame(step);
}

function step(ts) {
  const p = Math.min(1, Math.max(0, (ts - wave.t0) / wave.dur)), e = ease(p);
  for (const it of items.values()) {
    if (it.from === it.to && it.shown === it.to) continue;
    it.shown = p < 1 ? it.from + (it.to - it.from) * e : it.to;
    if (p >= 1) it.from = it.to;
    it.paint(it.shown, p >= 1);
  }
  if (p < 1) raf = requestAnimationFrame(step);
  else { raf = 0; wave = null; }
}
