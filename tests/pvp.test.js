import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { options } from '../js/battle.js';
import { PROTO, FOE, b45encode, b45decode, makeOffer, encode, decode, pairError, newMatch, isA, matchCards, replay, checkCode, stateHash } from '../js/pvp.js';
import { DECK_SIZE, DECK_NAME_MAX } from '../js/appsettings.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const byId = id => catalog.find(c => c.id === id);
const deck = ids => ids.map(byId);
const DA = [1, 7, 21, 29, 31, 55, 56, 9, 17, 33];
const DB = [2, 7, 22, 30, 40, 50, 60, 70, 80, 33]; // 7 and 33 are in both decks

/** The two phones: each has its own offer as "mine". */
function phones(nA = 10, nB = 20) {
  const a = makeOffer(deck(DA), 'Anna', nA), b = makeOffer(deck(DB), '', nB);
  return [newMatch(a, b), newMatch(b, a)];
}

/** The statistic the attacker picks: its card's first option (the same card on both phones). */
function pick(m) {
  const b = replay(m), map = matchCards(m);
  return options(map.get(b.att === 'p' ? b.p[0] : b.e[0]))[0];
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
  const text = encode(makeOffer(deck(DA), 'Anna', 5));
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
  const seven = b45decode(text.slice(2)); seven[5 + DECK_SIZE] |= 0xe0;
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
    assert.equal(ba.att === 'p', bb.att === 'e');
    if (ba.over) { assert.equal(ba.over === 'p', bb.over === 'e'); break; }
    const k = pick(ma);
    assert.equal(k, pick(mb));
    ma = { ...ma, moves: [...ma.moves, k] };
    mb = { ...mb, moves: [...mb.moves, k] };
    turns++;
  }
  assert.ok(turns > 0);
  // Both decks hold cards 7 and 33: each copy stays with its own side's id.
  const all = [...replay(ma).p, ...replay(ma).e];
  assert.equal(all.length + replay(ma).pot.length * 2, DECK_SIZE * 2);
});

test('pvp: a different tap shows a different code; undo is replaying one move less', () => {
  const [ma, mb] = phones();
  const STATS = ['cancer', 'lungs', 'heart', 'repro', 'addict'];
  const hash = (m, moves) => stateHash(replay({ ...m, moves }), true);
  // The first turn where tapping another statistic changes the result (on some turns every one gives the same).
  let moves = [], wrong = null;
  while (!wrong) {
    const k = pick({ ...ma, moves });
    wrong = STATS.find(s => hash(ma, [...moves, s]) !== hash(ma, [...moves, k]));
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
  const theirs = { ...ma.theirs, cards: ma.theirs.cards.map(c => c.id === 2 ? { ...c, stats: { ...c.stats, cancer: 6 } } : c) };
  const m = { ...ma, theirs };
  const card = matchCards(m).get(2 + FOE);
  assert.equal(card.stats.cancer, 6);
  assert.equal(matchCards(m).get(2), undefined); // card 2 is not in my deck
});
