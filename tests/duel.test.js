import { test } from 'node:test';
import { leftUnit, HOUR } from '../js/util.js';
import assert from 'node:assert/strict';
import { deckPower, deckBars, byRarity, deckCost, fitsPoints, roomFor, fitting, fitDecks, powerTier, duelOf, cleanName, ownedIds, deckable, validDeck, saveDeck, deleteDeck, battleDeck, isOpen, rewardState, winBattle, allWon, ownedCatalysts, buyCatalyst, deckCatalysts, battleCatalysts, catalystShare } from '../js/duel.js';
import { CATALYSTS } from '../js/catalysts.js';
import { BATTLES, BOSS } from '../js/enemies.js';
import { MAX_DECKS, BATTLE_PACKS, DECK_SIZE, DECK_POINTS } from '../js/appsettings.js';

// A game owning cards 1..n (card 1 twice: a duplicate still counts once).
const game = (n = 20) => {
  const coll = {};
  for (let i = 1; i <= n; i++) coll[i] = 1;
  coll[1] = 2;
  return { coll, extra: 0 };
};
const ten = (from = 1) => Array.from({ length: DECK_SIZE }, (_, i) => from + i); // a deck (8 cards)
// Made-up cards: every id is Common (1 point), so a deck of 8 costs 8 and always fits; rar(ids, r) makes some dearer.
let rarity = {};
const by = id => ({ id, rarity: rarity[id] ?? 0, stats: {} });
const rar = (ids, r) => { for (const id of ids) rarity[id] = r; };

test('duel: created on first use, in older games too', () => {
  const g = game();
  assert.equal(g.duel, undefined);
  assert.deepEqual(duelOf(g), { decks: [], names: [], sel: 0, won: 0, daily: '', seen: {}, v: 3 });
  assert.equal(duelOf(g), g.duel);
  assert.deepEqual(ownedIds(game(3)), [1, 2, 3]);
});

test('duel: a deck is 8 different cards you own; at most 4 are saved', () => {
  const g = game();
  assert.ok(validDeck(g, ten(), by));
  assert.ok(!validDeck(g, ten().slice(1), by));                // 7 cards
  assert.ok(!validDeck(g, [...ten().slice(1), 2], by));        // a card twice
  assert.ok(!validDeck(g, ten(14), by));                       // card 21 not owned
  assert.equal(saveDeck(g, null, ten(14), by), -1);
  for (let i = 0; i < MAX_DECKS; i++) assert.equal(saveDeck(g, null, ten(1 + i), by), i);
  assert.equal(saveDeck(g, null, ten(5), by), -1);             // no room
  assert.equal(g.duel.sel, MAX_DECKS - 1);                 // the last saved is the one used
  assert.equal(saveDeck(g, 0, ten(11), by), 0);                // edit
  assert.deepEqual(g.duel.decks[0], ten(11));
  assert.deepEqual(battleDeck(g, by), ten(11));
  deleteDeck(g, 0);
  assert.equal(g.duel.decks.length, MAX_DECKS - 1);
  assert.equal(g.duel.names.length, MAX_DECKS - 1);
  deleteDeck(g, 0); deleteDeck(g, 0); deleteDeck(g, 0);
  assert.equal(battleDeck(g, by), null);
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
  saveDeck(g, null, ten(1), by, 'Rari');
  saveDeck(g, null, ten(2), by);
  assert.deepEqual(g.duel.names, ['Rari', '']);
  saveDeck(g, 1, ten(3), by, '  Cuore ');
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

test('duel: a deck costs the points of its cards\' rarities and cannot go over the limit', () => {
  rarity = {};
  const g = game();
  assert.equal(deckCost(ten(), by), 0);                          // eight Commons: free
  assert.equal(roomFor(ten(), by), DECK_POINTS);
  assert.equal(deckCost([1, 99], () => undefined), 0);           // a card the catalogue does not know counts 0
  rar([1, 2, 3, 4], 4);                                          // four Legendary and 4 Commons: 16, just inside
  assert.equal(deckCost(ten(), by), 16);
  assert.equal(roomFor(ten(), by), 0);
  assert.ok(fitsPoints(ten(), by) && validDeck(g, ten(), by));
  rar([5], 1);                                                   // one more point: over
  assert.equal(deckCost(ten(), by), 17);
  assert.ok(!fitsPoints(ten(), by) && !validDeck(g, ten(), by));
  assert.equal(saveDeck(g, null, ten(), by), -1);                // it cannot be saved either
  rarity = {};
});

test('duel: the cards that fit the points left: a Common always, a card of the deck and its versions too', () => {
  rarity = {};
  rar([1, 2, 3, 20], 4); rar([4, 21], 3); rar([22], 1);
  const some = (ids, ...of) => of.filter(fitting(ids, by));
  assert.deepEqual(some([], 9, 20, 21, 22), [9, 20, 21, 22]);
  assert.deepEqual(some([1, 2, 3], 9, 20, 21, 22), [9, 20, 21, 22]);     // 4 points left: a Legendary just fits
  assert.deepEqual(some([1, 2, 3, 22], 9, 20, 21, 22), [9, 21, 22]);     // 3 left
  assert.deepEqual(some([1, 2, 3, 4], 9, 20, 21, 22, 1), [9, 22, 1]);    // 1 left; 1 is in the deck
  assert.deepEqual(some([1, 2, 3, 20], 9, 21, 22, 1, 1001), [9, 1, 1001]); // none left: another version of 1 takes its place
  rarity = {};
});

test('duel: a deck saved before the points loses its dearest cards, once', () => {
  rarity = {};
  const g = game(), d = duelOf(g);
  // A game saved before R6: four decks, two of them over the limit.
  d.v = 2;
  rar([1, 2, 3, 4], 4);                                          // 1-4 Legendary (4), the others Common (0)
  rar([5, 6], 2);                                                // 5 and 6 Rare (2)
  d.decks = [ten(9), ten(), [4, 3, 2, 1, 9, 10, 11, 5], [5, 6, 7, 8, 9, 10, 11, 12]];
  d.names = ['A', 'B', 'C', 'D'];
  assert.ok(fitDecks(g, by));
  // Eight Commons: nothing to do. The others: the dearest cards go, the last of the list among equals.
  assert.deepEqual(d.decks[0], ten(9));
  assert.deepEqual(d.decks[1], [1, 2, 3, 5, 6, 7, 8]);           // 20: 4 (the last Legendary one) goes
  assert.deepEqual(d.decks[2], [4, 3, 2, 9, 10, 11, 5]);         // 18: here too, wherever it is
  assert.deepEqual(d.decks[3], [5, 6, 7, 8, 9, 10, 11, 12]);     // 4 points: it was already fine
  // Every deck fits, and can be filled again with Commons, which are free.
  for (const ids of d.decks) assert.ok(fitsPoints(ids, by), ids.join());
  assert.deepEqual(d.names, ['A', 'B', 'C', 'D']);               // the names stay, and so does the rest
  assert.equal(d.v, 3);
  // A deck of fewer than 8 cards is not played until its owner fills it again, and the cards are all still there.
  d.sel = 1;
  assert.equal(battleDeck(g, by), null);
  assert.equal(saveDeck(g, 1, [1, 2, 5, 6, 7, 8, 9, 10], by), 1); // filled again within the points
  // Done once: a deck saved later is not cut again.
  assert.equal(fitDecks(g, by), false);
  d.decks[1] = ten();
  assert.equal(fitDecks(g, by), false);
  assert.deepEqual(d.decks[1], ten());
  rarity = {};
});

test('duel: a deck\'s power takes the colour of a rarity, by tiers', () => {
  assert.deepEqual([0, 15, 16, 25, 26, 35, 36, 45, 46, 56].map(powerTier), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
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
  assert.deepEqual(battleDeck(g, by), other.slice(0, 8));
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
  rarity = {};
  const g = { ...game(8), alt: { 1021: 1, 1007: 2 } };           // 21 only in the alternative version, 7 in both
  assert.deepEqual(ownedIds(g), [1, 2, 3, 4, 5, 6, 7, 8, 1007, 1021]);
  assert.equal(deckable(g), 9);
  assert.ok(validDeck(g, [1, 2, 3, 4, 5, 6, 8, 1007], by));
  assert.ok(validDeck(g, [1, 2, 3, 4, 5, 6, 1007, 1021], by));       // without having the normal 21
  assert.ok(!validDeck(g, [1, 2, 3, 4, 5, 6, 7, 1007], by));         // the same card twice
  assert.ok(!validDeck(g, [1, 2, 3, 4, 5, 6, 7, 1025], by));         // not owned
  assert.ok(!validDeck({ ...game(8) }, [1, 2, 3, 4, 5, 6, 8, 1007], by)); // a game from before: no alt
  // The secret card is nicotine too: one of the three versions in a deck.
  const s = { ...game(6), alt: { 1080: 1, 2080: 1 } };
  s.coll[80] = 1; s.coll[7] = 1;
  assert.equal(deckable(s), 8);
  for (const id of [80, 1080, 2080]) assert.ok(validDeck(s, [1, 2, 3, 4, 5, 6, 7, id], by), id);
  for (const [a, b] of [[80, 2080], [1080, 2080], [80, 1080]]) assert.ok(!validDeck(s, [1, 2, 3, 4, 5, 6, a, b], by), `${a} ${b}`);
  assert.equal(saveDeck(g, null, [1, 2, 3, 4, 5, 6, 8, 1007], by), 0);
  assert.deepEqual(battleDeck(g, by), [1, 2, 3, 4, 5, 6, 8, 1007]);
});

test('duel: a catalyst is bought once, with the dust of its collection', () => {
  const g = { ...game(), dust: { 1: 120, 2: 999 } };
  assert.ok(!buyCatalyst(g, 'combustione', false));               // the switch is off
  assert.ok(!buyCatalyst(g, 'filtro', true));                    // 150: too dear, the other collection's dust does not count
  assert.ok(!buyCatalyst(g, 'apnea', true));                     // not one of them
  assert.deepEqual([g.dust, ownedCatalysts(g)], [{ 1: 120, 2: 999 }, []]);
  assert.ok(buyCatalyst(g, 'combustione', true));
  assert.ok(!buyCatalyst(g, 'combustione', true));               // already bought
  assert.deepEqual([g.dust, ownedCatalysts(g)], [{ 1: 70, 2: 999 }, ['combustione']]);
});

test('duel: each deck has its catalysts, at most 3, owned, saved with it and gone with it', () => {
  const g = { ...game(), dust: { 1: 9999 } }, own = ['filtro', 'soglia', 'respiro', 'ormesi'];
  for (const id of own) buyCatalyst(g, id, true);
  saveDeck(g, null, ten(1), by);                                 // from before: no list yet
  assert.equal(duelOf(g).deckCats, undefined);
  assert.equal(saveDeck(g, null, ten(2), by, '', own.slice(0, 3), true), 1);
  assert.deepEqual([deckCatalysts(g, 0), deckCatalysts(g, 1)], [[], ['filtro', 'soglia', 'respiro']]);
  for (const bad of [own, ['filtro', 'filtro'], ['latenza'], ['apnea']]) assert.equal(saveDeck(g, 1, ten(3), by, '', bad, true), -1);
  assert.deepEqual(duelOf(g).decks[1], ten(2));                  // refused whole
  assert.equal(saveDeck(g, 0, ten(1), by, '', ['filtro'], true), 0); // the same one in two decks
  // The editor's list is its own until it is saved.
  const draft = deckCatalysts(g, 1);
  draft.pop();
  assert.deepEqual(deckCatalysts(g, 1), ['filtro', 'soglia', 'respiro']);
  saveDeck(g, 1, ten(4), by, 'B');                               // not given: those it had
  assert.deepEqual(deckCatalysts(g, 1), ['filtro', 'soglia', 'respiro']);
  assert.deepEqual([battleCatalysts(g, true), battleCatalysts(g, false)], [['filtro', 'soglia', 'respiro'], []]);
  saveDeck(g, null, ten(5), by);
  assert.deepEqual(duelOf(g).deckCats, [['filtro'], ['filtro', 'soglia', 'respiro'], []]);
  deleteDeck(g, 0);
  assert.deepEqual([duelOf(g).deckCats, duelOf(g).decks[0]], [[['filtro', 'soglia', 'respiro'], []], ten(4)]);
  assert.equal(saveDeck(g, 0, ten(4), by, '', [], true), 0);
  assert.deepEqual(deckCatalysts(g, 0), []);
});

test('duel: with the switch off a deck is saved as before; a backup with nonsense gives nothing', () => {
  const g = game();
  saveDeck(g, null, ten(), by, '', ['filtro'], false);
  assert.deepEqual(duelOf(g), { decks: [ten()], names: [''], sel: 0, won: 0, daily: '', seen: {}, v: 3 });
  assert.deepEqual([ownedCatalysts(g), deckCatalysts(g, 0), deckCatalysts(g, 3)], [[], [], []]);
  Object.assign(g.duel, { cats: ['filtro', 'filtro', 'boh', 7], deckCats: [['boh', 'filtro', 'filtro', 'soglia']] });
  assert.deepEqual([ownedCatalysts(g), deckCatalysts(g, 0)], [['filtro'], ['filtro']]);
  Object.assign(g.duel, { cats: 'x', deckCats: { 0: 'filtro' } });
  assert.deepEqual([ownedCatalysts(g), deckCatalysts(g, 0)], [[], []]);
});

test('catalysts: how much of the dust they all cost is spent, by collection', () => {
  const g = { ...game(), dust: { 1: 5000 } }, all = CATALYSTS.reduce((s, c) => s + c.price, 0);
  assert.deepEqual(catalystShare(g), { n: 0, of: CATALYSTS.length, spent: 0 });
  buyCatalyst(g, 'filtro', true);
  assert.deepEqual(catalystShare(g), { n: 1, of: CATALYSTS.length, spent: 150 / all });
  for (const c of CATALYSTS) buyCatalyst(g, c.id, true);
  assert.deepEqual(catalystShare(g), { n: CATALYSTS.length, of: CATALYSTS.length, spent: 1 });
  assert.deepEqual(catalystShare(g, 2), { n: 0, of: 0, spent: 0 });
});

test('byRarity: the rarest first, and of the same rarity the first picked', () => {
  const cards = { 1: { id: 1, rarity: 0 }, 2: { id: 2, rarity: 3, score: 1 }, 3: { id: 3, rarity: 3, score: 9 }, 4: { id: 4, rarity: 1 } };
  const ids = [1, 2, 4, 3, 99];
  assert.deepEqual(byRarity(ids, id => cards[id]).map(c => c.id), [2, 3, 4, 1]); // an unknown card is left out
  assert.deepEqual(byRarity([3, 2], id => cards[id]).map(c => c.id), [3, 2]);
  assert.deepEqual(ids, [1, 2, 4, 3, 99]);
});

test('duel: the bars of a deck, a step every 5 points of a statistic, five at most, zero only with none', () => {
  const cards = { 1: { cancer: 5 }, 2: { cancer: 1, lungs: 5 }, 3: { lungs: 5, heart: 4 }, 4: { cancer: 20, repro: 1 } }, get = id => cards[id] && { stats: cards[id] };
  assert.deepEqual(deckBars([1], get), [1, 0, 0, 0, 0]);
  assert.deepEqual(deckBars([1, 2, 3], get), [2, 2, 1, 0, 0]); // 6, 10, 4
  assert.deepEqual(deckBars([1, 2, 4], get), [5, 1, 0, 1, 0]); // 26, over the last step
  assert.deepEqual(deckBars([], get), [0, 0, 0, 0, 0]);
});
