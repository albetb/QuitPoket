// The run ("Spedizione"): its rules (js/run.js), its catalysts and the powers of its enemies (js/relics.js) in a battle (js/hand.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RUN } from '../js/appsettings.js';
import { rng, winOdds } from '../js/battle.js';
import { STATS, ALT, cardIndex } from '../js/cards.js';
import { newHand, playHand, cpuAttack, cpuDefend, valueOf, worth, compare, playable } from '../js/hand.js';
import { catalystOf, effectOf, catalystName, catalystText, CATALYSTS } from '../js/catalysts.js';
import { ALL, RELICS, POWERS, OLD, rarityOf } from '../js/relics.js';
import * as R from '../js/run.js';
import { RUN_SYMBOLS } from '../js/ui/runart.js';
import { foeSign } from '../js/ui/foes.js';
import { t } from '../js/i18n.js';

const catalog = JSON.parse(readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8')), byId = cardIndex(catalog), odds = winOdds(catalog);
const KS = STATS.map(s => s.id), card = (id, stats, more = {}) => ({ id, rarity: 0, stats: { cancer: 0, lungs: 0, heart: 0, repro: 0, addict: 0, ...stats }, ...more });

/** Play a battle of the run to its end. */
function battle(r) {
  const b = R.battleOf(r, byId), look = id => b.cards.get(id), rnd = rng(b.seed), h = newHand(b.deck, b.enemy.cards, rnd, { p: b.cats, e: b.enemy.cats, own: b.own });
  const all = b.deck.length + b.enemy.cards.length;
  while (!h.over) {
    const a = h.att, d = a === 'p' ? 'e' : 'p', x = cpuAttack(h.hand[a], 'smart', rnd, odds, look, h);
    playHand(h, { ...x, d: cpuDefend(h.hand[d], x.stat, look(x.a).stats[x.stat] || 0, 'smart', rnd, look, h, look(x.a)) }, look);
    assert.equal(h.p.length + h.e.length + h.hand.p.length + h.hand.e.length + h.pot.length * 2, all, 'no card lost');
  }
  return h;
}
/** Play a run to its end, every battle won if win(r) says so. seen: the screens met. */
function play(seed, { asc = 0, win = () => true, seen = [] } = {}) {
  const r = R.newRun(asc, seed, catalog), me = rng(seed), any = n => Math.floor(me() * n);
  R.begin(r, catalog);
  for (let guard = 0; !r.end; guard++) {
    assert.ok(guard < 300, 'the run goes on for ever');
    assert.equal(r.deck.length, RUN.deck);
    const s = r.todo[0];
    seen.push({ floor: r.floor, k: s?.k || 'rooms', rooms: r.rooms.map(x => x.k), kind: s?.foe?.kind, n: r.n, pool: [...r.pool], last: r.pool.length <= 3, s: structuredClone(s) });
    if (!s) assert.ok(R.enter(r, any(r.rooms.length), catalog));
    else if (s.k === 'foe') R.endBattle(r, win(r), 7, catalog);
    else if (s.k === 'card') R.takeCard(r, any(s.offer.length), any(5), catalog);
    else if (s.k === 'cat') R.takeCat(r, any(s.offer.length), catalog);
    else if (s.k === 'fire') { const at = r.deck.findIndex((_, i) => R.canRaise(r, i, byId).length); R.raise(r, at < 0 ? null : at, R.canRaise(r, at, byId)[0], byId, catalog); }
    else if (s.k === 'shop') { s.goods.forEach((g, i) => { const c = r.coins, price = R.priceOf(r, g), ok = R.buy(r, i, 0); assert.equal(c - r.coins, ok ? price : 0); assert.ok(r.coins >= 0); }); R.leave(r, catalog); }
    assert.ok(R.sound(r, byId) || r.end);
  }
  return r;
}

test('run: three floors of rooms chosen as decided, then the fire and the boss', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const seen = [], r = play(seed, { seen });
    assert.equal(r.end, 'won');
    for (const f of [0, 1, 2]) {
      const on = seen.filter(x => x.floor === f), rooms = on.filter(x => x.k === 'rooms');
      assert.equal(rooms.length, 6);
      assert.deepEqual(rooms[0].rooms, ['fight', 'fight', 'fight']);
      for (const x of rooms) {
        // Two calm ones only when there is not enough else left.
        const calm = l => l.filter(k => R.CALM.includes(k)).length;
        if (!x.last && x.pool.length - calm(x.pool) >= 2 && !x.pool.includes('elite')) assert.ok(calm(x.rooms) <= 1);
        if (x.rooms.includes('elite')) assert.ok(x.n >= RUN.eliteFrom && (x.last || x.rooms.length < 3));
      }
      const fights = on.filter(x => x.k === 'foe');
      assert.equal(fights.filter(x => x.kind === 'boss').length, 1);
      assert.equal(fights.at(-1).kind, 'boss');
      assert.equal(on[on.findLastIndex(x => x.k === 'foe') - 1].k, 'fire');
    }
    // A Legendary catalyst from each of the first two bosses, and from nobody else.
    assert.equal(r.cats.filter(id => rarityOf(id) === 4).length, 2);
    assert.equal(new Set(r.cats).size, r.cats.length);
  }
});

test('run: what comes out: never the secret card, a card with no statistics, or a Common to choose', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const seen = [], r = play(seed, { seen });
    for (const d of r.deck) assert.ok(d.id < 1000 && Object.values(byId(d.id).stats).some(v => v));
    for (const { s } of seen) if (s?.k === 'card') { assert.ok(s.offer.length === RUN.offer || s.offer.length === RUN.offer + 1); for (const id of s.offer) assert.ok(byId(id).rarity > 0); }
  }
});

test('run: the same seed gives the same run, also going on from a save', () => {
  const a = play(9), b = play(9);
  assert.deepEqual(a, b);
  const r = R.newRun(0, 5, catalog), q = JSON.parse(JSON.stringify(r));
  R.begin(r, catalog); R.begin(q, catalog);
  assert.deepEqual(JSON.parse(JSON.stringify(r)), q);
  // A battle left halfway starts again with the same cards in the same order.
  R.enter(r, 0, catalog);
  const open = () => { const b = R.battleOf(r, byId); return newHand(b.deck, b.enemy.cards, rng(b.seed), {}); };
  assert.deepEqual(open(), open());
});

test('run: a battle lost costs the life, then Vita in più, then the run; the same enemy with other luck', () => {
  const lost = play(3, { win: () => false });
  assert.equal(lost.end, 'lost');
  assert.equal(lost.won, 0);
  const r = R.newRun(0, 3, catalog);
  R.begin(r, catalog); R.enter(r, 0, catalog);
  r.cats.push('vita'); r.vita = true;
  const foe = structuredClone(r.todo[0].foe);
  assert.equal(R.endBattle(r, false, 5, catalog).saved, 'life');
  assert.ok(r.hurt && !r.end && r.cats.includes('vita'));
  assert.equal(R.endBattle(r, false, 5, catalog).saved, 'vita');
  assert.ok(!r.end && !r.cats.includes('vita'));
  assert.deepEqual(r.todo[0].foe.cards, foe.cards);
  assert.notEqual(r.todo[0].foe.seed, foe.seed);
  assert.ok(!R.endBattle(r, false, 5, catalog).saved);
  assert.equal(r.end, 'lost');
});

test('run: the life comes back at the fire, instead of a card made stronger, and from a boss; never with the debuff', () => {
  const at = (asc, more) => { const r = R.newRun(asc, 2, catalog); R.begin(r, catalog); return Object.assign(r, { rooms: [], hurt: true }, more(r)); };
  const fire = () => ({ todo: [{ k: 'fire', left: 1 }] }), boss = r => ({ todo: [{ k: 'foe', foe: r.boss }] });
  const r = at(0, fire);
  assert.ok(R.heal(r, byId, catalog));
  assert.ok(!r.hurt && r.todo[0]?.k !== 'fire' && r.deck.every(d => !d.up.length));
  assert.ok(!R.heal(at(0, () => ({ ...fire(), hurt: false })), byId, catalog));
  // Twice with Mantice: the life and a card.
  const two = at(0, () => ({ todo: [{ k: 'fire', left: 2 }] }));
  assert.ok(R.heal(two, byId, catalog));
  assert.equal(two.todo[0].left, 1);
  const b = at(0, boss);
  assert.ok(R.endBattle(b, true, 5, catalog).healed);
  assert.ok(!b.hurt);
  const asc = RUN.debuffs.indexOf('ferita') + 1, hard = at(asc, boss);
  assert.ok(!R.endBattle(hard, true, 5, catalog).healed && hard.hurt);
  assert.ok(!R.heal(at(asc, fire), byId, catalog));
});

test('run: an enemy has at least the cards of a booster, two of them not Common, and grows along the way', () => {
  const force = {};
  for (let seed = 1; seed <= 80; seed++) {
    const seen = [];
    play(seed, { seen });
    for (const x of seen) if (x.k === 'foe') {
      assert.ok(x.s.foe.cards.filter(id => byId(id).rarity > 0).length >= 2);
      assert.equal(new Set(x.s.foe.cards).size, x.s.foe.cards.length);
      (force[`${x.floor} ${x.kind}`] ??= []).push(R.foePower(x.s.foe, byId));
    }
  }
  const avg = k => force[k].reduce((a, b) => a + b, 0) / force[k].length;
  for (const k of ['fight', 'elite', 'boss']) assert.ok(avg('0 ' + k) < avg('1 ' + k) && (k === 'boss' || avg('1 ' + k) < avg('2 ' + k)), k);
  for (const f of [0, 1, 2]) assert.ok(avg(f + ' fight') < avg(f + ' boss'));
});

test('run: the fire gives one point, once for each card (twice with Alchimia), never over 5; the card changed loses it', () => {
  const r = R.newRun(0, 1, catalog);
  const epic = catalog.find(c => c.rarity === 3 && c.stats.heart === 0), common = catalog.find(c => c.rarity === 0 && c.stats.cancer);
  r.deck = [{ id: epic.id, up: [] }, { id: common.id, up: [] }, ...r.deck.slice(2)];
  r.todo = [{ k: 'fire', left: 3 }];
  assert.ok(R.raise(r, 0, 'heart', byId, catalog));
  const c = R.cardOf(r.deck[0], byId);
  assert.equal(c.stats.heart, 1);
  assert.equal(c.ver, ALT);          // an Epic turns neon
  assert.equal(epic.stats.heart, 0); // the card of the collection is as it was
  assert.ok(!R.raise(r, 0, 'lungs', byId, catalog));
  r.cats.push('alchimia');
  assert.ok(R.raise(r, 0, 'heart', byId, catalog));
  assert.equal(R.cardOf(r.deck[0], byId).stats.heart, 2);
  assert.ok(R.raise(r, 1, 'cancer', byId, catalog));
  assert.equal(R.cardOf(r.deck[1], byId).ver, undefined);
  const five = catalog.find(c => Object.values(c.stats).includes(5)), k = KS.find(k => five.stats[k] === 5);
  r.deck[2] = { id: five.id, up: [] };
  assert.ok(!R.canRaise(r, 2, byId).includes(k));
  r.todo = [{ k: 'card', offer: [epic.id] }];
  R.takeCard(r, 0, 0, catalog);
  assert.deepEqual(r.deck[0], { id: epic.id, up: [] });
});

test('run: two copies of a card: only the one chosen is changed, and both fight', () => {
  const r = R.newRun(0, 1, catalog);
  r.deck = Array.from({ length: 5 }, () => ({ id: 57, up: [] }));
  r.todo = [{ k: 'card', offer: [80] }];
  R.takeCard(r, 0, 3, catalog);
  assert.deepEqual(r.deck.map(d => d.id), [57, 57, 57, 80, 57]);
  r.rooms = []; r.todo = [{ k: 'foe', foe: { id: 'grill', kind: 'fight', cards: [57, 57, 1, 2, 3], cats: [], seed: 4 } }];
  assert.equal(R.battleOf(r, byId).cards.size, 10);
  battle(r);
});

test('run: the first win of an ascension gives its packs and opens the next one; then no more', () => {
  const g = { extra: 2 }, r = play(4);
  assert.equal(R.topAsc(g), 0);
  assert.equal(R.record(g, r), RUN.packs);
  assert.equal(g.extra, 2 + RUN.packs);
  assert.equal(R.topAsc(g), 1);
  assert.equal(R.record(g, r), 0);
  assert.equal(R.record(g, play(4, { win: () => false })), 0);
  assert.equal(R.topAsc(g), 1);
  assert.equal(g.run.now, null);
  assert.deepEqual(R.debuffs(0), []);
  assert.equal(R.debuffs(4).length, 4);
});

test('run: the debuffs of the ascensions', () => {
  const normal = R.newRun(0, 8, catalog), hard = R.newRun(4, 8, catalog);
  const own = R.BOSSES[0].find(b => b.id === hard.boss.id).cats.length;
  assert.equal(hard.boss.cats.length, own + RUN.floors[0].boss.more + 1);
  assert.ok(normal.boss.cats.length < hard.boss.cats.length);
  const seen = [];
  play(8, { asc: 4, seen });
  for (const x of seen) if (x.k === 'foe' && x.kind === 'fight') assert.equal(x.s.foe.cats.length, RUN.floors[x.floor].fight.powers + (x.floor ? 1 : 0));
});

test('run: a saved run of another version, or broken, is not played', () => {
  const r = R.newRun(0, 1, catalog);
  assert.ok(R.sound(r, byId));
  for (const bad of [null, {}, { ...r, deck: r.deck.slice(1) }, { ...r, cats: ['nessuno'] }, { ...r, deck: [{ id: 999, up: [] }, ...r.deck.slice(1)] }, { ...r, end: 'won' }]) assert.ok(!R.sound(bad, byId));
  assert.equal(R.runOf({ run: { v: 0, beaten: [0] } }).beaten.length, 1);
});

test('run: every catalyst, power and enemy has its texts and its drawing, and none is for sale', () => {
  for (const c of [...RELICS, ...POWERS]) {
    assert.ok(RUN_SYMBOLS[c.id], c.id);
    assert.notEqual(catalystName(c.id), 'catalyst.' + c.id);
    assert.doesNotMatch(catalystText(c.id), /catalyst\.|\{n\}|undefined/, c.id);
    assert.equal(catalystOf(c.id), undefined);
    assert.ok(effectOf(c.id));
  }
  for (const id of [...POWERS.map(p => p.id), 'corazza', 'freno']) assert.notEqual(t('cats.foe.' + id), 'cats.foe.' + id);
  for (const id of [...R.BOSSES.flat().map(b => b.id), ...R.FAMILIES.flat()]) { assert.notEqual(t('enemy.' + id), 'enemy.' + id); assert.doesNotMatch(foeSign(id), /undefined/); }
  for (const id of Object.keys(OLD)) assert.ok(CATALYSTS.some(c => c.id === id));
  assert.ok(ALL.length > 30);
  assert.equal(new Set(Object.values(RUN_SYMBOLS)).size, Object.keys(RUN_SYMBOLS).length);
});

/** A game with these hands, to read its values. */
const game = (cats, foes = [], more = {}) => { const h = newHand([1, 2, 3, 4], [5, 6, 7, 8], rng(1), { p: cats, e: foes, own: { p: { cats: 7, age: { stagionatura: 4 } } } }); return Object.assign(h, more); };
const v = (h, c, k, side = 'p') => valueOf(h, side, c, k);

test('relics: what they make of a value', () => {
  const two = card(1, { heart: 2 }), up = card(1, { heart: 2, cancer: 1 }, { up: ['heart'] }), epic = card(1, { heart: 2 }, { rarity: 3, up: ['heart'] });
  assert.equal(v(game(['battito']), two, 'heart'), 3);
  assert.equal(v(game(['battito'], [], { att: 'e' }), two, 'heart'), 2);
  assert.equal(v(game(['concentrato']), up, 'heart'), 3);
  assert.equal(v(game(['concentrato']), up, 'cancer'), 1);
  assert.equal(v(game(['insegna']), epic, 'heart'), 3);
  assert.equal(v(game(['insegna']), up, 'heart'), 2);
  assert.equal(v(game(['reagente']), two, 'heart'), 3);
  assert.equal(v(game(['stagionatura'], [], { att: 'e' }), two, 'heart'), 3);
  // A 0 stays 0, but for who says otherwise, and only in defence.
  assert.equal(v(game(['gene', 'scintilla']), two, 'repro'), 0);
  assert.equal(v(game(['risveglio'], [], { att: 'e' }), two, 'repro'), 2);
  assert.equal(v(game(['risveglio']), two, 'repro'), 0);
  assert.deepEqual(playable(game(['risveglio']), 'p', two, () => two), ['heart']);
});

test('relics: the powers of the enemies, and Antidoto', () => {
  const four = card(1, { heart: 4 }, { up: ['heart'] }), late = { turn: 6 };
  assert.equal(v(game([], ['veleno'], late), four, 'heart'), 3);
  assert.equal(v(game(['antidoto'], ['veleno', 'ruggine'], late), four, 'heart'), 4);
  assert.equal(v(game([], ['ruggine']), four, 'heart'), 3);
  assert.equal(v(game([], ['tetto']), card(1, { heart: 5 }), 'heart'), 4);
  assert.equal(v(game([], ['tetto']), card(1, { heart: 5 }), 'heart', 'e'), 5);
  assert.equal(worth(game([], ['vampata']), 'e', 1, 'heart').v, 3);
  assert.equal(worth(game([], ['vampata']), 'e', 1, 'heart').by.length, 2);
  // Ties: the thief wins them, unless both would.
  assert.equal(compare(game([], ['ladro']), 'p', 'heart', 3, 3).d, -1);
  assert.equal(compare(game([], ['ladro']), 'e', 'heart', 3, 3).d, 1);
  assert.equal(compare(game(['retrogusto'], ['ladro'], { att: 'e' }), 'p', 'heart', 3, 3).d, 0);
});

test('relics: Laccio takes the attack after two turns won, Testardaggine keeps it on a tie', () => {
  const strong = id => card(id, { heart: id < 5 ? 5 : 1 }), h = game([], ['laccio']);
  const turn = look => playHand(h, { a: h.hand[h.att][0], stat: 'heart', d: h.hand[h.att === 'p' ? 'e' : 'p'][0] }, look);
  assert.equal(turn(strong).win, 'p');
  assert.equal(h.att, 'p');
  const res = turn(strong);
  assert.equal(res.win, 'p');
  assert.equal(h.att, 'e');
  assert.ok(res.acted.some(x => x.id === 'laccio' && x.side === 'e'));
  const k = game(['testardo']), same = id => card(id, { heart: 3 });
  assert.equal(playHand(k, { a: k.hand.p[0], stat: 'heart', d: k.hand.e[0] }, same).win, null);
  assert.equal(k.att, 'p');
});

test('relics: whole battles with every catalyst and every power at once', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const r = R.newRun(seed % 5, seed, catalog), rnd = rng(seed);
    R.begin(r, catalog);
    r.cats = ALL.filter(() => rnd() < .5); r.got = {}; r.won = 9;
    R.enter(r, 0, catalog);
    const all = [...POWERS.map(p => p.id), 'corazza', 'freno'].filter(() => rnd() < .5), { foe } = r.todo[0];
    foe.kind = 'boss'; foe.cats = all; if (all.includes('scorta')) foe.cards = [...foe.cards, 80];
    const h = battle(r), b = R.battleOf(r, byId);
    assert.ok(['p', 'e', 'draw'].includes(h.over));
    assert.equal(b.deck.length, 5 + r.cats.includes('clone'));
    assert.equal(b.enemy.cats.length, all.length - (r.cats.includes('spegnimento') && all.length ? 1 : 0));
  }
});
