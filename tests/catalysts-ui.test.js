// The screens of the catalysts (js/ui/catalysts.js): the symbols and what the button of the list does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SYMBOLS, actionFor, firstPick, inOrder, changeHTML, listHTML } from '../js/ui/catalysts.js';
import { CATALYSTS, catalystOf, catalystText } from '../js/catalysts.js';
import { CATALYST_SLOTS } from '../js/appsettings.js';

const [a, b, c, d] = CATALYSTS.map(x => x.id);

test('catalysts on screen: a symbol of its own for each', () => {
  assert.deepEqual(Object.keys(SYMBOLS).sort(), CATALYSTS.map(x => x.id).sort());
  assert.equal(new Set(Object.values(SYMBOLS)).size, CATALYSTS.length);
});

test('catalysts on screen: buy, use, remove, or why not', () => {
  const x = catalystOf(a), act = more => actionFor(x, { mine: [], owned: [], dust: 0, ...more });
  assert.equal(act({ dust: x.price }), 'buy');
  assert.equal(act({ dust: x.price - 1 }), 'poor');
  assert.equal(act({ owned: [a] }), 'use');
  assert.equal(act({ owned: [a], mine: [a] }), 'remove');
  assert.equal(CATALYST_SLOTS, 3);
  assert.equal(act({ owned: [a], mine: [b, c, d] }), 'full');
  // With no deck (from the collection) one bought has nothing to do; the others are bought as always.
  assert.equal(act({ owned: [a], mine: null }), 'owned');
  assert.equal(act({ mine: null, dust: x.price }), 'buy');
  assert.equal(act({ mine: null }), 'poor');
  // With the deck full one can still be bought, and one of the deck taken away.
  assert.equal(act({ mine: [b, c, d], dust: x.price }), 'buy');
  assert.equal(act({ owned: [a], mine: [a, b, c] }), 'remove');
});

test('catalysts on screen: the list opens on the place tapped, then on one bought to use, then on one to buy', () => {
  assert.equal(firstPick(b, [b], [a, b]), b);
  assert.equal(firstPick(undefined, [a], [a, c]), c);
  assert.equal(firstPick(undefined, [a], [a]), b);
  const all = CATALYSTS.map(x => x.id);
  assert.equal(firstPick(undefined, all, all), a);
});

test('catalysts on screen: those bought come first, each group by price', () => {
  const all = CATALYSTS.map(x => x.id), ids = owned => inOrder(owned).map(x => x.id);
  assert.deepEqual(ids([]), all);
  assert.deepEqual(ids([d, b]), [b, d, ...all.filter(id => id !== b && id !== d)]);
});

test('catalysts on screen: an arrow only beside a value that changed', () => {
  assert.equal(changeHTML(3, 3), '');
  assert.match(changeHTML(4, 3), /chg up/);
  assert.match(changeHTML(3, 4), /chg down/);
});

test('catalysts on screen: the opponent\'s effects are told as its own, the rules as they are', () => {
  for (const x of CATALYSTS) assert.equal(listHTML([x.id], true).includes(catalystText(x.id)), x.rule, x.id);
});
