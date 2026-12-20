// Everything that changes the data goes through here, so the pack timer is always charged.
import { state, commit, newId } from './store.js';
import { recount, dayCharge } from './stats.js';
import { tick, newGame, takePack, BASE_H } from './packs.js';
import { rollPack, addToCollection, craft as craftCard } from './cards.js';
import { key } from './util.js';

export const ctx = { charge: dayCharge, get media() { return state.cfg.base; } };

const listeners = [];
/** fn(deltaHours): called when a change moved the timer (negative = further away). */
export const onTimerJump = fn => listeners.push(fn);

const total = g => g.earned * BASE_H + g.prog;

/** Recount, bring the timer up to now (creating the game on first run), no save. */
function sync() {
  recount();
  const now = Date.now();
  if (!state.game) state.game = newGame(now, ctx);
  tick(state.game, now, ctx);
}

/** Bring everything up to date, save and re-render. */
export function update() {
  sync();
  commit();
}

/** Apply a change to the data and report how much it moved the timer. */
function change(fn) {
  sync();                              // time passing alone is not a "jump"
  const before = total(state.game);
  fn();
  update();
  const jump = total(state.game) - before;
  if (Math.abs(jump) > 1e-6) for (const f of listeners) f(jump);
}

export function addSmoke(t) {
  change(() => {
    state.smokes.push({ id: newId(), t });
    delete state.free[key(t)];
  });
}

export function delSmoke(id) {
  change(() => { state.smokes = state.smokes.filter(s => s.id !== id); });
}

export function setFree(k, on) {
  change(() => { if (on) state.free[k] = 1; else delete state.free[k]; });
}

export function saveCfg(cfg) {
  change(() => { state.cfg = cfg; });
}

/** Open one pending pack. Returns [{card, isNew, dust}] or null. */
export function openPack(catalog) {
  update();
  const g = state.game;
  if (!takePack(g)) return null;
  const res = addToCollection(g, rollPack(catalog));
  g.seen = g.seen || {};
  for (const r of res) if (r.isNew) g.seen[r.card.id] = 0; // 0 = new, not yet looked at in the album
  update();
  return res;
}

export function craft(card) {
  const ok = craftCard(state.game, card);
  if (ok) update();
  return ok;
}

export function markSeen(id) {
  if (state.game?.seen && id in state.game.seen) { delete state.game.seen[id]; commit(); }
}
