// A card battle (Top Trumps rules), pure: the same decks, seed and choices always give the same game, so it can be
// tested in Node and, one day, played on two phones in step. Rules in docs/modalita-sfida.md.
//
// b = {
//   p, e,          // card ids of the player's and the enemy's deck, top first
//   pot,           // [[playerCard, enemyCard], ...] cards of tied turns, waiting for the next winner
//   turn,          // turns played
//   att,           // who picks the statistic: 'p' | 'e'
//   over,          // null while playing, then the winner: 'p' | 'e' | 'draw'
// }
// A turn: the top cards are compared on the attacker's statistic; the higher value takes both cards (its own first,
// then the other, then the pot) to the bottom of its deck and attacks next. A tie puts both cards in the pot and the
// same side attacks again. The game ends when a side has no cards, or after MAX_TURNS turns with the bigger deck (the
// pot does not count). With equal decks comes the tie-break: the next won turn wins, and every tie passes the choice
// to the other side, so that both get to play it.
import { STATS } from './cards.js';
import { MAX_TURNS } from './appsettings.js';

const IDS = STATS.map(s => s.id);
// Safety net: a game where every pair ties forever (it never happens with real decks) ends here.
const HARD_TURNS = MAX_TURNS * 4;

/** Seeded random numbers in [0, 1) (mulberry32): the same seed gives the same sequence. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy (Fisher-Yates). */
export function shuffle(a, rnd) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The statistics the attacker can pick: those above 0, or cancer alone on a card with none. */
export function options(card) {
  const o = IDS.filter(k => (card.stats[k] || 0) > 0);
  return o.length ? o : ['cancer'];
}

/** A new game: both decks shuffled with rnd; the player attacks first. */
export const newBattle = (p, e, rnd) => ({ p: shuffle(p, rnd), e: shuffle(e, rnd), pot: [], turn: 0, att: 'p', over: null });

/**
 * Play one turn on statistic `stat`, picked by b.att. byId(id) -> card. Changes b and returns what happened:
 * { stat, att, p, e (the two cards), pv, ev (their values), win: 'p' | 'e' | null (tie), pot (cards it took) }.
 */
export function playTurn(b, stat, byId) {
  if (b.over) throw new Error('La partita è finita');
  // The decks hold ids, moved as they are: in a game between two phones the other's cards have their own ids
  // (pvp.js), while byId gives the card to compare and draw.
  const pid = b.p.shift(), eid = b.e.shift(), pc = byId(pid), ec = byId(eid);
  const pv = pc.stats[stat] || 0, ev = ec.stats[stat] || 0;
  const res = { stat, att: b.att, p: pc, e: ec, pv, ev, win: pv > ev ? 'p' : ev > pv ? 'e' : null, pot: 0 };
  b.turn++;
  if (!res.win) {
    b.pot.push([pid, eid]);
    if (b.turn > MAX_TURNS) b.att = b.att === 'p' ? 'e' : 'p';
    // Both decks ran out on a tie: each side takes its own cards back.
    if (!b.p.length && !b.e.length) { for (const [x, y] of b.pot) { b.p.push(x); b.e.push(y); } b.pot = []; }
  } else {
    const [mine, theirs] = res.win === 'p' ? [pid, eid] : [eid, pid];
    const deck = res.win === 'p' ? b.p : b.e;
    res.pot = b.pot.length * 2;
    deck.push(mine, theirs, ...b.pot.flatMap(([x, y]) => res.win === 'p' ? [x, y] : [y, x]));
    b.pot = [];
    b.att = res.win;
  }
  b.over = ending(b);
  return res;
}

function ending(b) {
  if (!b.p.length) return 'e';
  if (!b.e.length) return 'p';
  const longer = b.p.length > b.e.length ? 'p' : b.e.length > b.p.length ? 'e' : null;
  if (b.turn >= MAX_TURNS && longer) return longer;
  if (b.turn >= HARD_TURNS) return longer || 'draw';
  return null;
}

/**
 * For the 'smart' computer: odds[stat][v] = share of the catalogue that value v of stat beats.
 * A 3 in heart beats most cards (almost all have 0), a 3 in cancer far fewer.
 */
export function winOdds(catalog) {
  const odds = {};
  for (const k of IDS) {
    odds[k] = Array.from({ length: 7 }, (_, v) => catalog.filter(c => (c.stats[k] || 0) < v).length / catalog.length);
  }
  return odds;
}

/** The statistic the computer picks with its card: ai 'rand' | 'high' | 'smart' (see enemies.js). */
export function cpuPick(card, ai, rnd, odds) {
  const o = options(card);
  if (ai === 'rand') return o[Math.floor(rnd() * o.length)];
  const score = ai === 'smart' ? k => odds[k][card.stats[k] || 0] : k => card.stats[k] || 0;
  return o.reduce((a, k) => score(k) > score(a) ? k : a);
}
