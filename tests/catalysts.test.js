import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALYSTS, catalystOf, catalystNo, catalystName, catalystText, newMem } from '../js/catalysts.js';
import { newHand, playHand, worth, valueOf, compare, playable, rulesOf, turnsOf, cpuAttack, cpuDefend, cardsOf, lasting } from '../js/hand.js';
import { rng, winOdds } from '../js/battle.js';
import { STATS } from '../js/cards.js';
import { CATALYSTS_ON, CATALYST_NUM as N, CATALYST_PRICES, HAND_TURNS } from '../js/appsettings.js';
import { ENEMIES, BOSSES, catalystsOf } from '../js/enemies.js';
import { checkFx, BATTLE_FX } from '../tools/sim-catalysts.mjs';

// Tiny made-up cards: card(id, cancer, lungs, heart).
const card = (id, cancer = 0, lungs = 0, heart = 0) => ({ id, stats: { cancer, lungs, heart, repro: 0, addict: 0 } });
const fake = list => { const m = new Map(list.map(c => [c.id, c])); return id => m.get(id); };
/** A game with these hands and catalysts (no shuffle, no draw). */
const fixed = (hp, he, p = [], e = [], more = {}) => {
  const { fx, mem } = newHand([], [], rng(1), { p, e });
  return { p: [], e: [], hand: { p: [...hp], e: [...he] }, pot: [], turn: 7, att: 'p', over: null, ...(fx && { fx, mem }), ...more };
};
/** What a printed value becomes, for the player's side. */
const val = (printed, stat, p, { e = [], att = 'p', turn = 7, mem = {} } = {}) => {
  const h = fixed([], [], p, e, { att, turn });
  if (h.mem) Object.assign(h.mem.p, mem);
  return worth(h, 'p', printed, stat).v;
};
const fight = (v, w, stat, p, e = [], att = 'p') => compare(fixed([], [], p, e, { att }), 'p', stat, v, w).d;

test('catalysts: 15, with ids and numbers of their own, a price and texts', () => {
  assert.equal(CATALYSTS.length, 15);
  assert.equal(CATALYSTS.filter(c => c.rule).length, 6);
  assert.equal(new Set(CATALYSTS.map(c => c.id)).size, 15);
  // The numbers are in the QR: they never change.
  assert.deepEqual([...CATALYSTS].sort((a, b) => a.n - b.n).map(c => [c.n, c.id]), ['inalazione', 'combustione', 'bioaccumulo', 'filtro', 'soglia', 'latenza', 'reazione', 'miscela', 'residuo',
    'emivita', 'equilibrio', 'respiro', 'saturazione', 'assuefazione', 'ormesi'].map((id, i) => [i + 1, id]));
  // In the list they go by price.
  assert.equal(CATALYSTS[0].price, 50);
  assert.ok(CATALYSTS.every((c, i) => !i || c.price >= CATALYSTS[i - 1].price));
  assert.deepEqual(Object.keys(CATALYST_PRICES).sort(), CATALYSTS.map(c => c.id).sort());
  assert.equal(CATALYSTS.filter(c => !c.rule).reduce((s, c) => s + c.price, 0), 1150);
  assert.equal(CATALYSTS.filter(c => c.rule).reduce((s, c) => s + c.price, 0), 850);
  for (const c of CATALYSTS) {
    assert.equal(catalystNo(c.n), c);
    assert.equal(c.set, 1);
    assert.ok(!catalystName(c.id).includes('.') && !catalystText(c.id).includes('{'), c.id);
  }
  assert.equal(catalystText('combustione'), 'Le tue carte hanno +1 nei primi 5 turni.');
  assert.equal(catalystOf('apnea'), undefined);
});

test('catalysts: the same game as the simulator, turn by turn', () => {
  const { turns } = checkFx(3000);
  assert.ok(turns > 30000);
});

test('catalysts: without any, the game has nothing more than before', () => {
  const none = newHand([1, 2, 3, 4], [5, 6, 7, 8], rng(3));
  assert.deepEqual(Object.keys(none), ['p', 'e', 'hand', 'pot', 'turn', 'att', 'over']);
  assert.deepEqual(newHand([1, 2, 3, 4], [5, 6, 7, 8], rng(3), { p: [], e: [] }), none);
  assert.deepEqual(newHand([1, 2, 3, 4], [5, 6, 7, 8], rng(3), { p: ['apnea'] }), none); // unknown
  assert.deepEqual([rulesOf(none), turnsOf(none)], [[], HAND_TURNS]);
  const by = fake([card(1, 3), card(2, 2)]), h = fixed([1], [2]);
  const r = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([r.pv, r.ev, r.pp, r.ep, r.back, r.acted], [3, 2, 3, 2, null, []]);
});

test('catalysts: Inalazione, lungs +1 in defence', () => {
  assert.equal(val(3, 'lungs', ['inalazione'], { att: 'e' }), 4);
  assert.equal(val(3, 'lungs', ['inalazione']), 3);
  assert.equal(val(3, 'cancer', ['inalazione'], { att: 'e' }), 3);
});

test('catalysts: Combustione in turns 1-5, Bioaccumulo in the last 5 and in the tie-break', () => {
  assert.deepEqual([0, 4, 5].map(turn => val(3, 'heart', ['combustione'], { turn })), [4, 4, 3]);
  assert.deepEqual([14, 15, 19, 22].map(turn => val(3, 'heart', ['bioaccumulo'], { turn })), [3, 4, 4, 4]);
  // With Emivita, whoever has it, the last ones are 8-12.
  assert.deepEqual([6, 7, 11].map(turn => val(3, 'heart', ['bioaccumulo'], { turn, e: ['emivita'] })), [3, 4, 4]);
});

test('catalysts: Filtro, the attacker\'s cancer 1 less when its owner defends', () => {
  assert.equal(val(3, 'cancer', [], { e: ['filtro'] }), 2);
  assert.equal(val(3, 'cancer', [], { e: ['filtro'], att: 'e' }), 3);
  assert.equal(val(3, 'lungs', [], { e: ['filtro'] }), 3);
  assert.equal(val(1, 'cancer', [], { e: ['filtro'] }), 0);
  // Both have it: each on the other's attacks only.
  const h = fixed([], [], ['filtro'], ['filtro']);
  assert.deepEqual([worth(h, 'p', 4, 'cancer').v, worth(h, 'e', 4, 'cancer').v], [3, 4]);
});

test('catalysts: Dose soglia, a 1 or a 2 is worth 3 in attack, before the bonuses whatever its slot', () => {
  assert.deepEqual([1, 2, 3, 4].map(v => val(v, 'cancer', ['soglia'])), [3, 3, 3, 4]);
  assert.equal(val(1, 'lungs', ['soglia']), 3);
  assert.equal(val(1, 'heart', ['soglia']), 1);
  assert.equal(val(1, 'cancer', ['soglia'], { att: 'e' }), 1);
  for (const p of [['soglia', 'combustione'], ['combustione', 'soglia']]) assert.equal(val(2, 'cancer', p, { turn: 0 }), 4);
});

test('catalysts: a 0 stays 0, nothing goes over 5; the bonuses add up before the other\'s -1', () => {
  const all = ['combustione', 'reazione', 'miscela', 'soglia', 'bioaccumulo', 'inalazione'];
  for (const { id } of STATS) for (const att of ['p', 'e']) assert.equal(val(0, id, all, { att, turn: 0, mem: { run: 4 } }), 0);
  assert.equal(val(5, 'cancer', ['combustione', 'reazione'], { turn: 0, mem: { run: 2 } }), 5);
  assert.equal(val(5, 'cancer', ['combustione'], { turn: 0, e: ['filtro'] }), 5);
  assert.equal(val(5, 'cancer', [], { turn: 0, e: ['filtro'] }), 4);
  // Told: what moved the value, in order; not a +1 on a 5 with nothing against it.
  const by = (p, e, v) => worth(fixed([], [], p, e, { turn: 0 }), 'p', v, 'cancer').by;
  assert.deepEqual(by(['combustione', 'soglia'], ['filtro', 'saturazione'], 2), [{ id: 'soglia', side: 'p' }, { id: 'combustione', side: 'p' }, { id: 'filtro', side: 'e' }]);
  assert.deepEqual(by(['combustione'], [], 5), []);
  assert.deepEqual(by(['combustione'], ['filtro'], 5), [{ id: 'combustione', side: 'p' }, { id: 'filtro', side: 'e' }]);
});

test('catalysts: Latenza, one point less with cancer is a tie, in attack and in defence', () => {
  for (const att of ['p', 'e']) {
    assert.equal(fight(3, 4, 'cancer', ['latenza'], [], att), 0);
    assert.equal(fight(4, 3, 'cancer', [], ['latenza'], att), 0);
  }
  assert.equal(fight(2, 4, 'cancer', ['latenza']), -1);
  assert.equal(fight(4, 3, 'cancer', ['latenza']), 1); // its own point more still wins
  assert.equal(fight(3, 4, 'lungs', ['latenza']), -1);
  // With Equilibrio that tie goes to the defender: Latenza is worth a win there, nothing in attack.
  assert.equal(fight(3, 4, 'cancer', ['latenza', 'equilibrio'], [], 'e'), 1);
  assert.equal(fight(3, 4, 'cancer', ['latenza', 'equilibrio'], [], 'p'), -1);
});

test('catalysts: Reazione a catena, +1 from two turns won in a row until one is not won', () => {
  const by = fake([card(1, 5), card(2, 1), card(3, 5), card(4, 1), card(5, 3), card(6, 3), card(7, 4), card(8, 3)]);
  const h = fixed([1, 3, 5, 7], [2, 4, 6, 8], ['reazione'], []);
  playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.equal(valueOf(h, 'p', by(7), 'cancer'), 4);
  playHand(h, { a: 3, stat: 'cancer', d: 4 }, by);
  assert.equal(h.mem.p.run, 2);
  assert.equal(valueOf(h, 'p', by(5), 'cancer'), 4);
  const r = playHand(h, { a: 5, stat: 'cancer', d: 6 }, by); // 3+1 against 3
  assert.deepEqual([r.pp, r.pv, r.ev, r.win, r.acted], [3, 4, 3, 'p', [{ id: 'reazione', side: 'p' }]]);
  const k = fixed([5], [6], ['reazione'], ['latenza'], { mem: { p: { ...newMem(), run: 2 }, e: newMem() } });
  assert.equal(playHand(k, { a: 5, stat: 'cancer', d: 6 }, by).win, null); // a tie
  assert.equal(k.mem.p.run, 0);
});

test('catalysts: Miscela, +1 the first time a statistic attacks', () => {
  const by = fake([card(1, 3, 2), card(2, 3), card(3, 3, 2), card(4, 1)]);
  const h = fixed([1, 3], [2, 4], ['miscela']);
  assert.equal(playHand(h, { a: 1, stat: 'cancer', d: 2 }, by).pv, 4);
  assert.deepEqual([valueOf(h, 'p', by(3), 'cancer'), valueOf(h, 'p', by(3), 'lungs')], [3, 3]);
  h.att = 'e';
  assert.equal(valueOf(h, 'p', by(3), 'lungs'), 2); // only in attack
});

test('catalysts: Residuo, the first pot lost gives back the first card put there, once', () => {
  const by = fake([card(1, 3), card(2, 3), card(3, 2), card(4, 2), card(5, 1), card(6, 5), card(7, 3), card(8, 3), card(9, 1), card(10, 5)]);
  const h = fixed([1, 3, 5, 7, 9], [2, 4, 6, 8, 10], ['residuo']);
  h.att = 'e';
  playHand(h, { a: 2, stat: 'cancer', d: 1 }, by);
  playHand(h, { a: 3, stat: 'cancer', d: 4 }, by);
  const r = playHand(h, { a: 6, stat: 'cancer', d: 5 }, by);
  assert.deepEqual([r.win, r.pot, r.back, r.acted], ['e', 4, 1, [{ id: 'residuo', side: 'p' }]]);
  assert.deepEqual([h.hand.p, h.hand.e, h.e], [[7, 9, 1], [8, 10, 6], [5, 2, 4, 3]]);
  // The second pot is lost whole.
  playHand(h, { a: 8, stat: 'cancer', d: 7 }, by);
  h.att = 'e';
  const r2 = playHand(h, { a: 10, stat: 'cancer', d: 9 }, by);
  assert.deepEqual([r2.pot, r2.back, r2.acted], [2, null, []]);
  assert.equal(cardsOf(h, 'p') + cardsOf(h, 'e') + h.pot.length * 2, 10);
  // It keeps in the game who would have been left without cards.
  const k = fixed([5], [6], ['residuo'], [], { pot: [[1, 2]], att: 'e' });
  playHand(k, { a: 6, stat: 'cancer', d: 5 }, by);
  assert.deepEqual([k.over, k.hand.p], [null, [1]]);
});

test('catalysts: a rule holds for both, once, whoever has it', () => {
  for (const [p, e] of [[['emivita'], []], [[], ['emivita']], [['emivita'], ['emivita']]]) {
    const h = newHand([], [], rng(1), { p, e });
    assert.deepEqual([rulesOf(h), turnsOf(h), h.fx.p, h.fx.e], [['emivita'], N.emivita, [], []]);
  }
  assert.deepEqual(rulesOf(newHand([], [], rng(1), { p: ['ormesi', 'respiro'], e: ['respiro', 'equilibrio', 'filtro'] })), ['ormesi', 'respiro', 'equilibrio']);
});

test('catalysts: Emivita, the game ends after 12 turns; with as many cards, the next one won', () => {
  const by = fake([card(1, 3), card(2, 1), card(3, 3), card(4, 1), card(5, 1)]);
  const h = fixed([1, 3], [2, 4], ['emivita'], [], { turn: 11 });
  const r = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([h.over, r.acted], ['p', [{ id: 'emivita', side: null }]]);
  const k = fixed([1], [2, 4, 5], ['emivita'], [], { turn: 11 });
  playHand(k, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.equal(k.over, null);
  playHand(k, { a: 1, stat: 'cancer', d: 4 }, by);
  assert.equal(k.over, 'p');
});

test('catalysts: Equilibrio, ties go to the defender, and nothing goes to the pot', () => {
  const by = fake([card(1, 3), card(2, 3)]), h = fixed([1], [2], ['equilibrio'], ['equilibrio']);
  const r = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([r.win, h.pot, r.acted], ['e', [], [{ id: 'equilibrio', side: null }]]);
});

test('catalysts: Respiro, the attack changes side after every turn, won or not', () => {
  const by = fake([card(1, 3), card(2, 1), card(3, 3), card(4, 3), card(5), card(6)]), h = fixed([1, 3, 5], [2, 4, 6], [], ['respiro']);
  const r = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([r.win, h.att, r.acted], ['p', 'e', [{ id: 'respiro', side: null }]]);
  const tie = playHand(h, { a: 4, stat: 'cancer', d: 3 }, by);
  assert.deepEqual([h.att, tie.acted], ['p', []]); // as it would have been anyway
});

test('catalysts: Saturazione, cancer 4 at most, after every bonus', () => {
  assert.equal(val(5, 'cancer', ['saturazione']), 4);
  assert.equal(val(4, 'cancer', ['saturazione', 'combustione'], { turn: 0 }), 4);
  assert.equal(val(5, 'lungs', ['saturazione']), 5);
  assert.equal(val(5, 'cancer', ['saturazione'], { e: ['filtro'] }), 4); // 5-1, not 4-1
});

test('catalysts: Assuefazione, each side counts its attacks in a row; suspended when it would leave nothing', () => {
  const by = fake([card(1, 3, 2), card(2, 4), card(3), card(4, 5)]), h = fixed([1, 2], [4], ['assuefazione']);
  h.mem.p.row = { stat: 'cancer', n: 1 };
  assert.deepEqual(playable(h, 'p', by(1), by), ['cancer', 'lungs']);
  h.mem.p.row.n = 2;
  assert.deepEqual(playable(h, 'p', by(1), by), ['lungs']);
  assert.deepEqual(playable(h, 'p', by(2), by), []); // another card of the hand can
  assert.deepEqual(playable(h, 'e', by(4), by), ['cancer']);
  assert.throws(() => playHand(h, { a: 2, stat: 'cancer', d: 4 }, by));
  h.hand.p = [2, 3];
  assert.deepEqual(playable(h, 'p', by(2), by), ['cancer']);
  playHand(h, { a: 2, stat: 'cancer', d: 4 }, by);
  assert.deepEqual(h.mem.p.row, { stat: 'cancer', n: 3 });
  // The computer at random never picks the card that cannot be played.
  const k = fixed([1, 2], [4], ['assuefazione']);
  k.mem.p.row = { stat: 'cancer', n: 2 };
  for (let i = 0; i < 40; i++) assert.deepEqual(cpuAttack([1, 2], 'rand', rng(i), null, by, k), { a: 1, stat: 'lungs' });
});

test('catalysts: Assuefazione, another statistic frees the one that was blocked', () => {
  const by = fake([1, 2, 3, 4].map(id => card(id, 5, 5)).concat([5, 6, 7, 8].map(id => card(id, 1, 1))));
  const h = fixed([1, 2, 3, 4], [5, 6, 7, 8], ['assuefazione']);
  const attack = stat => playHand(h, { a: h.hand.p[0], stat, d: h.hand.e[0] }, by), can = () => playable(h, 'p', by(h.hand.p[0]), by);
  attack('cancer');
  assert.deepEqual(can(), ['cancer', 'lungs']);
  attack('cancer');
  assert.deepEqual(can(), ['lungs']);
  attack('lungs');
  assert.deepEqual(can(), ['cancer', 'lungs']);
});

test('catalysts: Ormesi, a 1 beats a 5, on the values the effects have changed', () => {
  assert.deepEqual([fight(1, 5, 'heart', ['ormesi']), fight(5, 1, 'heart', ['ormesi']), fight(1, 4, 'heart', ['ormesi']), fight(2, 5, 'heart', ['ormesi'])], [1, -1, -1, -1]);
  const by = fake([card(1, 2), card(2, 5), card(3, 1)]);
  // 2-1 = 1 beats 5; 1 in the last turns is a 2 and loses.
  const h = fixed([1], [2], [], ['ormesi', 'filtro']);
  const r = playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  assert.deepEqual([r.win, r.pp, r.pv, r.acted], ['p', 2, 1, [{ id: 'filtro', side: 'e' }, { id: 'ormesi', side: null }]]);
  const k = fixed([3], [2], ['ormesi', 'bioaccumulo'], [], { turn: 18 });
  assert.equal(playHand(k, { a: 3, stat: 'cancer', d: 2 }, by).win, 'e');
  // Saturazione leaves no 5 in cancer.
  assert.equal(playHand(fixed([3], [2], ['ormesi', 'saturazione']), { a: 3, stat: 'cancer', d: 2 }, by).win, 'e');
});

test('catalysts: the computer reads the values with the effects', () => {
  const by = fake([card(1, 3, 5), card(2, 4), card(3, 2, 4)]), odds = winOdds([1, 2, 3].map(by));
  // Against cancer 4, Latenza makes a tie of the 3; without it every card loses, and the cheapest is given up.
  const h = fixed([2], [1, 3], [], ['latenza']);
  assert.equal(cpuDefend([1, 3], 'cancer', 4, 'smart', rng(1), by, h), 1);
  assert.equal(cpuDefend([1, 3], 'cancer', 4, 'smart', rng(1), by), 3);
  // Miscela makes 5 of both 4s: the card with the lower total. With cancer already used, only of the lungs.
  const k = fixed([1], [2, 3], [], ['miscela'], { att: 'e' });
  assert.deepEqual(cpuAttack([2, 3], 'high', rng(1), odds, by, k), { a: 2, stat: 'cancer' });
  k.mem.e.used.cancer = 1;
  assert.deepEqual(cpuAttack([2, 3], 'high', rng(1), odds, by, k), { a: 3, stat: 'lungs' });
});

test('catalysts: a game can be saved and goes on the same', () => {
  const by = fake([card(1, 5), card(2, 1), card(3, 5, 1), card(4, 1), card(5, 3), card(6, 3)]);
  const h = fixed([1, 3, 5], [2, 4, 6], ['reazione', 'miscela', 'respiro'], ['residuo']);
  playHand(h, { a: 1, stat: 'cancer', d: 2 }, by);
  const saved = JSON.parse(JSON.stringify(h));
  assert.deepEqual(saved, h);
  const mv = { a: 4, stat: 'cancer', d: 3 };
  assert.deepEqual(playHand(saved, mv, by), playHand(h, mv, by));
  assert.deepEqual(saved, h);
});

test('catalysts: the enemies have those of the study, none while the switch is off', () => {
  const all = [...ENEMIES, ...BOSSES];
  assert.deepEqual(Object.fromEntries(all.map(en => [en.id, catalystsOf(en, true)])), BATTLE_FX);
  assert.deepEqual(ENEMIES.map(en => catalystsOf(en, true).length), [0, 0, 0, 0, 1, 1, 2, 2, 3]);
  for (const en of BOSSES) assert.equal(catalystsOf(en, true).length, 3);
  for (const en of all) assert.ok(catalystsOf(en, true).every(catalystOf) && !catalystsOf(en, false).length, en.id);
  assert.equal(CATALYSTS_ON, true); // since the reset of the collection
});

test('catalysts: those that stay lit, for as long as they hold and whoever attacks', () => {
  const by = fake([card(1, 3, 2), card(2, 4), card(4, 5)]), on = h => lasting(h, by).map(x => `${x.id} ${x.side}`);
  const at = (turn, att = 'p', more = {}) => on(fixed([1, 2], [4], ['combustione', 'bioaccumulo', 'filtro'], ['combustione'], { turn, att, ...more }));
  for (const att of ['p', 'e']) {
    for (const turn of [0, N.combustione - 1]) assert.deepEqual(at(turn, att), ['combustione p', 'combustione e']);
    assert.deepEqual(at(N.combustione, att), []);
    assert.deepEqual(at(HAND_TURNS - N.bioaccumulo - 1, att), []);
    for (const turn of [HAND_TURNS - N.bioaccumulo, HAND_TURNS]) assert.deepEqual(at(turn, att), ['bioaccumulo p']);
  }
  assert.deepEqual(at(0, 'p', { over: 'p' }), []);
  assert.deepEqual(on(fixed([1], [4])), []);
  const r = fixed([1, 2], [4], ['reazione']);
  r.mem.p.run = N.reazione - 1;
  assert.deepEqual(on(r), []);
  r.mem.p.run = N.reazione;
  assert.deepEqual(on(r), ['reazione p']);
  // Assuefazione: while it forbids the attacker a statistic, not when it is suspended.
  const a = fixed([1, 2], [4], ['assuefazione']);
  assert.deepEqual(on(a), []);
  a.mem.p.row = { stat: 'cancer', n: N.assuefazione };
  assert.deepEqual(on(a), ['assuefazione null']);
  assert.deepEqual(on({ ...a, att: 'e' }), []);
  a.hand.p = [2];
  assert.deepEqual(on(a), []);
});
