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

test('offline: every module, style and text of the app is kept by the service worker and asked for at once by the page', () => {
  const app = text('sw.js').match(/const APP = \[([\s\S]*?)\];/)[1], page = text('index.html');
  const list = (dir, ext) => readdirSync(file(dir)).filter(f => f.endsWith(ext)).map(f => dir + f);
  const js = [...list('js/', '.js'), ...list('js/ui/', '.js')], css = list('css/', '.css');
  assert.deepEqual([...js, ...css, ...list('js/vendor/', '.js'), ...list('locales/', '.js')].filter(f => !app.includes(`'${f}'`)), []);
  // main.js is the page's own script; the libraries of js/vendor are loaded only on the QR screen.
  assert.deepEqual(js.filter(f => f !== 'js/main.js' && !page.includes(`<link rel="modulepreload" href="${f}">`)), []);
  for (const f of css) for (const link of ['<link rel="preload" as="style"', '<link rel="stylesheet"']) assert.ok(page.includes(`${link} href="${f}">`), `${link} ${f}`);
});
