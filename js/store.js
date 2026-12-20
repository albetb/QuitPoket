// App state, persisted in localStorage, plus JSON backup.

const LS = 'sig-tracker-v1';
const FORMAT = 'quitpoket-backup';

export const DEFAULT_CFG = { price: 6, perPack: 20, base: 15, start: '' };

export const state = {
  smokes: [],      // [{id, t}] sorted by t
  free: {},        // {'YYYY-MM-DD': 1} smoke-free days
  cfg: { ...DEFAULT_CFG },
  game: null,      // pack/collection state, see packs.js
};

const listeners = [];
export const onChange = fn => listeners.push(fn);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function snapshot() {
  return { smokes: state.smokes, free: state.free, cfg: state.cfg, game: state.game };
}

function assign(o) {
  state.smokes = Array.isArray(o.smokes) ? o.smokes.filter(s => s && typeof s.t === 'number' && s.id) : [];
  state.free = o.free && typeof o.free === 'object' ? o.free : {};
  state.cfg = { ...DEFAULT_CFG, ...(o.cfg || {}) };
  state.game = o.game && typeof o.game === 'object' ? o.game : null;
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

export function exportJSON() {
  return JSON.stringify({ format: FORMAT, version: 1, exported: new Date().toISOString(), ...snapshot() }, null, 1);
}

/** Replace all data with a backup. Throws on a file that is not a backup. */
export function importJSON(text) {
  const o = JSON.parse(text);
  if (!o || (o.format !== FORMAT && !Array.isArray(o.smokes))) throw new Error('File non valido');
  assign(o);
}
