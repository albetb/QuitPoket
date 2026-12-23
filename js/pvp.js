// The game between two phones in the same room, pure. The phones exchange only their starting data, once, with a QR
// code (an "offer"); then both players tap the statistic the attacker says aloud, and each phone plays the same turns
// on its own (battle.js). Rules in docs/modalita-sfida.md, "Sfida tra due giocatori".
//
// offer = { nonce, name, cards: [{ id, stats: { cancer, ... } } x DECK_SIZE] }
//   nonce: a random 32-bit number. The lower one is player A (attacks first in the first game); the two together
//          are the seed of the shuffle. name: the deck's name ('' = the default one: the other sees "Avversario").
//   The statistics travel too, so both phones compare the same numbers even with different versions of the catalogue.
// match = { mine, theirs, game, moves }
//   mine, theirs: the two offers; game: games played before this one (rematches); moves: the statistics picked.
//
// Each phone plays from its own side: its own deck is 'p' in battle.js, the other's 'e' (the rules are the same
// seen from either side). The other's card ids are shifted by FOE, so the same card can be in both decks.
import { rng, shuffle, playTurn } from './battle.js';
import { STATS } from './cards.js';
import { DECK_SIZE, DECK_NAME_MAX } from './appsettings.js';

export const PROTO = 5;          // the layout of the QR and the rules: a phone refuses a QR of another version
                                 // (5: decks of 8 cards)
export const FOE = 1000;         // added to the ids of the other's cards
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
// Bytes: version, nonce (4, big-endian), DECK_SIZE ids, the statistics (3 bits each, in IDS order, packed),
// the name's length and its UTF-8 bytes.
const STAT_BYTES = Math.ceil(DECK_SIZE * IDS.length * 3 / 8);

/** A new offer: deck = the cards (with their statistics), name = the deck's name, nonce = a random 32-bit number. */
export const makeOffer = (deck, name, nonce) => ({
  nonce: nonce >>> 0,
  name: [...String(name || '')].slice(0, DECK_NAME_MAX).join(''),
  cards: deck.map(c => ({ id: c.id, stats: Object.fromEntries(IDS.map(k => [k, c.stats[k] || 0])) })),
});

export function encode(o) {
  const name = new TextEncoder().encode(o.name);
  const out = [PROTO, o.nonce >>> 24, (o.nonce >>> 16) & 255, (o.nonce >>> 8) & 255, o.nonce & 255, ...o.cards.map(c => c.id)];
  let acc = 0, bits = 0;
  for (const c of o.cards) for (const k of IDS) {
    acc = (acc << 3) | c.stats[k]; bits += 3;
    while (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
  }
  if (bits) out.push((acc << (8 - bits)) & 255);
  out.push(name.length, ...name);
  return PREFIX + b45encode(out);
}

/**
 * Read a QR text: { offer } or { err }: 'invalid' (not a QuitPoket code, or damaged) | 'version' (made by another
 * version of the app).
 */
export function decode(text) {
  const s = String(text || '').trim();
  if (!s.startsWith(PREFIX)) return { err: 'invalid' };
  const b = b45decode(s.slice(PREFIX.length));
  if (!b || !b.length) return { err: 'invalid' };
  if (b[0] !== PROTO) return { err: 'version' };
  const head = 5 + DECK_SIZE + STAT_BYTES;
  if (b.length < head + 1 || b.length !== head + 1 + b[head]) return { err: 'invalid' };
  const nonce = ((b[1] << 24) | (b[2] << 16) | (b[3] << 8) | b[4]) >>> 0;
  const ids = [...b.slice(5, 5 + DECK_SIZE)];
  if (ids.includes(0) || new Set(ids).size !== DECK_SIZE) return { err: 'invalid' };
  let acc = 0, bits = 0, p = 5 + DECK_SIZE;
  const cards = ids.map(id => ({ id, stats: {} }));
  for (const c of cards) for (const k of IDS) {
    if (bits < 3) { acc = (acc << 8) | b[p++]; bits += 8; }
    bits -= 3;
    const v = (acc >> bits) & 7;
    if (v > 6) return { err: 'invalid' };
    c.stats[k] = v;
  }
  let name;
  try { name = new TextDecoder('utf-8', { fatal: true }).decode(b.slice(head + 1)); } catch (e) { return { err: 'invalid' }; }
  if ([...name].length > DECK_NAME_MAX) return { err: 'invalid' };
  return { offer: { nonce, name, cards } };
}

/**
 * Can these two offers play? null, or 'self' (the same offer: this phone's own QR, e.g. from a photo).
 * Two different phones with the same nonce (1 in 4 billion) also land here: making a new QR fixes it.
 */
export const pairError = (mine, theirs) => mine.nonce === theirs.nonce ? 'self' : null;

/* ---- the match ---- */
export const newMatch = (mine, theirs) => ({ mine, theirs, game: 0, moves: [] });

/** This phone is player A: the lower nonce. A attacks first in even games (the first, the third...), B in odd ones. */
export const isA = m => m.mine.nonce < m.theirs.nonce;

/** The cards of the match by their id in the game: mine as they are, the other's shifted by FOE. */
export function matchCards(m) {
  const map = new Map();
  for (const c of m.mine.cards) map.set(c.id, c);
  for (const c of m.theirs.cards) map.set(c.id + FOE, c);
  return map;
}

/** The battle (battle.js) of the current game after its moves. byId(id in the game) -> card, by default the offer's. */
export function replay(m, byId) {
  if (!byId) { const map = matchCards(m); byId = id => map.get(id); }
  const a = isA(m);
  const [A, B] = a ? [m.mine, m.theirs] : [m.theirs, m.mine];
  // The same seed on both phones (XOR is symmetric), a new one for every rematch.
  const rnd = rng((A.nonce ^ B.nonce ^ Math.imul(m.game + 1, 0x9E3779B1)) >>> 0);
  // A's deck is always shuffled first, so both phones get the same order whichever side they play.
  const deckA = shuffle(A.cards.map(c => c.id + (a ? 0 : FOE)), rnd);
  const deckB = shuffle(B.cards.map(c => c.id + (a ? FOE : 0)), rnd);
  const aStarts = m.game % 2 === 0;
  const b = { p: a ? deckA : deckB, e: a ? deckB : deckA, pot: [], turn: 0, att: aStarts === a ? 'p' : 'e', over: null };
  for (const k of m.moves) playTurn(b, k, byId);
  return b;
}

/* ---- the check code ---- */
// A short hash of the battle, the same on both phones when they are in step: written as player A and B (not "me" and
// "the other") and with the real card ids.
export const SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'cross'];
export const COLORS = ['teal', 'green', 'purple', 'orange'];

export function stateHash(b, a) {
  const real = id => id % FOE;
  const [A, B] = a ? [b.p, b.e] : [b.e, b.p];
  const pot = b.pot.map(([x, y]) => (a ? [x, y] : [y, x]).map(real));
  const s = JSON.stringify([A.map(real), B.map(real), pot, b.turn, (b.att === 'p') === a ? 'A' : 'B']);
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
