import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rng, shuffle, options, newBattle, playTurn, winOdds, cpuPick } from '../js/battle.js';
import { ENEMIES, BOSSES, BOSS, bossOf, enemyOf } from '../js/enemies.js';
import { MAX_TURNS, DECK_SIZE } from '../js/appsettings.js';
import { deckPower } from '../js/duel.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const byId = id => catalog.find(c => c.id === id);
// Tiny made-up cards: card(id, cancer, lungs) for hand-written games.
const zero = { cancer: 0, lungs: 0, heart: 0, repro: 0, addict: 0 };
const card = (id, cancer = 0, lungs = 0) => ({ id, stats: { ...zero, cancer, lungs } });
const fake = list => { const m = new Map(list.map(c => [c.id, c])); return id => m.get(id); };
// A game with decks in the given order (no shuffle).
const fixed = (p, e) => ({ p: [...p], e: [...e], pot: [], turn: 0, att: 'p', over: null });

test('battle: same decks, seed and choices give the same game', () => {
  const p = [1, 7, 21, 29, 31, 55, 56, 9, 17, 33], e = ENEMIES[5].cards;
  const odds = winOdds(catalog);
  const run = seed => {
    const r = rng(seed), b = newBattle(p, e, r), log = [];
    while (!b.over) {
      const top = byId(b.att === 'p' ? b.p[0] : b.e[0]);
      const res = playTurn(b, cpuPick(top, 'smart', r, odds), byId);
      log.push(res.stat + res.win);
    }
    return { b, log };
  };
  assert.deepEqual(run(42), run(42));
  assert.notDeepEqual(run(42).log, run(43).log);
});

test('battle: shuffle keeps the cards, the seed decides the order', () => {
  const a = Array.from({ length: 10 }, (_, i) => i);
  assert.deepEqual(shuffle(a, rng(1)).sort((x, y) => x - y), a);
  assert.deepEqual(shuffle(a, rng(1)), shuffle(a, rng(1)));
  assert.deepEqual(a, Array.from({ length: 10 }, (_, i) => i)); // the original is untouched
});

test('battle: the winner takes both cards, its own first, and attacks next', () => {
  const by = fake([card(1, 5), card(2, 1), card(3, 0, 4), card(4, 0, 6)]);
  const b = fixed([1, 3], [2, 4]);
  const r = playTurn(b, 'cancer', by);
  assert.equal(r.win, 'p');
  assert.deepEqual(b.p, [3, 1, 2]);
  assert.deepEqual(b.e, [4]);
  assert.equal(b.att, 'p');
  const r2 = playTurn(b, 'lungs', by);
  assert.equal(r2.win, 'e');
  assert.equal(b.att, 'e');
  assert.deepEqual(b.e, [4, 3]);
});

test('battle: a tie goes to the pot, the other side attacks, the next winner takes it all', () => {
  const by = fake([card(1, 3), card(2, 3), card(3, 0, 2), card(4, 0, 5), card(5, 1), card(6, 1)]);
  const b = fixed([1, 3, 5], [2, 4, 6]);
  b.att = 'p';
  const r = playTurn(b, 'cancer', by);
  assert.equal(r.win, null);
  assert.equal(r.att, 'p');                 // who picked this turn
  assert.deepEqual(b.pot, [[1, 2]]);
  assert.equal(b.att, 'e');
  const r2 = playTurn(b, 'lungs', by);
  assert.equal(r2.win, 'e');
  assert.equal(r2.pot, 2);
  assert.deepEqual(b.e, [6, 4, 3, 2, 1]); // its card, the player's, then the pot (enemy's card first)
  assert.deepEqual(b.pot, []);
});

test('battle: taking every card ends the game', () => {
  const by = fake([card(1, 5), card(2, 1)]);
  const b = fixed([1], [2]);
  playTurn(b, 'cancer', by);
  assert.equal(b.over, 'p');
  assert.throws(() => playTurn(b, 'cancer', by));
});

test('battle: a tie with the last cards gives each side its cards back', () => {
  const by = fake([card(1, 2), card(2, 2)]);
  const b = fixed([1], [2]);
  playTurn(b, 'cancer', by);
  assert.equal(b.over, null);
  assert.deepEqual([b.p, b.e, b.pot], [[1], [2], []]);
});

test(`battle: after ${MAX_TURNS} turns the bigger deck wins, with equal decks the next point`, () => {
  const by = fake([card(1, 5), card(3, 5), card(2), card(4), card(6), card(8)]);
  const b = fixed([1, 3], [2, 4, 6, 8]);
  b.turn = MAX_TURNS - 2;
  playTurn(b, 'cancer', by);                // before the limit: nothing ends
  assert.equal(b.over, null);
  assert.equal(b.p.length, b.e.length);     // 3 and 3
  b.turn = MAX_TURNS - 1;
  playTurn(b, 'cancer', by);                // turn MAX_TURNS, won by the player: 4 against 2
  assert.equal(b.over, 'p');
});

test(`battle: equal decks at turn ${MAX_TURNS}: the next point wins`, () => {
  const by = fake([card(1, 5), card(3, 0, 1), card(2), card(4, 0, 3), card(6), card(8)]);
  const b = fixed([1, 3], [2, 4, 6, 8]);
  b.turn = MAX_TURNS - 1;
  playTurn(b, 'cancer', by);                // turn MAX_TURNS: the player wins, 3 and 3
  assert.equal(b.turn, MAX_TURNS);
  assert.equal(b.over, null);
  playTurn(b, 'lungs', by);                 // the enemy takes the next point
  assert.equal(b.over, 'e');
});

test('battle: in the tie-break a tie does not end the game and passes the choice, as always', () => {
  const by = fake([card(1, 5), card(2, 5), card(3, 4), card(4, 1), card(5, 1), card(6, 0)]);
  const b = fixed([1, 3, 5], [2, 4, 6]);
  b.turn = MAX_TURNS;
  playTurn(b, 'cancer', by);                // tie: the pot waits for a winner
  assert.equal(b.over, null);
  assert.equal(b.att, 'e');
  playTurn(b, 'cancer', by);
  assert.equal(b.over, 'p');
});

test(`battle: a tie at turn ${MAX_TURNS} with different decks ends the game, the pot does not count`, () => {
  const by = fake([card(1, 5), card(2, 5), card(3), card(4), card(5), card(6)]);
  const b = fixed([1, 3, 5], [2, 4]);
  b.turn = MAX_TURNS - 1;
  playTurn(b, 'cancer', by);                // tie: 2 cards against 1, 2 in the pot
  assert.equal(b.over, 'p');
});

test(`battle: a tie at turn ${MAX_TURNS} with equal decks starts the tie-break with the other side`, () => {
  const by = fake([card(1, 5), card(2, 5), card(3), card(4)]);
  const b = fixed([1, 3], [2, 4]);
  b.turn = MAX_TURNS - 1;
  playTurn(b, 'cancer', by);
  assert.equal(b.over, null);
  assert.equal(b.att, 'e');
});

test('battle: ties pass the choice back and forth', () => {
  const by = fake([card(1, 2), card(2, 2), card(3, 1), card(4, 1), card(5, 4), card(6)]);
  const b = fixed([1, 3, 5], [2, 4, 6]);
  playTurn(b, 'cancer', by);
  assert.equal(b.att, 'e');
  playTurn(b, 'cancer', by);
  assert.equal(b.att, 'p');
  assert.equal(b.pot.length, 2);
  playTurn(b, 'cancer', by);                // the player takes its card, the enemy's and the pot: everything
  assert.equal(b.over, 'p');
});

test('battle: the attacker picks among statistics above 0; a card with none only has cancer', () => {
  assert.deepEqual(options(byId(80)), ['heart', 'repro', 'addict']); // nicotine
  assert.deepEqual(options(byId(39)), ['cancer']);                   // coumarin: all zero
  assert.deepEqual(options(byId(49)), ['cancer']);                   // diethylene glycol
});

test('battle: the computer picks at random, its highest, or the hardest to beat', () => {
  const odds = winOdds(catalog);
  const co = byId(33); // carbon monoxide: heart 5, repro 6
  assert.equal(cpuPick(co, 'high', rng(1), odds), 'repro');
  const cobalt = byId(38); // cancer 4, heart 3, repro 2: heart 3 beats far more cards than cancer 4
  assert.equal(cpuPick(cobalt, 'high', rng(1), odds), 'cancer');
  assert.equal(cpuPick(cobalt, 'smart', rng(1), odds), 'heart');
  const acrolein = byId(7); // cancer 4, lungs 6, heart 4
  const picks = new Set(Array.from({ length: 50 }, (_, i) => cpuPick(acrolein, 'rand', rng(i), odds)));
  assert.deepEqual([...picks].sort(), ['cancer', 'heart', 'lungs']);
});

test('enemies: every deck has 10 different real cards; the bosses 3 Legendary, 5 Epic, 2 Rare', () => {
  for (const en of [...ENEMIES, ...BOSSES]) {
    assert.equal(en.cards.length, DECK_SIZE, en.id);
    assert.equal(new Set(en.cards).size, DECK_SIZE, en.id);
    assert.ok(en.cards.every(byId), en.id);
  }
  for (const bo of BOSSES) {
    const n = r => bo.cards.filter(id => byId(id).rarity === r).length;
    assert.deepEqual([n(4), n(3), n(2)], [3, 5, 2], bo.id);
  }
});

test('enemies: the battles get harder in order, the strategy goes by the place', () => {
  assert.deepEqual(ENEMIES.map(en => en.ai), ['rand', 'rand', 'rand', 'high', 'high', 'high', 'smart', 'smart', 'smart']);
  // The player's winning rate, on average over three decks (the 10 best Commons and Uncommons, up to the Rares,
  // of the game), never rises from one battle to the next by more than a few points (two can be about as hard).
  const odds = winOdds(catalog);
  const best = f => catalog.filter(f).sort((a, b) => b.score - a.score).slice(0, 10).map(c => c.id);
  const decks = [best(c => c.rarity <= 1), best(c => c.rarity <= 2), best(() => true)];
  const rate = (p, en, n = 200) => {
    let w = 0;
    for (let s = 0; s < n; s++) {
      const r = rng(s), b = newBattle(p, en.cards, r);
      while (!b.over) { const mine = b.att === 'p', top = byId(mine ? b.p[0] : b.e[0]); playTurn(b, cpuPick(top, mine ? 'smart' : en.ai, r, odds), byId); }
      w += b.over === 'p';
    }
    return w / n;
  };
  const rates = ENEMIES.map(en => decks.reduce((s, p) => s + rate(p, en), 0) / decks.length);
  for (let i = 1; i < rates.length; i++) assert.ok(rates[i] <= rates[i - 1] + 0.05, ENEMIES[i].id + ' ' + rates.map(r => r.toFixed(2)).join());
  for (const bo of BOSSES) assert.ok(deckPower(bo.cards, byId) >= Math.max(...ENEMIES.map(en => deckPower(en.cards, byId))), bo.id);
});

test('enemies: the boss changes every day, in turn, the same for everyone on that date', () => {
  const days = ['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31', '2026-04-01']; // summer time on the 29th
  const seq = days.map(bossOf);
  for (let i = 1; i < seq.length; i++) assert.equal(seq[i], (seq[i - 1] + 1) % BOSSES.length);
  assert.equal(bossOf('2026-01-01'), 0);
  assert.equal(bossOf('2025-12-31'), BOSSES.length - 1);
  assert.equal(enemyOf(BOSS, '2026-01-02'), BOSSES[1]);
  assert.equal(enemyOf(0, '2026-01-02'), ENEMIES[0]);
});

test('enemies: the first battle is easy with weak cards, the boss is hard even with the best', () => {
  const odds = winOdds(catalog);
  const play = (p, en, n = 400) => {
    let w = 0;
    for (let s = 0; s < n; s++) {
      const r = rng(s), b = newBattle(p, en.cards, r);
      while (!b.over) {
        const mine = b.att === 'p', top = byId(mine ? b.p[0] : b.e[0]);
        playTurn(b, cpuPick(top, mine ? 'smart' : en.ai, r, odds), byId);
      }
      w += b.over === 'p';
    }
    return w / n;
  };
  // Ten Commons and Uncommons, like the first packs.
  const weak = catalog.filter(c => c.rarity <= 1).sort((a, b) => b.score - a.score).slice(0, 10).map(c => c.id);
  const best = [...catalog].sort((a, b) => b.score - a.score).slice(0, 10).map(c => c.id);
  assert.ok(play(weak, ENEMIES[0]) > 0.9);
  for (const bo of BOSSES) assert.ok(play(best, bo) < 0.88, bo.id);
});
