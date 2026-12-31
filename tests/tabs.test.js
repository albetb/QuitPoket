import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOVES } from '../js/ui/tabs.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const icons = new Map([...html.matchAll(/<a href="#\w*" data-v="(\w+)"[^>]*>(.*?)<span data-i18n/g)].map(m => [m[1], m[2]]));

test('tabs: every icon has its movement, and the parts it moves are drawn', () => {
  assert.deepEqual([...icons.keys()].sort(), Object.keys(MOVES).sort());
  for (const [v, { parts }] of Object.entries(MOVES)) {
    for (const { part } of parts) if (part) assert.ok(icons.get(v).includes(`data-p="${part}"`), `${v}: ${part}`);
  }
});

test('tabs: a movement ends where it began, at rest', () => {
  for (const { parts } of Object.values(MOVES)) for (const { frames } of parts) {
    assert.equal(frames[0].offset, 0);
    assert.equal(frames.at(-1).offset, 1);
    assert.equal(frames[0].transform, frames.at(-1).transform);
    assert.ok(/^(scale\(1\)|(translate\(0%,0%\) )?rotate\(0deg\))$/.test(frames[0].transform));
  }
});
