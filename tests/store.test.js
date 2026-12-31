// The backup (store.js): data, theme, language and accent colour go out and come back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state, exportJSON, importJSON } from '../js/store.js';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

test('backup: theme, language and accent travel with the data', () => {
  mem.clear();
  mem.set('sig-theme', 'dark'); mem.set('qp-lang', 'es'); mem.set('qp-accent', 'leaf');
  state.smokes = [{ id: 'a', t: 1 }];
  const out = JSON.parse(exportJSON());
  assert.deepEqual(out.prefs, { theme: 'dark', lang: 'es', accent: 'leaf' });
  state.smokes = [];
  const prefs = importJSON(JSON.stringify(out));
  assert.deepEqual(prefs, { theme: 'dark', lang: 'es', accent: 'leaf' });
  assert.equal(state.smokes.length, 1);
});

test('backup: one made before the preferences, or with junk in them, gives none', () => {
  mem.clear();
  assert.deepEqual(JSON.parse(exportJSON()).prefs, {});    // nothing chosen yet: nothing saved
  assert.deepEqual(importJSON(JSON.stringify({ format: 'quitpoket-backup', smokes: [] })), { theme: undefined, lang: undefined, accent: undefined });
  assert.deepEqual(importJSON(JSON.stringify({ smokes: [], prefs: { theme: 3, lang: null, accent: {} } })), { theme: undefined, lang: undefined, accent: undefined });
});

test('backup: the alternative cards travel with it; one from before has none, a wrong count is dropped', () => {
  const game = { v: 9, coll: { 21: 1 }, seen: {} };
  const load = g => { importJSON(JSON.stringify({ format: 'quitpoket-backup', smokes: [], game: g })); return state.game; };
  assert.deepEqual(load(game).alt, {});
  assert.deepEqual(load(game).coll, { 21: 1 });
  assert.deepEqual(load({ ...game, alt: { 1021: 2, 21: 1, 1025: -1, x: 3 } }).alt, { 1021: 2 });
  importJSON(exportJSON());
  assert.deepEqual(state.game.alt, { 1021: 2 });
  assert.deepEqual(load({ ...game, alt: { 2080: 1, 1080: 1 } }).alt, { 1080: 1, 2080: 1 }); // the secret one too
  importJSON(exportJSON());
  assert.deepEqual(state.game.alt, { 1080: 1, 2080: 1 });
  assert.equal(load(null), null);
});
