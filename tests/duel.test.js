import { test } from 'node:test';
import { leftUnit, HOUR } from '../js/util.js';
import assert from 'node:assert/strict';
import { deckPower, powerTier, duelOf, cleanName, ownedIds, validDeck, saveDeck, deleteDeck, battleDeck, isOpen, rewardState, winBattle, allWon, handMode, playedCards } from '../js/duel.js';
import { BATTLES, BOSS, ENEMIES, BOSSES, HAND_ENEMIES, HAND_BOSSES, enemyOf } from '../js/enemies.js';
import { MAX_DECKS, BATTLE_PACKS, HAND_DECK } from '../js/appsettings.js';

// A game owning cards 1..n (card 1 twice: a duplicate still counts once).
const game = (n = 20) => {
  const coll = {};
  for (let i = 1; i <= n; i++) coll[i] = 1;
  coll[1] = 2;
  return { coll, extra: 0 };
};
const ten = (from = 1) => Array.from({ length: 10 }, (_, i) => from + i);

test('duel: created on first use, in older games too', () => {
  const g = game();
  assert.equal(g.duel, undefined);
  assert.deepEqual(duelOf(g), { decks: [], names: [], sel: 0, won: 0, daily: '', seen: {} });
  assert.equal(duelOf(g), g.duel);
  assert.deepEqual(ownedIds(game(3)), [1, 2, 3]);
});

test('duel: a deck is 10 different cards you own; at most 4 are saved', () => {
  const g = game();
  assert.ok(validDeck(g, ten()));
  assert.ok(!validDeck(g, ten().slice(1)));                // 9 cards
  assert.ok(!validDeck(g, [...ten().slice(1), 2]));        // a card twice
  assert.ok(!validDeck(g, ten(12)));                       // card 21 not owned
  assert.equal(saveDeck(g, null, ten(12)), -1);
  for (let i = 0; i < MAX_DECKS; i++) assert.equal(saveDeck(g, null, ten(1 + i)), i);
  assert.equal(saveDeck(g, null, ten(5)), -1);             // no room
  assert.equal(g.duel.sel, MAX_DECKS - 1);                 // the last saved is the one used
  assert.equal(saveDeck(g, 0, ten(11)), 0);                // edit
  assert.deepEqual(g.duel.decks[0], ten(11));
  assert.deepEqual(battleDeck(g), ten(11));
  deleteDeck(g, 0);
  assert.equal(g.duel.decks.length, MAX_DECKS - 1);
  assert.equal(g.duel.names.length, MAX_DECKS - 1);
  deleteDeck(g, 0); deleteDeck(g, 0); deleteDeck(g, 0);
  assert.equal(battleDeck(g), null);
});

test('duel: battles open in order, each pays a pack the first time', () => {
  const g = game(), d = duelOf(g), day = '2026-12-21';
  assert.ok(isOpen(d, 0) && !isOpen(d, 1));
  assert.equal(rewardState(d, 1, day), 'locked');
  assert.equal(winBattle(g, 1, day), 0);                   // locked: nothing
  assert.equal(winBattle(g, 0, day), BATTLE_PACKS);
  assert.equal(d.won, 1);
  assert.equal(rewardState(d, 0, day), 'none');            // won again: no pack
  assert.equal(winBattle(g, 0, day), 0);
  assert.ok(isOpen(d, 1));
  assert.equal(g.extra, BATTLE_PACKS);
});

test('duel: the boss pays once a day after its first win', () => {
  const g = game(), d = duelOf(g);
  d.won = BOSS;
  assert.equal(rewardState(d, BOSS, '2026-12-21'), 'first');
  assert.equal(winBattle(g, BOSS, '2026-12-21'), BATTLE_PACKS);
  assert.ok(allWon(d));
  assert.equal(d.won, BATTLES);
  assert.equal(rewardState(d, BOSS, '2026-12-21'), 'done'); // the first win counts as today's
  assert.equal(winBattle(g, BOSS, '2026-12-21'), 0);
  assert.equal(rewardState(d, BOSS, '2026-12-22'), 'daily');
  assert.equal(winBattle(g, BOSS, '2026-12-22'), BATTLE_PACKS);
  assert.equal(winBattle(g, BOSS, '2026-12-22'), 0);
  assert.equal(rewardState(d, 3, '2026-12-22'), 'none');
  assert.equal(g.extra, 2 * BATTLE_PACKS);
});

test('duel: deck names are trimmed and cut to the limit; deleting a deck deletes its name', () => {
  const g = game();
  assert.equal(cleanName('  I   miei  '), 'I miei');
  assert.equal(cleanName('Un nome lunghissimo davvero'), 'Un nome lunghi');
  assert.equal(cleanName(null), '');
  saveDeck(g, null, ten(1), 'Rari');
  saveDeck(g, null, ten(2));
  assert.deepEqual(g.duel.names, ['Rari', '']);
  saveDeck(g, 1, ten(3), '  Cuore ');
  assert.deepEqual(g.duel.names, ['Rari', 'Cuore']);
  deleteDeck(g, 0);
  assert.deepEqual(g.duel.names, ['Cuore']);
  // a game saved before names existed
  const old = { coll: g.coll, duel: { decks: [ten()], sel: 0, won: 0, daily: '', seen: {} } };
  assert.deepEqual(duelOf(old).names, []);
});

test('duel: a deck\'s power is the sum of all the statistics of its cards', () => {
  const cards = { 1: { stats: { cancer: 3, lungs: 2 } }, 2: { stats: { heart: 6, addict: 0 } }, 3: { stats: {} } };
  const byId = id => cards[id];
  assert.equal(deckPower([1, 2, 3], byId), 11);
  assert.equal(deckPower([], byId), 0);
  assert.equal(deckPower([1, 99], byId), 5); // an unknown card counts 0
});

test('duel: a deck\'s power takes the colour of a rarity, by tiers', () => {
  assert.deepEqual([0, 29, 30, 49, 50, 74, 75, 99, 100, 128].map(powerTier), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

test('duel: the time to the next boss pack shows only its largest unit', () => {
  const M = 60000;
  assert.deepEqual(leftUnit(5 * HOUR + 40 * M), { n: 5, u: 'h' });
  assert.deepEqual(leftUnit(HOUR), { n: 1, u: 'h' });
  assert.deepEqual(leftUnit(HOUR - 1), { n: 59, u: 'm' });
  assert.deepEqual(leftUnit(M), { n: 1, u: 'm' });
  assert.deepEqual(leftUnit(M - 1), { n: 59, u: 's' });
  assert.deepEqual(leftUnit(-5), { n: 0, u: 's' });
});

test('duel: a deck named "admin" (any case) turns on the "Mano di 3" variant, with the first 8 cards', () => {
  const g = game();
  saveDeck(g, null, ten(), 'Forte');
  assert.equal(handMode(g), false);
  saveDeck(g, null, ten(2), '  ADMIN ');
  assert.equal(handMode(g), true);
  saveDeck(g, 1, ten(2), 'admins');
  assert.equal(handMode(g), false);
  saveDeck(g, 1, ten(2), 'Admin');
  deleteDeck(g, 1);
  assert.equal(handMode(g), false);
  assert.deepEqual(playedCards(ten(), true), ten().slice(0, HAND_DECK));
  assert.deepEqual(playedCards(ten(), false), ten());
  // The same battles, with the variant's decks.
  assert.equal(enemyOf(0, '2026-01-01', true), HAND_ENEMIES[0]);
  assert.equal(enemyOf(0, '2026-01-01'), ENEMIES[0]);
  assert.equal(enemyOf(BOSS, '2026-01-02', true), HAND_BOSSES[1]);
  assert.equal(enemyOf(BOSS, '2026-01-02', false), BOSSES[1]);
});
