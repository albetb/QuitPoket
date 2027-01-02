// The sizes of the texts (css/): only the eight of base.css, --t1 … --t8.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const DIR = new URL('../css/', import.meta.url);
// As large as their object: the "new" dots on the tiny cards of a summary.
const FREE = ['.summary .new-dot', '.summary.five .new-dot'];

test('text sizes: none outside the scale of base.css', () => {
  const wrong = [];
  for (const file of readdirSync(DIR)) {
    const css = readFileSync(new URL(file, DIR), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*{[^}]*}/g, '');
    for (const [, sel, body] of css.matchAll(/([^{}]*){([^{}]*)}/g)) {
      for (const [rule, value] of body.matchAll(/(?<![\w-])font(?:-size)?:([^;]*)/g)) {
        // clamp(), min() and calc() follow the place they are in; a size in cqw or em, the card.
        if (/(^|\s)[\d.]+px/.test(value) && !/(clamp|min|max|calc)\(/.test(value) && !FREE.includes(sel.trim())) wrong.push(`${file} ${sel.trim()} { ${rule} }`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});
