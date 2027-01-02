import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formulaHTML } from '../js/ui/card.js';

test('formulas: every small digit is a plain one of the app\'s font, and nothing else changes', () => {
  assert.equal(formulaHTML('²³⁵U'), '<span class="f-up">235</span>U');
  assert.equal(formulaHTML('C₁₀H₁₄N₂'), 'C<span class="f-down">10</span>H<span class="f-down">14</span>N<span class="f-down">2</span>');
  const json = JSON.parse(readFileSync(new URL('../data/sostanze.json', import.meta.url)));
  for (const c of Array.isArray(json) ? json : json.cards) assert.doesNotMatch(formulaHTML(c.formula), /[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]/, c.name);
});
