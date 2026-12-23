import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rng, winOdds } from '../js/battle.js';
import { newHand, playHand, cpuAttack, cpuDefend, cardsOf, total } from '../js/hand.js';
import { HAND_TURNS, HAND_SIZE, HAND_DECK } from '../js/appsettings.js';
import { ENEMIES, BOSSES, HAND_ENEMIES, HAND_BOSSES } from '../js/enemies.js';
import { rate, PLAYERS as players } from '../tools/sim-hand.mjs';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const byId = id => catalog.find(c => c.id === id);
const odds = winOdds(catalog);
// Tiny made-up cards: card(id, cancer, lungs, heart) for hand-written games.
const zero = { cancer: 0, lungs: 0, heart: 0, repro: 0, addict: 0 };
const card = (id, cancer = 0, lungs = 0, heart = 0) => ({ id, stats: { ...zero, cancer, lungs, heart } });
const fake = list => { const m = new Map(list.map(c => [c.id, c])); return id => m.get(id); };
// A game with the given decks and hands (no shuffle, no draw).
const fixed = (p, e, hp, he, att = 'p') => ({ p: [...p], e: [...e], hand: { p: [...hp], e: [...he] }, pot: [], turn: 0, att, over: null });

// Both sides played by the computer, the player 'smart'.
function play(p, e, ai, seed) {
  const r = rng(seed), h = newHand(p, e, r), log = [];
  while (!h.over) {
    const me = h.att === 'p', aai = me ? 'smart' : ai, dai = me ? ai : 'smart';
    const { a, stat } = cpuAttack(h.hand[h.att], aai, r, odds, byId);
    const d = cpuDefend(h.hand[me ? 'e' : 'p'], stat, byId(a).stats[stat] || 0, dai, r, byId);
    log.push(playHand(h, { a, stat, d }, byId).win);
  }
  return { h, log };
}
const P8 = [1, 7, 21, 29, 31, 55, 56, 9], E8 = [11, 13, 104, 25, 10, 35, 52, 62];

test('hand: same decks, seed and choices give the same game', () => {
  assert.deepEqual(play(P8, E8, 'smart', 42), play(P8, E8, 'smart', 42));
  assert.notDeepEqual(play(P8, E8, 'rand', 42).log, play(P8, E8, 'rand', 43).log);
});

test('hand: each side starts with a full hand from the top of its shuffled deck', () => {
  const h = newHand(P8, E8, rng(1));
  assert.equal(h.hand.p.length, HAND_SIZE);
  assert.equal(h.p.length, HAND_DECK - HAND_SIZE);
  assert.deepEqual([...h.hand.p, ...h.p].sort((a, b) => a - b), [...P8].sort((a, b) => a - b));
  assert.equal(h.att, 'p');
  assert.equal(cardsOf(h, 'e'), HAND_DECK);
});

test('hand: the higher value wins both cards, its own first, attacks next; both draw back to the hand size', () => {
  const by = fake([card(1, 5), card(2, 1), card(3), card(4), card(5), card(6), card(7), card(8)]);
  const h = fixed([7], [8], [1, 3, 5], [2, 4, 6]);
  const r = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.equal(r.win, 'p');
  assert.deepEqual([r.pv, r.ev, r.p.id, r.e.id], [5, 1, 1, 2]);
  assert.deepEqual(h.p, [1, 2]);
  assert.deepEqual(h.hand.p, [3, 5, 7]);
  assert.deepEqual(h.hand.e, [4, 6, 8]);
  assert.equal(h.att, 'p');
  assert.equal(h.turn, 1);
});

test('hand: a tie goes to the pot and passes the attack; the next winner takes it all, its own first', () => {
  const by = fake([card(1, 3), card(2, 3), card(3, 0, 2), card(4, 0, 5), card(5), card(6), card(7), card(8)]);
  const h = fixed([7], [8], [1, 3, 5], [2, 4, 6]);
  const tie = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([tie.win, tie.pot], [null, 0]);
  assert.deepEqual(h.pot, [[1, 2]]);
  assert.deepEqual([h.p, h.e], [[], []]); // both drew their last card
  assert.equal(h.att, 'e');
  // Now the enemy attacks, and wins: the results are still told from the player's side.
  const r = playHand(h, { a: 4, stat: 'lungs', d: 3 }, by);
  assert.deepEqual([r.att, r.win, r.pv, r.ev, r.p.id, r.e.id, r.pot], ['e', 'e', 2, 5, 3, 4, 2]);
  // Its card, the other, then the pot (its own first) went to the bottom of its empty deck; it drew the first back.
  assert.deepEqual([h.hand.e, h.e], [[6, 8, 4], [3, 2, 1]]);
  assert.deepEqual(h.pot, []);
  assert.equal(h.att, 'e');
});

test('hand: a tie with every card in the pot gives each side its cards back', () => {
  const by = fake([card(1, 3), card(2, 3)]);
  const h = fixed([], [], [1], [2]);
  playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([h.hand.p, h.hand.e, h.pot, h.over], [[1], [2], [], null]);
});

test('hand: a card with every statistic at 0 only attacks on cancer: it loses, or ties a 0', () => {
  const by = fake([card(1), card(2, 1), card(3), card(4)]);
  const h = fixed([], [], [1, 3], [2, 4]);
  assert.throws(() => playHand(h, { a: 1, stat: 'lungs', d: 2 }, by));
  assert.equal(playHand(h, { a: 1, stat: 'cancer', d: 2 }, by).win, 'e');
  const g = fixed([], [], [1, 3], [2, 4]);
  assert.equal(playHand(g, { a: 1, stat: 'cancer', d: 4 }, by).win, null);
});

test('hand: only cards in hand can be played', () => {
  const by = fake([card(1, 1), card(2), card(3), card(4)]);
  const h = fixed([3], [4], [1], [2]);
  assert.throws(() => playHand(h, { a: 3, stat: 'cancer', d: 2 }, by));
  assert.throws(() => playHand(h, { a: 1, stat: 'cancer', d: 4 }, by));
});

test('hand: with an empty deck a side plays the cards left in hand; taking every card ends the game', () => {
  const by = fake([card(1, 5), card(2, 1), card(3, 5), card(4, 1)]);
  const h = fixed([], [], [1, 3], [2, 4]);
  playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual(h.hand.p, [3, 1, 2]);
  assert.deepEqual(h.hand.e, [4]);
  assert.equal(cardsOf(h, 'e'), 1);
  assert.equal(h.over, null);
  playHand(h, { a: 3, stat: 'cancer', d: 4 }, by);
  assert.equal(h.over, 'p');
});

test(`hand: after ${HAND_TURNS} turns more cards in all wins; with as many, the next turn`, () => {
  const by = fake(Array.from({ length: 17 }, (_, i) => card(i + 1, i < 8 ? 2 : 1)));
  const h = fixed([4, 5, 6, 7, 8], [12, 13, 14, 15, 16], [1, 2, 3], [9, 10, 11]);
  h.turn = HAND_TURNS - 1;
  playHand(h, { a: 1, stat: 'cancer', d: 9 }, by);
  assert.deepEqual([cardsOf(h, 'p'), cardsOf(h, 'e')], [9, 7]);
  assert.equal(h.over, 'p');
  // As many cards after the last turn: one more.
  const k = fixed([4, 5, 6, 7], [12, 13, 14, 15, 16, 17], [1, 2, 3], [9, 10, 11], 'e');
  k.turn = HAND_TURNS - 1;
  playHand(k, { a: 9, stat: 'cancer', d: 1 }, by); // the player defends and wins: 8 cards each
  assert.deepEqual([cardsOf(k, 'p'), cardsOf(k, 'e')], [8, 8]);
  assert.equal(k.over, null);
  playHand(k, { a: 2, stat: 'cancer', d: 10 }, by);
  assert.equal(k.over, 'p');
});

test('hand: every game ends, and no card is lost', () => {
  for (let s = 0; s < 60; s++) {
    const { h } = play(P8, E8, ['rand', 'high', 'smart'][s % 3], s);
    assert.ok(h.over && h.turn <= HAND_TURNS * 4, `${s}: ${h.turn}`);
    assert.equal(cardsOf(h, 'p') + cardsOf(h, 'e') + h.pot.length * 2, 16);
  }
});

test(`hand: a tie at turn ${HAND_TURNS} with as many cards goes on to the next won turn`, () => {
  const by = fake([card(1, 2), card(2, 2), card(3, 1), card(4, 3), card(5), card(6)]);
  const h = fixed([5], [6], [1, 3], [2, 4]);
  h.turn = HAND_TURNS - 1;
  playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.equal(h.over, null);
  assert.equal(h.att, 'e');
  playHand(h, { a: 4, stat: 'cancer', d: 3 }, by);
  assert.equal(h.over, 'e');
});

test('hand: the computer attacks at random, with its highest pair, or the pair hardest to beat', () => {
  // Cobalt (38): cancer 4, heart 3 (heart 3 beats far more cards); Benzene (11) and a weak card.
  const ids = [38, 66, 95];
  assert.deepEqual(cpuAttack(ids, 'high', rng(1), odds, byId), { a: 38, stat: 'cancer' });
  assert.deepEqual(cpuAttack(ids, 'smart', rng(1), odds, byId), { a: 38, stat: 'heart' });
  const seen = new Set(Array.from({ length: 80 }, (_, i) => cpuAttack(ids, 'rand', rng(i), odds, byId).a));
  assert.deepEqual([...seen].sort((a, b) => a - b), [...ids].sort((a, b) => a - b));
  // Two equal pairs: the card with the lower total is risked.
  const by = fake([card(1, 4, 0, 3), card(2, 4)]);
  assert.equal(cpuAttack([1, 2], 'high', rng(1), odds, by).a, 2);
});

test('hand: the computer defends at random, with its highest value, or with the cheapest card that beats or ties', () => {
  const by = fake([card(1, 2, 5), card(2, 2), card(3, 0, 1), card(4, 4, 0, 1)]);
  assert.equal(cpuDefend([1, 2, 3, 4], 'cancer', 1, 'high', rng(1), by), 4);
  assert.equal(cpuDefend([1, 2, 3, 4], 'cancer', 1, 'smart', rng(1), by), 2); // 2 is enough, and costs least
  assert.equal(cpuDefend([1, 2, 3, 4], 'cancer', 4, 'smart', rng(1), by), 4); // none beats it: a tie
  assert.equal(cpuDefend([1, 2, 3], 'cancer', 5, 'smart', rng(1), by), 3);    // none can: the cheapest
  const by2 = fake([card(1, 4, 1), card(2, 3)]);
  assert.equal(cpuDefend([1, 2], 'cancer', 3, 'smart', rng(1), by2), 1);      // beating it before a cheaper tie
  const seen = new Set(Array.from({ length: 60 }, (_, i) => cpuDefend([1, 2, 3], 'cancer', 1, 'rand', rng(i), by)));
  assert.equal(seen.size, 3);
  assert.equal(total(by(1)), 7);
});

test('hand enemies: the same enemies and strategies, each with 8 of its own cards; the bosses 3 Legendary, 5 Epic or Rare', () => {
  assert.deepEqual(HAND_ENEMIES.map(en => [en.id, en.ai]), ENEMIES.map(en => [en.id, en.ai]));
  assert.deepEqual(HAND_BOSSES.map(en => en.id), BOSSES.map(en => en.id));
  const full = new Map([...ENEMIES, ...BOSSES].map(en => [en.id, en.cards]));
  for (const en of [...HAND_ENEMIES, ...HAND_BOSSES]) {
    assert.equal(new Set(en.cards).size, HAND_DECK, en.id);
    assert.ok(en.cards.every(id => full.get(en.id).includes(id)), en.id);
  }
  for (const bo of HAND_BOSSES) {
    const n = r => bo.cards.filter(id => byId(id).rarity === r).length;
    assert.deepEqual([n(4), n(3) + n(2)], [3, 5], bo.id);
  }
});

test('hand enemies: the battles get harder in order, the bosses are the hardest', () => {
  // The player's winning rate, on average over three decks (tools/sim-hand.mjs: the 8 best Commons and Uncommons, up
  // to the Rares, of the game), never rises from one battle to the next by more than a few points.
  const avg = en => ['uncommon', 'rare', 'all'].reduce((s, k) => s + rate(players[k], en.cards, en.ai, 150), 0) / 3;
  const rates = HAND_ENEMIES.map(avg);
  for (let i = 1; i < rates.length; i++) assert.ok(rates[i] <= rates[i - 1] + 0.05, HAND_ENEMIES[i].id + ' ' + rates.map(r => r.toFixed(2)).join());
  for (const bo of HAND_BOSSES) assert.ok(avg(bo) <= rates.at(-1) + 0.05, bo.id);
  assert.ok(rates[0] > 0.9);
});

test('hand on screen: the cards side by side, centred, the same size with fewer; the gap goes nearest the finger', async () => {
  const { places, cardWidth, insertAt } = await import('../js/ui/hand.js');
  const room = { x: 200, y: 100, w: 360, h: 200 };
  const w = cardWidth(room, 3);
  assert.ok(w <= (360 - 20) / 3 && w <= 200 * 5 / 7);
  const three = places(3, room, w), one = places(1, room, w);
  assert.equal(three[1].x, 200);
  assert.equal(one[0].x, 200);
  assert.ok(three[1].x - three[0].x >= w); // no overlap
  assert.equal(insertAt(2, room, w, three[0].x - 30), 0);
  assert.equal(insertAt(2, room, w, three[1].x + 5), 1);
  assert.equal(insertAt(2, room, w, 999), 2);
});

test('pila: il posto di una carta trascinata è il gradino più vicino', async () => {
  const { slotAt } = await import('../js/ui/pile.js');
  // 3 cards, the first at 100, 60 px a step
  assert.equal(slotAt(3, 100, 60, 100), 0);
  assert.equal(slotAt(3, 100, 60, 125), 0);
  assert.equal(slotAt(3, 100, 60, 135), 1);
  assert.equal(slotAt(3, 100, 60, 400), 2);  // under the pile: the last
  assert.equal(slotAt(3, 100, 60, -50), 0);  // over it: the first
});
