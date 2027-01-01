// The game between two phones in the same room, pure, with the rules of the "Mano di 3" (hand.js). The phones exchange
// only their starting data, once, with a QR code (an "offer"); then the players say their moves aloud and tap them, and
// each phone plays the same turns on its own. Rules in docs/modalita-sfida.md, "Sfida tra due giocatori", and
// docs/variante-mano.md.
//
// offer = { nonce, name, cards: [{ id, stats: { cancer, ... } } x DECK_SIZE] }
//   id: says the version too (cards.js VERSION), so the other sees the card as it is.
//   nonce: a random 32-bit number. The lower one is player A (attacks first in the first game); the two together
//          are the seed of the shuffle. name: the deck's name ('' = the default one: the other sees "Avversario").
//   The statistics travel too, so both phones compare the same numbers even with different versions of the catalogue.
//   cats: only with the switch on (CATALYSTS_ON): the ids of its deck's catalysts, [] if it has none. If one of the two
//          has none the game is played without, for both (matchCatalysts).
// match = { proto, mine, theirs, game, moves, turned? }
//   proto: PROTO when it was made (a game saved by another version is dropped); mine, theirs: the two offers; game:
//   games played before this one (rematches); moves: the turns played, each [attacker's mark, statistic, defender's
//   mark] (what the players say aloud: the same on both phones); turned: only while this phone defends and the
//   attacker's card has been turned, its [mark, statistic]: a reload finds it turned, not to be chosen again.
//
// Each phone plays from its own side: its own deck is 'p' in hand.js, the other's 'e' (the rules are the same seen
// from either side). The other's card ids are shifted by FOE, so the same card can be in both decks.
//
// The marks: every card in a hand has one of MARKS (circle, triangle, square), so that each player can tell the other
// which card they play without showing it ("triangle, cancer"). The mark is the card's, not its place's: reordering the hand on
// screen changes nothing. The first hand gets them in the order it was drawn; a card drawn takes a mark free in its
// side's hand, the one of the card just played first: the three are always different.
import { rng } from './battle.js';
import { newHand, playHand, playable } from './hand.js';
import { STATS, STAT_MAX, VERSION, VERSIONS, baseId, verOf } from './cards.js';
import { catalystOf, catalystNo } from './catalysts.js';
import { DECK_SIZE, DECK_NAME_MAX, CATALYSTS_ON, CATALYST_SLOTS } from './appsettings.js';

/** The version of the QR and of the rules. on: with the catalysts (the tests pass it; the app leaves the default). */
export const protoOf = (on = CATALYSTS_ON) => on ? 13 : 11;
export const PROTO = protoOf();          // the layout of the QR and the rules: a phone refuses a QR of another version
                                 // (5: decks of 8 cards; 6: the Mano di 3; 7: statistics 0-5; 8: the version of each
                                 // card; 9: the statistics and the rarities of R11, so two phones count the same;
                                 // 10: a deck is worth at most DECK_POINTS points, R6; 11: 24 points instead of 20 (16 since the Commons are free:
                                 // the same decks, so no new version); 12: the
                                 // catalysts, N3; 13: Assuefazione counts the attacks in a row; to be
                                 // raised again whenever one of them changes, CATALYST_NUM included)
export const FOE = 10000;        // added to the ids of the other's cards: over any version's (cards.js VERSION)
const PREFIX = 'QP';             // first letters of the QR text: tells a QuitPoket code from any other
const IDS = STATS.map(s => s.id);
const B45 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

/* ---- base45 (RFC 9285): the QR's alphanumeric mode stores it in 5.5 bits a character ---- */
export function b45encode(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 2) {
    if (i + 1 < bytes.length) {
      const n = bytes[i] * 256 + bytes[i + 1];
      s += B45[n % 45] + B45[Math.floor(n / 45) % 45] + B45[Math.floor(n / 2025)];
    } else s += B45[bytes[i] % 45] + B45[Math.floor(bytes[i] / 45)];
  }
  return s;
}

/** The bytes, or null if s is not base45. */
export function b45decode(s) {
  const out = [];
  for (let i = 0; i < s.length; i += 3) {
    const v = [...s.slice(i, i + 3)].map(ch => B45.indexOf(ch));
    if (v.includes(-1) || v.length < 2) return null;
    const n = v[0] + v[1] * 45 + (v[2] ?? 0) * 2025;
    if (v.length === 3) { if (n > 0xffff) return null; out.push(n >> 8, n & 255); }
    else { if (n > 0xff) return null; out.push(n); }
  }
  return Uint8Array.from(out);
}

/* ---- the QR text ---- */
// Bytes: version, nonce (4, big-endian), DECK_SIZE card numbers, the versions of the cards (2 bits each, packed), the
// statistics (3 bits each, in IDS order, packed), with the switch on the CATALYST_SLOTS numbers of the catalysts (0: an
// empty slot, after the others), the name's length and its UTF-8 bytes.
const VER_BITS = 2, VER_BYTES = Math.ceil(DECK_SIZE * VER_BITS / 8), STAT_BYTES = Math.ceil(DECK_SIZE * IDS.length * 3 / 8);

/** Numbers of `size` bits each into bytes, and back (n of them). */
function pack(list, size) {
  const out = [];
  let acc = 0, bits = 0;
  for (const v of list) {
    acc = ((acc << size) | v) & 0xffff; bits += size;
    while (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
  }
  if (bits) out.push((acc << (8 - bits)) & 255);
  return out;
}
function unpack(bytes, size, n) {
  const out = [];
  let acc = 0, bits = 0, p = 0;
  while (out.length < n) {
    if (bits < size) { acc = ((acc << 8) | bytes[p++]) & 0xffff; bits += 8; }
    bits -= size;
    out.push((acc >> bits) & ((1 << size) - 1));
  }
  return out;
}

/** A new offer: deck = the cards (with their statistics), name = the deck's name, nonce = a random 32-bit number, cats =
 *  the ids of the deck's catalysts (duel.js battleCatalysts). */
export const makeOffer = (deck, name, nonce, cats = [], on = CATALYSTS_ON) => ({
  nonce: nonce >>> 0,
  name: [...String(name || '')].slice(0, DECK_NAME_MAX).join(''),
  cards: deck.map(c => ({ id: c.id, stats: Object.fromEntries(IDS.map(k => [k, c.stats[k] || 0])) })),
  ...(on && { cats: cats.slice(0, CATALYST_SLOTS) }),
});

export function encode(o, on = CATALYSTS_ON) {
  const name = new TextEncoder().encode(o.name);
  const out = [protoOf(on), o.nonce >>> 24, (o.nonce >>> 16) & 255, (o.nonce >>> 8) & 255, o.nonce & 255, ...o.cards.map(c => baseId(c.id)),
    ...pack(o.cards.map(c => verOf(c.id)), VER_BITS), ...pack(o.cards.flatMap(c => IDS.map(k => c.stats[k])), 3)];
  if (on) out.push(...Array.from({ length: CATALYST_SLOTS }, (_, i) => catalystOf(o.cats?.[i])?.n || 0));
  out.push(name.length, ...name);
  return PREFIX + b45encode(out);
}

/**
 * Read a QR text: { offer } or { err }: 'invalid' (not a QuitPoket code, or damaged) | 'version' (made by another
 * version of the app).
 */
export function decode(text, on = CATALYSTS_ON) {
  const s = String(text || '').trim();
  if (!s.startsWith(PREFIX)) return { err: 'invalid' };
  const b = b45decode(s.slice(PREFIX.length));
  if (!b || !b.length) return { err: 'invalid' };
  if (b[0] !== protoOf(on)) return { err: 'version' };
  const vers = 5 + DECK_SIZE, stats = vers + VER_BYTES, fx = stats + STAT_BYTES, head = fx + (on ? CATALYST_SLOTS : 0);
  if (b.length < head + 1 || b.length !== head + 1 + b[head]) return { err: 'invalid' };
  const nonce = ((b[1] << 24) | (b[2] << 16) | (b[3] << 8) | b[4]) >>> 0;
  const ids = [...b.slice(5, 5 + DECK_SIZE)];
  if (ids.includes(0) || new Set(ids).size !== DECK_SIZE) return { err: 'invalid' };
  const ver = unpack(b.slice(vers, stats), VER_BITS, DECK_SIZE), vals = unpack(b.slice(stats, fx), 3, DECK_SIZE * IDS.length);
  if (ver.some(v => !VERSIONS[v]) || vals.some(v => v > STAT_MAX)) return { err: 'invalid' };
  const cards = ids.map((id, i) => ({ id: id + ver[i] * VERSION, stats: Object.fromEntries(IDS.map((k, j) => [k, vals[i * IDS.length + j]])) }));
  // The catalysts: numbers of the app, each once, the empty slots at the end.
  const slots = [...b.slice(fx, head)], nums = slots.filter(n => n);
  if (nums.some((n, i) => !catalystNo(n) || slots[i] !== n) || new Set(nums).size !== nums.length) return { err: 'invalid' };
  let name;
  try { name = new TextDecoder('utf-8', { fatal: true }).decode(b.slice(head + 1)); } catch (e) { return { err: 'invalid' }; }
  if ([...name].length > DECK_NAME_MAX) return { err: 'invalid' };
  return { offer: { nonce, name, cards, ...(on && { cats: nums.map(n => catalystNo(n).id) }) } };
}

/**
 * Can these two offers play? null, or 'self' (the same offer: this phone's own QR, e.g. from a photo).
 * Two different phones with the same nonce (1 in 4 billion) also land here: making a new QR fixes it.
 */
export const pairError = (mine, theirs) => mine.nonce === theirs.nonce ? 'self' : null;

/* ---- the match ---- */
export const newMatch = (mine, theirs, on = CATALYSTS_ON) => ({ proto: protoOf(on), mine, theirs, game: 0, moves: [] });

/** This phone is player A: the lower nonce. A attacks first in even games (the first, the third...), B in odd ones. */
export const isA = m => m.mine.nonce < m.theirs.nonce;

/** The catalysts this match is played with, { p: mine, e: theirs }, or null: without, for both, if one of the two has none. */
export const matchCatalysts = m => m.mine.cats?.length && m.theirs.cats?.length ? { p: m.mine.cats, e: m.theirs.cats } : null;

/** The cards of the match by their id in the game: mine as they are, the other's shifted by FOE. */
export function matchCards(m) {
  const map = new Map();
  for (const c of m.mine.cards) map.set(c.id, c);
  for (const c of m.theirs.cards) map.set(c.id + FOE, c);
  return map;
}

/* ---- the marks of the cards in hand ---- */
export const MARKS = ['circle', 'triangle', 'square'];

/** The card of `side`'s hand with mark `k`, or undefined. */
export const cardOfMark = (h, side, k) => h.hand[side].find(id => h.mark[id] === k);

/** Give a mark to the cards of each hand that have none: the marks free in that hand, `first[side]` first. */
function markHands(h, first = {}) {
  for (const side of ['p', 'e']) {
    const used = new Set(h.hand[side].map(id => h.mark[id]).filter(k => k !== undefined));
    const free = MARKS.map((_, k) => k).filter(k => !used.has(k)).sort((x, y) => (y === first[side]) - (x === first[side]));
    for (const id of h.hand[side]) if (h.mark[id] === undefined) h.mark[id] = free.shift();
  }
}

/** Can the attacker have said this: a card of its hand with mark `am`, that can be played on `stat`? The defender's
 *  phone asks before it turns the card (a wrong tap, or a statistic at 0, is not a move). */
export function canAttack(h, am, stat, byId) {
  const a = cardOfMark(h, h.att, am);
  return a !== undefined && playable(h, h.att, byId(a), byId).includes(stat);
}

/**
 * Play a turn of the game h (hand.js, with h.mark) from the move as said aloud: [attacker's mark, statistic, defender's
 * mark]. Returns playHand's result; throws if a mark is not in the hand or the statistic cannot be played.
 */
export function playMove(h, [am, stat, dm], byId) {
  const att = h.att, def = att === 'p' ? 'e' : 'p';
  const a = cardOfMark(h, att, am), d = cardOfMark(h, def, dm);
  if (a === undefined || d === undefined) throw new Error('Segno non in mano');
  const res = playHand(h, { a, stat, d }, byId);
  delete h.mark[a];
  delete h.mark[d];
  markHands(h, { [att]: am, [def]: dm });
  return res;
}

/** The game (hand.js, with the marks: h.mark = { card id in the game: mark }) of the current game after its moves.
 *  byId(id in the game) -> card, by default the offer's. */
export function replay(m, byId) {
  if (!byId) { const map = matchCards(m); byId = id => map.get(id); }
  const a = isA(m);
  const [A, B] = a ? [m.mine, m.theirs] : [m.theirs, m.mine];
  // The same seed on both phones (XOR is symmetric), a new one for every rematch.
  const rnd = rng((A.nonce ^ B.nonce ^ Math.imul(m.game + 1, 0x9E3779B1)) >>> 0);
  // A's deck is always shuffled and drawn first, so both phones get the same order whichever side they play.
  const h = newHand(A.cards.map(c => c.id + (a ? 0 : FOE)), B.cards.map(c => c.id + (a ? FOE : 0)), rnd,
    matchCatalysts(m) ? { p: A.cats, e: B.cats } : {});
  if (!a) {
    [h.p, h.e] = [h.e, h.p];
    h.hand = { p: h.hand.e, e: h.hand.p };
    if (h.fx) { h.fx = { ...h.fx, p: h.fx.e, e: h.fx.p }; h.mem = { p: h.mem.e, e: h.mem.p }; }
  }
  h.att = (m.game % 2 === 0) === a ? 'p' : 'e';
  h.mark = {};
  markHands(h);
  for (const mv of m.moves) playMove(h, mv, byId);
  return h;
}

/* ---- the check code ---- */
// A short hash of the game, the same on both phones when they are in step: written as player A and B (not "me" and
// "the other") and with the real card ids; the catalysts and what they remember too, if they are played. Its shapes are
// none of the MARKS, not to be taken for a card in hand.
export const SHAPES = ['star', 'diamond', 'cross', 'heart', 'moon', 'drop'];
export const COLORS = ['teal', 'green', 'purple', 'orange'];

export function stateHash(b, a) {
  const real = id => id % FOE;
  const [A, B] = a ? ['p', 'e'] : ['e', 'p'];
  const side = k => [b[k].map(real), b.hand[k].map(id => [real(id), b.mark[id]])];
  const pot = b.pot.map(([x, y]) => (a ? [x, y] : [y, x]).map(real));
  const fx = b.fx ? [[b.fx[A], b.fx[B], b.fx.rules, b.mem[A], b.mem[B]]] : [];
  const s = JSON.stringify([side(A), side(B), pot, b.turn, (b.att === 'p') === a ? 'A' : 'B', ...fx]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** Three symbols, each [shape index, colour index]: 24 kinds each, so two phones out of step match 1 time in 13824. */
export function checkCode(b, a) {
  let h = stateHash(b, a);
  const n = SHAPES.length * COLORS.length;
  return [0, 1, 2].map(() => { const v = h % n; h = Math.floor(h / n); return [v % SHAPES.length, Math.floor(v / SHAPES.length)]; });
}
