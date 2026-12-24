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
