import { test } from 'node:test';
import { leftUnit, HOUR } from '../js/util.js';
import assert from 'node:assert/strict';
import { deckPower, powerTier, duelOf, cleanName, ownedIds, deckable, validDeck, saveDeck, deleteDeck, battleDeck, isOpen, rewardState, winBattle, allWon } from '../js/duel.js';
import { BATTLES, BOSS } from '../js/enemies.js';
import { MAX_DECKS, BATTLE_PACKS, DECK_SIZE } from '../js/appsettings.js';

// A game owning cards 1..n (card 1 twice: a duplicate still counts once).
const game = (n = 20) => {
  const coll = {};
  for (let i = 1; i <= n; i++) coll[i] = 1;
  coll[1] = 2;
  return { coll, extra: 0 };
};
const ten = (from = 1) => Array.from({ length: DECK_SIZE }, (_, i) => from + i); // a deck (8 cards)

test('duel: created on first use, in older games too', () => {
  const g = game();
  assert.equal(g.duel, undefined);
  assert.deepEqual(duelOf(g), { decks: [], names: [], sel: 0, won: 0, daily: '', seen: {}, v: 2 });
  assert.equal(duelOf(g), g.duel);
  assert.deepEqual(ownedIds(game(3)), [1, 2, 3]);
});

test('duel: a deck is 8 different cards you own; at most 4 are saved', () => {
  const g = game();
  assert.ok(validDeck(g, ten()));
  assert.ok(!validDeck(g, ten().slice(1)));                // 7 cards
  assert.ok(!validDeck(g, [...ten().slice(1), 2]));        // a card twice
  assert.ok(!validDeck(g, ten(14)));                       // card 21 not owned
  assert.equal(saveDeck(g, null, ten(14)), -1);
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
  // The pack goes by the day, not by who the boss is: a new boss in the rotation neither gives it twice nor loses it.
  assert.deepEqual([d.daily, d.won], ['2026-12-22', BATTLES]);
  assert.ok(!JSON.stringify(d).match(/chimney|nicotine|ashtray|count/));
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
  const old = { coll: g.coll, duel: { decks: [ten()], sel: 0, won: 0, daily: '', seen: {}, v: 2 } };
  assert.deepEqual(duelOf(old).names, []);
});

test('duel: a deck\'s power is the sum of all the statistics of its cards', () => {
  const cards = { 1: { stats: { cancer: 3, lungs: 2 } }, 2: { stats: { heart: 5, addict: 0 } }, 3: { stats: {} } };
  const byId = id => cards[id];
  assert.equal(deckPower([1, 2, 3], byId), 10);
  assert.equal(deckPower([], byId), 0);
  assert.equal(deckPower([1, 99], byId), 5); // an unknown card counts 0
});

test('duel: a deck\'s power takes the colour of a rarity, by tiers', () => {
  assert.deepEqual([0, 14, 15, 29, 30, 44, 45, 59, 60, 83].map(powerTier), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
});

test('duel: the time to the next boss pack shows only its largest unit', () => {
  const M = 60000;
  assert.deepEqual(leftUnit(5 * HOUR + 40 * M), { n: 5, u: 'h' });
  assert.deepEqual(leftUnit(HOUR), { n: 1, u: 'h' });
  assert.deepEqual(leftUnit(HOUR - 1), { n: 59, u: 'm' });
  assert.deepEqual(leftUnit(M), { n: 1, u: 'm' });
  assert.deepEqual(leftUnit(M - 1), { n: 1, u: 'm' });
  assert.deepEqual(leftUnit(-5), { n: 1, u: 'm' });
});

test('duel: a game from before the "Mano di 3" keeps the first 8 cards of its decks, and the first battle pays again', () => {
  const old = (won, decks) => ({ coll: game().coll, extra: 0, duel: { decks, names: ['A', ''], sel: 1, won, daily: '', seen: { tab: true, tutorial: true } } });
  const ten10 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], other = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  const g = old(3, [ten10, other]), d = duelOf(g), day = '2026-12-23';
  assert.deepEqual(d.decks, [ten10.slice(0, 8), other.slice(0, 8)]);
  assert.equal(d.v, 2);
  assert.deepEqual(battleDeck(g), other.slice(0, 8));
  // The first battle: its pack once more (the tutorial with the new rules), without moving the progress.
  assert.equal(rewardState(d, 0, day), 'first');
  assert.equal(rewardState(d, 1, day), 'none');
  assert.equal(rewardState(d, 3, day), 'first');
  assert.equal(winBattle(g, 0, day), BATTLE_PACKS);
  assert.equal(d.won, 3);
  assert.equal(rewardState(d, 0, day), 'none');
  assert.equal(winBattle(g, 0, day), 0);
  assert.equal(g.extra, BATTLE_PACKS);
  // Migrated once: decks saved later are not cut again.
  duelOf(g).decks[0] = ten10;
  assert.deepEqual(duelOf(g).decks[0], ten10);
  // Whoever had not won it yet: the first win as always, nothing more.
  const n = duelOf(old(0, [ten10]));
  assert.equal(n.redo, undefined);
  assert.equal(rewardState(n, 0, day), 'first');
});

test('duel: a deck takes an alternative card in the place of the normal one, never both', () => {
  const g = { ...game(8), alt: { 1021: 1, 1007: 2 } };           // 21 only in the alternative version, 7 in both
  assert.deepEqual(ownedIds(g), [1, 2, 3, 4, 5, 6, 7, 8, 1007, 1021]);
  assert.equal(deckable(g), 9);
  assert.ok(validDeck(g, [1, 2, 3, 4, 5, 6, 8, 1007]));
  assert.ok(validDeck(g, [1, 2, 3, 4, 5, 6, 1007, 1021]));       // without having the normal 21
  assert.ok(!validDeck(g, [1, 2, 3, 4, 5, 6, 7, 1007]));         // the same card twice
  assert.ok(!validDeck(g, [1, 2, 3, 4, 5, 6, 7, 1025]));         // not owned
  assert.ok(!validDeck({ ...game(8) }, [1, 2, 3, 4, 5, 6, 8, 1007])); // a game from before: no alt
  // The secret card is nicotine too: one of the three versions in a deck.
  const s = { ...game(6), alt: { 1080: 1, 2080: 1 } };
  s.coll[80] = 1; s.coll[7] = 1;
  assert.equal(deckable(s), 8);
  for (const id of [80, 1080, 2080]) assert.ok(validDeck(s, [1, 2, 3, 4, 5, 6, 7, id]), id);
  for (const [a, b] of [[80, 2080], [1080, 2080], [80, 1080]]) assert.ok(!validDeck(s, [1, 2, 3, 4, 5, 6, a, b]), `${a} ${b}`);
  assert.equal(saveDeck(g, null, [1, 2, 3, 4, 5, 6, 8, 1007]), 0);
  assert.deepEqual(battleDeck(g), [1, 2, 3, 4, 5, 6, 8, 1007]);
});
