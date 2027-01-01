// The alternative cards and the secret one made with dust, once a collection is finished (sale.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALT, SECRET, cardIndex, craft, craftCost, dustIn, dustRows, otherVersions } from '../js/cards.js';
import { CATALYSTS } from '../js/catalysts.js';
import { saleLevel, offerOn, saleNews, markSale } from '../js/sale.js';

const CAT = JSON.parse(readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8')), by = cardIndex(CAT);
const ALTS = otherVersions(CAT).filter(c => c.ver === ALT);
const all = l => Object.fromEntries(l.map(c => [c.id, 1]));
/** A game with every card and catalyst of the first collection. */
const done = () => ({ coll: all(CAT), alt: {}, dust: {}, duel: { v: 3, decks: [], cats: CATALYSTS.map(c => c.id) } });

test('sale: nothing before every card and every catalyst, then the alternatives, then the secret card', () => {
  const g = done();
  assert.equal(saleLevel(g, CAT, 1, true), ALT);
  const last = g.duel.cats.pop();
  assert.equal(saleLevel(g, CAT, 1, true), 0);
  assert.equal(saleLevel(g, CAT, 1, false), ALT);      // catalysts switched off: not asked for
  g.duel.cats.push(last);
  delete g.coll[5];
  assert.equal(saleLevel(g, CAT, 1, true), 0);
  g.coll[5] = 1;
  g.alt = all(ALTS.slice(1));
  assert.equal(saleLevel(g, CAT, 1, true), ALT);
  g.alt = all(ALTS);
  assert.equal(saleLevel(g, CAT, 1, true), SECRET);
  assert.equal(saleLevel({ coll: {} }, [], 1, true), 0); // no catalogue
});

test('sale: each collection by itself', () => {
  const two = [...CAT, { ...CAT.find(c => c.id === 80), id: 200, set: 2 }, { ...CAT[0], id: 201, set: 2 }];
  const g = done();
  assert.deepEqual([saleLevel(g, two, 1, true), saleLevel(g, two, 2, true)], [ALT, 0]);
  const h = { coll: { 200: 1, 201: 1 }, alt: {}, dust: {} }; // the second finished (it has no catalysts), the first not
  assert.deepEqual([saleLevel(h, two, 1, true), saleLevel(h, two, 2, true)], [0, ALT]);
  assert.equal(offerOn(h, two, two.find(c => c.id === 200), true).id, 1200);
  h.coll[80] = 1;
  assert.equal(offerOn(h, two, two.find(c => c.id === 80), true), null);
  assert.equal(saleNews(h, two, true), 2);
});

test('sale: the button over a card', () => {
  const g = done(), id = c => offerOn(g, CAT, by(c), true)?.id ?? null;
  assert.deepEqual([id(80), id(25), id(CAT.find(c => c.rarity === 0).id)], [1080, 1025, null]);
  g.alt = { 1080: 1 };
  assert.deepEqual([id(80), id(1080)], [null, null]);  // the secret card not yet
  g.alt = all(ALTS);
  assert.deepEqual([id(80), id(1080), id(1025)], [null, 2080, null]);
  g.alt[2080] = 1;
  assert.deepEqual([id(1080), id(2080)], [null, null]);
  delete g.coll[80];
  assert.equal(id(80), 80);                            // a missing card, as always
});

test('sale: the costs, and the purchase', () => {
  assert.deepEqual([craftCost(3, ALT), craftCost(4, ALT), craftCost(4, SECRET)], [1280, 2560, 5120]);
  const g = done();
  g.dust = { 1: 2560 + 5119 };
  assert.equal(craft(g, by(1080)), false);             // not on sale
  assert.equal(craft(g, by(2080), ALT), false);
  assert.equal(craft(g, by(1080), ALT), true);
  assert.deepEqual([g.alt, dustIn(g), g.coll[80]], [{ 1080: 1 }, 5119, 1]);
  assert.equal(craft(g, by(1080), ALT), false);        // once
  assert.equal(craft(g, by(2080), SECRET), false);     // one short
  g.dust[1]++;
  assert.equal(craft(g, by(2080), SECRET), true);
  assert.equal(dustIn(g), 0);
});

test('sale: the dust table says the other versions once they can be made', () => {
  const more = sale => dustRows(done(), CAT, sale).filter(([, v]) => v);
  assert.deepEqual([more(0), more(ALT), more(SECRET)], [[], [[3, ALT], [4, ALT]], [[3, ALT], [4, ALT], [4, SECRET]]]);
});

test('sale: the pop-up once, and never with no alternative card to make', () => {
  const g = done();
  assert.equal(saleNews({ coll: {} }, CAT, true), null);
  assert.equal(saleNews(g, CAT, true), 1);
  markSale(g, 1);
  assert.equal(saleNews(g, CAT, true), null);
  assert.equal(saleNews({ ...done(), alt: all(ALTS) }, CAT, true), null);
});
