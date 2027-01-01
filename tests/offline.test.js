// What the app needs is in the app: the service worker keeps files that exist, and nothing is asked of other sites.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const file = p => new URL('../' + p, import.meta.url), text = p => readFileSync(file(p), 'utf8');

test('offline: every file kept by the service worker exists, the font too', () => {
  const app = [...text('sw.js').match(/const APP = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(app.filter(p => !existsSync(file(p))), []);
  const fonts = readdirSync(file('css/')).flatMap(f => [...text('css/' + f).matchAll(/url\(\.\.\/(fonts\/[^)]+)\)/g)].map(m => m[1]));
  assert.ok(fonts.length);
  for (const f of fonts) assert.ok(app.includes(f), f);
});

test('offline: no style, font or script from another site', () => {
  for (const p of ['index.html', ...readdirSync(file('css/')).map(f => 'css/' + f)])
    assert.doesNotMatch(text(p), /(?:href|src)="https?:|url\(['"]?https?:|@import/, p);
});
