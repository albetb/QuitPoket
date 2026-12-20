// Everything that changes the data goes through here, so the pack timer is always charged.
import { state, commit, newId } from './store.js';
import { recount, dayCharge } from './stats.js';
import { tick, newGame, takePack, BASE_H, WELCOME_PACKS, GAME_VERSION } from './packs.js';
import { rollPack, addToCollection, craft as craftCard } from './cards.js';
import { key } from './util.js';

export const ctx = { charge: dayCharge, get media() { return state.cfg.base; } };

const listeners = [];
/** fn(deltaHours): called when a change moved the timer (negative = further away). */
export const onTimerJump = fn => listeners.push(fn);

const total = g => g.earned * BASE_H + g.prog;

/** Recount, bring the timer up to now, no save. The game exists only once settings were saved. */
function sync() {
  recount();
  if (!state.setup.done) return;
  const now = Date.now();
  // Version 1 had placeholder cards: start the collection over with the real ones.
  if (!state.game || state.game.v !== GAME_VERSION) state.game = newGame(now, ctx);
  // TEMPORANEO, per provare la creazione delle carte: 1000 polvere una volta sola per gioco. Da togliere.
  if (!state.game.testDust) { state.game.dust += 1000; state.game.testDust = true; }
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
  const before = state.game ? total(state.game) : null;
  fn();
  update();
  if (before === null || !state.game) return;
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

/** Save the settings. The first save completes the setup and creates the game (welcome packs). */
export function saveCfg(cfg) {
  const first = !state.setup.done;
  change(() => { state.cfg = cfg; state.setup.done = true; });
  return first;
}

export function packsIntroSeen() {
  if (!state.setup.packsIntro) { state.setup.packsIntro = true; commit(); }
}

/** Open one pending pack. Returns [{card, isNew, dust}] or null. */
export function openPack(catalog) {
  update();
  const g = state.game;
  if (!takePack(g)) return null;
  // The last welcome pack hides a top-rarity card in its last slot.
  const guaranteeTop = !g.topGiven && g.opened >= WELCOME_PACKS;
  if (guaranteeTop) g.topGiven = true;
  // The 4th welcome pack holds an Epic card if none has come yet (in its last slot, unless drawn).
  const EPIC = 3;
  const ensure = g.opened === WELCOME_PACKS - 1 && !catalog.some(c => c.rarity === EPIC && g.coll[c.id])
    ? EPIC : null;
  const res = addToCollection(g, rollPack(catalog, Math.random, { guaranteeTop, ensure }));
  for (const r of res) if (r.isNew) g.seen[r.card.id] = 0; // 0 = new, not yet looked at in the album
  update();
  return res;
}

export function craft(card) {
  const ok = craftCard(state.game, card);
  if (ok) update();
  return ok;
}

/** The packs tab has been looked at: no automatic jump to it until a new pack arrives. */
export function packsSeen() {
  const g = state.game;
  if (g && g.lastSeenEarned !== g.earned) { g.lastSeenEarned = g.earned; commit(); }
}

/** A pack arrived since the packs tab was last looked at, and some are waiting. */
export const newPackArrived = () => {
  const g = state.game;
  return !!g && g.earned > (g.lastSeenEarned || 0) && g.earned > g.opened;
};

export function markSeen(id) {
  if (state.game?.seen && id in state.game.seen) { delete state.game.seen[id]; commit(); }
}
