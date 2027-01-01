import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { options } from '../js/battle.js';
import { cardIndex } from '../js/cards.js';
import { PROTO, FOE, MARKS, b45encode, b45decode, makeOffer, encode, decode, pairError, newMatch, isA, matchCards, replay, checkCode, stateHash, cardOfMark, canAttack, protoOf, matchCatalysts } from '../js/pvp.js';
import { playable } from '../js/hand.js';
import { HAND_SIZE, CATALYSTS_ON } from '../js/appsettings.js';
import { DECK_SIZE, DECK_NAME_MAX } from '../js/appsettings.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const byId = id => catalog.find(c => c.id === id);
const deck = ids => ids.map(byId);
const DA = [1, 7, 21, 29, 31, 55, 56, 33];
const DB = [2, 7, 22, 30, 40, 50, 60, 33]; // 7 and 33 are in both decks

/** The two phones: each has its own offer as "mine". */
function phones(nA = 10, nB = 20) {
  const a = makeOffer(deck(DA), 'Metalli', nA), b = makeOffer(deck(DB), '', nB);
  return [newMatch(a, b), newMatch(b, a)];
}

/** The move said aloud on A's phone: the attacker's first card in hand and its first option, the defender's last card
 *  (the same move is then tapped on B's phone). */
function pick(m) {
  const b = replay(m), map = matchCards(m), att = b.att, def = att === 'p' ? 'e' : 'p';
  const a = b.hand[att][0], d = b.hand[def].at(-1);
  return [b.mark[a], options(map.get(a))[0], b.mark[d]];
}

test('pvp: base45 round trip, and garbage refused', () => {
  for (const bytes of [[], [0], [255], [0, 0], [255, 255], [1, 2, 3, 4, 5], Array.from({ length: 90 }, (_, i) => i * 7 % 256)]) {
    assert.deepEqual([...b45decode(b45encode(bytes))], bytes);
  }
  assert.equal(b45encode([65, 66]), 'BB8'); // RFC 9285: "AB" -> "BB8"
  assert.equal(b45decode('abc'), null);     // lowercase is not base45
  assert.equal(b45decode('GGW'), null);     // above 65535
  assert.equal(b45decode('A'), null);       // a lone character
});

test('pvp: an offer survives the QR text, name and statistics included', () => {
  for (const name of ['', 'Metalli', 'Ñandú – più è', 'x'.repeat(DECK_NAME_MAX)]) {
    const o = makeOffer(deck(DA), name, 0xfedcba98);
    const text = encode(o);
    assert.match(text, /^QP[0-9A-Z $%*+\-./:]+$/); // the QR's alphanumeric mode
    assert.deepEqual(decode(text).offer, o);
  }
  // Small: a quick QR to read (short name: 40 bytes, ~62 characters).
  assert.ok(encode(makeOffer(deck(DA), 'Metalli', 1)).length < 80);
  // The name is cut to the deck name's limit.
  assert.equal(makeOffer(deck(DA), 'y'.repeat(30), 1).name.length, DECK_NAME_MAX);
});

test('pvp: other codes, damaged codes and other versions are refused', () => {
  const text = encode(makeOffer(deck(DA), 'Metalli', 5));
  assert.deepEqual(decode('https://example.com'), { err: 'invalid' });
  assert.deepEqual(decode(''), { err: 'invalid' });
  assert.deepEqual(decode(text.slice(0, -3)), { err: 'invalid' });
  assert.deepEqual(decode(text + '00'), { err: 'invalid' });
  // Same layout, another protocol version.
  const bytes = b45decode(text.slice(2)); bytes[0] = PROTO + 1;
  assert.deepEqual(decode('QP' + b45encode(bytes)), { err: 'version' });
  // A repeated card, a card 0, a statistic of 7.
  const dup = b45decode(text.slice(2)); dup[6] = dup[5];
  assert.deepEqual(decode('QP' + b45encode(dup)), { err: 'invalid' });
  const zero = b45decode(text.slice(2)); zero[5] = 0;
  assert.deepEqual(decode('QP' + b45encode(zero)), { err: 'invalid' });
  const seven = b45decode(text.slice(2)); seven[5 + DECK_SIZE + 2] |= 0xe0; // after the ids and the versions
  assert.deepEqual(decode('QP' + b45encode(seven)), { err: 'invalid' });
});

test('pvp: roles by nonce; your own QR is refused', () => {
  const [ma, mb] = phones();
  assert.equal(isA(ma), true);
  assert.equal(isA(mb), false);
  assert.equal(pairError(ma.mine, ma.theirs), null);
  assert.equal(pairError(ma.mine, decode(encode(ma.mine)).offer), 'self');
});

test('pvp: the two phones play the same game, each from its own side', () => {
  let [ma, mb] = phones();
  // A attacks first in the first game: "me" on A's phone, "the other" on B's.
  assert.equal(replay(ma).att, 'p');
  assert.equal(replay(mb).att, 'e');
  let turns = 0;
  for (;;) {
    const ba = replay(ma), bb = replay(mb);
    assert.deepEqual(checkCode(ba, true), checkCode(bb, false), `turn ${turns}`);
    // The same decks, with the ids seen from the other side.
    const flip = id => id >= FOE ? id - FOE : id + FOE;
    assert.deepEqual(ba.p, bb.e.map(flip));
    assert.deepEqual(ba.e, bb.p.map(flip));
    assert.deepEqual(ba.hand.p, bb.hand.e.map(flip));
    assert.deepEqual(ba.hand.e, bb.hand.p.map(flip));
    for (const id of [...ba.hand.p, ...ba.hand.e]) assert.equal(ba.mark[id], bb.mark[flip(id)]);
    assert.equal(ba.att === 'p', bb.att === 'e');
    if (ba.over) { assert.equal(ba.over === 'p', bb.over === 'e'); break; }
    const k = pick(ma);
    ma = { ...ma, moves: [...ma.moves, k] };
    mb = { ...mb, moves: [...mb.moves, k] };
    turns++;
  }
  assert.ok(turns > 0);
  // Both decks hold cards 7 and 33: each copy stays with its own side's id.
  const end = replay(ma), all = [...end.p, ...end.e, ...end.hand.p, ...end.hand.e];
  assert.equal(all.length + end.pot.length * 2, DECK_SIZE * 2);
});

test('pvp: a different tap shows a different code; undo is replaying one move less', () => {
  const [ma, mb] = phones();
  const hash = (m, moves) => stateHash(replay({ ...m, moves }), true);
  // The first turn where tapping another defender's card changes the game (the code covers the marks in hand too).
  let moves = [], wrong = null;
  while (!wrong) {
    const k = pick({ ...ma, moves });
    wrong = [0, 1, 2].filter(x => x !== k[2]).map(x => [k[0], k[1], x])
      .find(w => { try { return hash(ma, [...moves, w]) !== hash(ma, [...moves, k]); } catch (e) { return false; } });
    if (wrong) {
      assert.notDeepEqual(checkCode(replay({ ...ma, moves: [...moves, k] }), true), checkCode(replay({ ...mb, moves: [...moves, wrong] }), false));
      // Undo: one move less is the game as it was before that turn.
      assert.deepEqual(replay({ ...ma, moves: [...moves, k].slice(0, -1) }), replay({ ...ma, moves }));
    }
    moves = [...moves, k];
  }
});

test('pvp: a rematch shuffles again, and the other player starts', () => {
  const [ma, mb] = phones();
  const r1a = replay({ ...ma, game: 1 }), r1b = replay({ ...mb, game: 1 });
  assert.equal(r1a.att, 'e'); // B starts
  assert.equal(r1b.att, 'p');
  assert.deepEqual(checkCode(r1a, true), checkCode(r1b, false));
  assert.notDeepEqual(r1a.p, replay(ma).p);
});

test('pvp: the statistics of the offer count, not the local catalogue', () => {
  const [ma] = phones();
  // The other's phone had another catalogue: its card 2 has cancer 6 in its offer.
  const theirs = { ...ma.theirs, cards: ma.theirs.cards.map(c => c.id === 2 ? { ...c, stats: { ...c.stats, cancer: 5 } } : c) };
  const m = { ...ma, theirs };
  const card = matchCards(m).get(2 + FOE);
  assert.equal(card.stats.cancer, 5);
  assert.equal(matchCards(m).get(2), undefined); // card 2 is not in my deck
});

test('pvp: the marks of a hand are all different, and a card keeps its own until played', () => {
  let [ma] = phones();
  for (let turn = 0; turn < 12; turn++) {
    const b = replay(ma);
    if (b.over) break;
    for (const side of ['p', 'e']) {
      const ks = b.hand[side].map(id => b.mark[id]);
      assert.equal(new Set(ks).size, ks.length);
      assert.ok(ks.every(k => k >= 0 && k < MARKS.length));
      if (b.hand[side].length === HAND_SIZE) assert.deepEqual([...ks].sort(), [0, 1, 2]);
    }
    const k = pick(ma), next = replay({ ...ma, moves: [...ma.moves, k] });
    // The cards not played keep their marks; the attacker's card drawn takes the mark of the one played.
    const played = cardOfMark(b, b.att, k[0]);
    for (const id of b.hand[b.att]) if (id !== played && next.hand[b.att].includes(id)) assert.equal(next.mark[id], b.mark[id]);
    const drawn = next.hand[b.att].filter(id => !b.hand[b.att].includes(id));
    if (drawn.length === 1 && b.hand[b.att].length === HAND_SIZE) assert.equal(next.mark[drawn[0]], k[0]);
    ma = { ...ma, moves: [...ma.moves, k] };
  }
});

test('pvp: a move with a mark not in hand, or a statistic the card cannot play, does not replay', () => {
  const [ma] = phones();
  const b = replay(ma), map = matchCards(ma);
  const a = b.hand[b.att][0], bad = ['cancer', 'lungs', 'heart', 'repro', 'addict'].find(k => !options(map.get(a)).includes(k));
  assert.throws(() => replay({ ...ma, moves: [[3, options(map.get(a))[0], 0]] }));
  if (bad) assert.throws(() => replay({ ...ma, moves: [[b.mark[a], bad, 0]] }));
  assert.equal(newMatch(ma.mine, ma.theirs).proto, PROTO);
});

test('pvp: the defender can tell a move that cannot be played before turning the card', () => {
  const STATS = ['cancer', 'lungs', 'heart', 'repro', 'addict'];
  let [, mb] = phones(), no = 0;
  for (let turn = 0; turn < 12; turn++) {
    const h = replay(mb), map = matchCards(mb), look = id => map.get(id);
    if (h.over) break;
    const d = h.mark[h.hand[h.att === 'p' ? 'e' : 'p'][0]];
    // The same answer as playing it.
    for (const am of [0, 1, 2, 3]) for (const stat of STATS) {
      const can = canAttack(h, am, stat, look), play = () => replay({ ...mb, moves: [...mb.moves, [am, stat, d]] });
      if (can) play(); else { assert.throws(play); no++; }
    }
    mb = { ...mb, moves: [...mb.moves, pick(mb)] };
  }
  assert.ok(no > 0);
  // A card all at 0 plays Cancro, as in the pile.
  const h = { att: 'e', hand: { p: [], e: [5] }, mark: { 5: 1 } }, zero = () => ({ stats: {} });
  assert.equal(canAttack(h, 1, 'cancer', zero), true);
  assert.equal(canAttack(h, 1, 'lungs', zero), false);
});

test('pvp: a card turned but not answered yet changes nothing of the game', () => {
  const [ma] = phones();
  assert.deepEqual(replay({ ...ma, turned: [0, 'cancer'] }), replay(ma));
});

test('pvp: an alternative card stays one on the other phone, and the check code still matches', () => {
  const all = cardIndex(catalog), A = [1080, 7, 21, 29, 1031, 55, 56, 33], B = [2, 1007, 22, 30, 40, 50, 60, 33];
  const a = makeOffer(A.map(all), 'Neon', 10), b = makeOffer(B.map(all), '', 20);
  assert.deepEqual(decode(encode(a)).offer, a);
  assert.deepEqual(decode(encode(b)).offer.cards.map(c => c.id), B);
  assert.ok(encode(a).length < 84);
  const ma = newMatch(a, decode(encode(b)).offer), mb = newMatch(b, decode(encode(a)).offer);
  assert.deepEqual(matchCards(ma).get(1007 + FOE).stats, matchCards(mb).get(1007).stats);
  for (let i = 0; i < 6; i++) {
    const ba = replay(ma), bb = replay(mb);
    assert.deepEqual(checkCode(ba, true), checkCode(bb, false), `turn ${i}`);
    assert.deepEqual(ba.p.map(id => id % FOE), bb.e.map(id => id % FOE));
    const mv = pick(ma);
    ma.moves.push(mv); mb.moves.push(mv);
  }
  // The normal card in its place gives another code: the two phones would not show the same card.
  const other = newMatch(makeOffer([1, ...A.slice(1)].map(all), 'Neon', 10), b);
  assert.notEqual(stateHash(replay(other), true), stateHash(replay(newMatch(a, b)), true));
});

test('pvp: the secret card too, in as many characters', () => {
  const all = cardIndex(catalog), ids = [2080, 7, 21, 29, 1031, 55, 56, 33], offer = makeOffer(ids.map(all), '', 10);
  assert.deepEqual(decode(encode(offer)).offer, offer);
  assert.equal(encode(offer).length, encode(makeOffer([80, ...ids.slice(1)].map(all), '', 10)).length);
  assert.deepEqual(decode(encode(makeOffer([80, 2080, ...ids.slice(2)].map(all), '', 3))), { err: 'invalid' }); // nicotine twice
});

test('pvp: both versions of a card in a deck, or a version that does not exist, are refused', () => {
  const all = cardIndex(catalog), text = encode(makeOffer([7, 1007, 21, 29, 31, 55, 56, 33].map(all), '', 3));
  assert.deepEqual(decode(text), { err: 'invalid' });
  const bytes = b45decode(encode(makeOffer(deck(DA), '', 3)).slice(2));
  bytes[5 + DECK_SIZE] |= 0xc0;
  assert.deepEqual(decode('QP' + b45encode(bytes)), { err: 'invalid' });
});

/* ---- catalysts (N3): the switch is passed as true ---- */
const CA = ['residuo', 'miscela', 'respiro'], CB = ['filtro', 'assuefazione'];
const offers = (a, b, on = true) => [makeOffer(deck(DA), 'Metalli', 10, a, on), makeOffer(deck(DB), '', 20, b, on)];

test('pvp: with the switch off the QR is the one from before them, catalysts or not', () => {
  assert.deepEqual([PROTO, protoOf(false), protoOf(true)], [protoOf(CATALYSTS_ON), 11, 13]);
  const [a] = offers(CA, [], false);
  assert.deepEqual(a, { nonce: 10, name: 'Metalli', cards: a.cards });
  // The same characters as before N3 (but the version, 11: the points of the deck).
  assert.equal(encode(a, false), 'QPQH1000-B1D+0UU36:6X74V10OQ0LB0HWGARHV92MU4I60O-07$CAECXVD');
  assert.deepEqual(newMatch(a, a, false).proto, 11);
});

test('pvp: the catalysts travel in the QR, and only a good list is accepted', () => {
  for (const cats of [[], ['ormesi'], CB, CA]) {
    const [o] = offers(cats, []), text = encode(o, true);
    assert.deepEqual(decode(text, true).offer, { ...o, cats });
    assert.ok(text.length < 80);
    assert.deepEqual(decode(text, false), { err: 'version' });
  }
  assert.deepEqual(decode(encode(offers([], [], false)[0], false), true), { err: 'version' });
  const at = 5 + DECK_SIZE + 2 + 15, good = b45decode(encode(offers(CA, [])[0], true).slice(2));
  const read = (...slots) => { const b = [...good]; b.splice(at, 3, ...slots); return decode('QP' + b45encode(b), true); };
  assert.deepEqual(read(4, 14, 0).offer.cats, CB);
  for (const bad of [[4, 4, 0], [16, 0, 0], [255, 1, 2], [0, 4, 0], [4, 0, 5]]) assert.deepEqual(read(...bad), { err: 'invalid' }, bad.join());
});

test('pvp: with catalysts the two phones stay in step, memory included; undo goes back to it', () => {
  const flip = id => id >= FOE ? id - FOE : id + FOE;
  let acted = 0;
  for (let game = 0; game < 6; game++) {
    const [a, b] = offers(CA, CB);
    const ma = { ...newMatch(a, decode(encode(b, true), true).offer, true), game }, mb = { ...newMatch(b, decode(encode(a, true), true).offer, true), game };
    assert.deepEqual([ma.proto, matchCatalysts(ma), matchCatalysts(mb)], [13, { p: CA, e: CB }, { p: CB, e: CA }]);
    for (let turn = 0; ; turn++) {
      const ba = replay(ma), bb = replay(mb), look = id => matchCards(ma).get(id);
      assert.deepEqual(checkCode(ba, true), checkCode(bb, false), `turn ${turn}`);
      assert.deepEqual([ba.fx.p, ba.fx.e, ba.fx.rules], [bb.fx.e, bb.fx.p, bb.fx.rules]);
      assert.deepEqual([ba.mem.p, ba.mem.e], [bb.mem.e, bb.mem.p]);
      assert.deepEqual([ba.p, ba.hand.e], [bb.e.map(flip), bb.hand.p.map(flip)]);
      if (ba.over) { acted += ba.mem.p.back; break; }
      const id = ba.hand[ba.att].find(x => playable(ba, ba.att, look(x), look).length), d = ba.hand[ba.att === 'p' ? 'e' : 'p'][0];
      const mv = [ba.mark[id], playable(ba, ba.att, look(id), look)[0], ba.mark[d]];
      const next = replay({ ...ma, moves: [...ma.moves, mv] });
      assert.deepEqual(replay({ ...ma, moves: [...ma.moves, mv].slice(0, -1) }), ba);
      assert.notEqual(stateHash(next, true), stateHash(ba, true));
      ma.moves.push(mv); mb.moves.push(mv);
    }
  }
  assert.ok(acted > 0); // Residuo came into play in some of them
});

test('pvp: the check code covers the catalysts and their memory', () => {
  const [a, b] = offers(CA, CB), h = replay(newMatch(a, b, true)), hash = f => { const c = structuredClone(h); f(c); return stateHash(c, true); };
  const was = hash(() => {});
  for (const f of [c => { c.mem.p.back = true; }, c => { c.mem.e.run = 1; }, c => { c.mem.e.used.cancer = 1; }, c => { c.mem.e.row.n = 1; }, c => { c.fx.p = []; }, c => { c.fx.rules = []; }]) assert.notEqual(hash(f), was);
});

test('pvp: a statistic Assuefazione forbids is not a move', () => {
  const [a, b] = offers(CA, CB), m = newMatch(a, b, true), h = replay(m), look = id => matchCards(m).get(id);
  const id = h.hand.p.find(x => options(look(x)).length > 1), [no, yes] = options(look(id));
  assert.ok(canAttack(h, h.mark[id], no, look));
  h.mem.p.row = { stat: no, n: 2 };
  assert.deepEqual([canAttack(h, h.mark[id], no, look), canAttack(h, h.mark[id], yes, look)], [false, true]);
});

test('pvp: if one of the two has none, both play without', () => {
  const [a, b] = offers(CA, []), m = newMatch(a, b, true), [a0, b0] = offers([], [], false);
  assert.equal(matchCatalysts(m), null);
  assert.deepEqual(replay(m), replay(newMatch(a0, b0, false)));
  assert.equal(stateHash(replay(m), true), stateHash(replay(newMatch(a0, b0, false)), true));
});
