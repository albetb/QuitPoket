// App state, persisted in localStorage, plus JSON backup.
import { DEFAULT_CFG } from './appsettings.js';
import { cleanAlt, cleanDust } from './cards.js';

const LS = 'sig-tracker-v1';
const FORMAT = 'quitpoket-backup';
// Preferences kept outside the state (read before the app starts), but saved in the backup too.
const PREFS = { theme: 'sig-theme', lang: 'qp-lang', accent: 'qp-accent' };
// The game between two phones being played (pvp.js): kept apart, not in the state nor in the backup.
const PVP = 'qp-pvp';

export const state = {
  smokes: [],      // [{id, t}] sorted by t
  free: {},        // {'YYYY-MM-DD': 1} smoke-free days
  cfg: { ...DEFAULT_CFG },
  game: null,      // pack/collection state, see packs.js
  setup: { done: false, packsIntro: false }, // first settings saved / packs tab explained
};

const listeners = [];
export const onChange = fn => listeners.push(fn);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function snapshot() {
  return { smokes: state.smokes, free: state.free, cfg: state.cfg, game: state.game, setup: state.setup };
}

function assign(o) {
  state.smokes = Array.isArray(o.smokes) ? o.smokes.filter(s => s && typeof s.t === 'number' && s.id) : [];
  state.free = o.free && typeof o.free === 'object' ? o.free : {};
  state.cfg = { ...DEFAULT_CFG, ...(o.cfg || {}) };
  state.game = o.game && typeof o.game === 'object' ? o.game : null;
  if (state.game) { cleanAlt(state.game); cleanDust(state.game); } // none in a game saved before the alternative cards; dust all in one
  // Data saved before onboarding existed already had a game: treat it as set up.
  state.setup = o.setup && typeof o.setup === 'object' ? { done: !!o.setup.done, packsIntro: !!o.setup.packsIntro }
    : { done: !!state.game, packsIntro: !!state.game };
  state.smokes.sort((a, b) => a.t - b.t);
}

export function load() {
  try {
    const o = JSON.parse(localStorage.getItem(LS) || 'null');
    if (o) assign(o);
  } catch (e) { /* corrupted or unavailable: start empty */ }
}

export function save() {
  try { localStorage.setItem(LS, JSON.stringify(snapshot())); } catch (e) { /* quota or private mode */ }
}

/** Save and notify every listener (re-render). */
export function commit() {
  state.smokes.sort((a, b) => a.t - b.t);
  save();
  for (const fn of listeners) fn();
}

/** Delete every piece of the user's data from this device. */
export function wipe() {
  try { for (const k of [LS, PVP, ...Object.values(PREFS)]) localStorage.removeItem(k); } catch (e) { /* ignore */ }
  assign({});
}

/** Theme, language and accent as saved on this device: { theme, lang, accent }, a missing one left out. */
function readPrefs() {
  const p = {};
  try { for (const [k, ls] of Object.entries(PREFS)) { const v = localStorage.getItem(ls); if (v) p[k] = v; } }
  catch (e) { /* unavailable */ }
  return p;
}

export function exportJSON() {
  return JSON.stringify({ format: FORMAT, version: 1, exported: new Date().toISOString(), ...snapshot(), prefs: readPrefs() }, null, 1);
}

/**
 * Replace all data with a backup. Throws on a file that is not a backup.
 * Returns the backup's preferences ({ theme, lang, accent }, undefined where the backup has none, as those made
 * before them): the caller checks and applies them.
 */
export function importJSON(text) {
  const o = JSON.parse(text);
  if (!o || (o.format !== FORMAT && !Array.isArray(o.smokes))) throw new Error('File non valido');
  assign(o);
  const p = o.prefs && typeof o.prefs === 'object' ? o.prefs : {};
  return Object.fromEntries(Object.keys(PREFS).map(k => [k, typeof p[k] === 'string' ? p[k] : undefined]));
}

/** The game between two phones saved on this one (it survives a reload), or null. */
export function loadPvp() {
  try { return JSON.parse(localStorage.getItem(PVP) || 'null'); } catch (e) { return null; }
}

/** Save it after every move; null deletes it. */
export function savePvp(m) {
  try { if (m) localStorage.setItem(PVP, JSON.stringify(m)); else localStorage.removeItem(PVP); } catch (e) { /* quota or private mode */ }
}
