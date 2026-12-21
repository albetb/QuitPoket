// The backup (store.js): data, theme and language go out and come back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state, exportJSON, importJSON } from '../js/store.js';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

test('backup: theme and language travel with the data', () => {
  mem.clear();
  mem.set('sig-theme', 'dark'); mem.set('qp-lang', 'es');
  state.smokes = [{ id: 'a', t: 1 }];
  const out = JSON.parse(exportJSON());
  assert.deepEqual(out.prefs, { theme: 'dark', lang: 'es' });
  state.smokes = [];
  const prefs = importJSON(JSON.stringify(out));
  assert.deepEqual(prefs, { theme: 'dark', lang: 'es' });
  assert.equal(state.smokes.length, 1);
});

test('backup: one made before the preferences, or with junk in them, gives none', () => {
  mem.clear();
  assert.deepEqual(JSON.parse(exportJSON()).prefs, {});    // nothing chosen yet: nothing saved
  assert.deepEqual(importJSON(JSON.stringify({ format: 'quitpoket-backup', smokes: [] })), { theme: undefined, lang: undefined });
  assert.deepEqual(importJSON(JSON.stringify({ smokes: [], prefs: { theme: 3, lang: null } })), { theme: undefined, lang: undefined });
});
