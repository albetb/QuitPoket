// Money and its currency (util.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtMoney, guessCurrency, CURRENCIES } from '../js/util.js';

test('each currency has its symbol in its place; an unknown one is the euro', () => {
  assert.equal(fmtMoney(5.5, 'eur'), '€5,50');
  assert.equal(fmtMoney(5.5, 'dollar'), '$5,50');
  assert.equal(fmtMoney(5.5, 'gbp'), '£5,50');
  assert.equal(fmtMoney(123, 'chf', 0), 'CHF\u00a0123');
  for (const c of [undefined, 'xyz', 'toString']) assert.equal(fmtMoney(5.5, c), '€5,50');
});

test('the currency proposed at the first run follows the phone\'s region', () => {
  const want = { 'it-IT': 'eur', it: 'eur', en: 'eur', 'en-GB': 'gbp', 'en-US': 'dollar', 'es-MX': 'dollar', 'it-CH': 'chf', 'es-419': 'eur', 'zh-Hant-TW': 'eur', '': 'eur' };
  for (const [l, c] of Object.entries(want)) { assert.equal(guessCurrency(l), c, l); assert.ok(CURRENCIES[c]); }
});
