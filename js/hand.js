// The "Mano di 3" variant of the card battle, pure, like battle.js: the same decks, seed and choices always give the
// same game. On trial (docs/variante-mano.md): battle.js stays for the normal mode.
//
// h = {
//   p, e,          // card ids of the player's and the enemy's deck, top first
//   hand: { p, e } // the cards in hand (at most HAND_SIZE), in the order they were drawn
//   pot,           // [[playerCard, enemyCard], ...] cards of tied turns, waiting for the next winner
//   turn,          // turns played
//   att,           // who attacks: 'p' | 'e'
//   over,          // null while playing, then the winner: 'p' | 'e' | 'draw'
// }
// A turn: the attacker plays a card of its hand and one of its statistics; the defender, seeing that card, plays a card
// of its own hand. The higher value wins: the winner puts its own card, then the other, then the pot, at the bottom of
// its deck and attacks next. A tie puts both cards in the pot and passes the attack to the other side, as in the normal
// mode (battle.js). Then both draw back up to HAND_SIZE. The game ends when a side has no cards left (deck and hand),
// or after HAND_TURNS turns with more cards in all (the pot does not count); with as many, the next won turn decides.
import { STATS } from './cards.js';
import { HAND_TURNS, HAND_SIZE } from './appsettings.js';

// Safety net: a game where every turn ties forever (it never happens with real decks) ends here.
const HARD_TURNS = HAND_TURNS * 4;
import { shuffle, options } from './battle.js';

const IDS = STATS.map(s => s.id);

/** A card's statistics summed: the card the computer risks or gives up first is the lowest. */
export const total = card => IDS.reduce((s, k) => s + (card.stats[k] || 0), 0);

/** Cards a side holds in all, deck and hand: the number on its box. */
export const cardsOf = (h, side) => h[side].length + h.hand[side].length;

const draw = (h, side) => { while (h.hand[side].length < HAND_SIZE && h[side].length) h.hand[side].push(h[side].shift()); };

/** A new game: both decks shuffled with rnd, then HAND_SIZE cards drawn each; the player attacks first. */
export function newHand(p, e, rnd) {
  const h = { p: shuffle(p, rnd), e: shuffle(e, rnd), hand: { p: [], e: [] }, pot: [], turn: 0, att: 'p', over: null };
  draw(h, 'p');
  draw(h, 'e');
  return h;
}

/**
 * Play one turn: the attacker (h.att) plays card `a` on statistic `stat`, the defender card `d`, both from their hands.
 * byId(id) -> card. Changes h and returns what happened: { stat, att, p, e (the player's and the enemy's card), pv, ev
 * (their values), win: 'p' | 'e' | null (a tie), pot (cards of the pot it took) }.
 */
export function playHand(h, { a, stat, d }, byId) {
  if (h.over) throw new Error('La partita è finita');
  const att = h.att, def = att === 'p' ? 'e' : 'p';
  const ai = h.hand[att].indexOf(a), di = h.hand[def].indexOf(d);
  if (ai < 0 || di < 0) throw new Error('Carta non in mano');
  if (!options(byId(a)).includes(stat)) throw new Error('Statistica non giocabile');
  h.hand[att].splice(ai, 1);
  h.hand[def].splice(di, 1);
  const av = byId(a).stats[stat] || 0, dv = byId(d).stats[stat] || 0;
  const win = av > dv ? att : dv > av ? def : null;
  const [pid, eid] = att === 'p' ? [a, d] : [d, a];
  const res = { stat, att, p: byId(pid), e: byId(eid), pv: att === 'p' ? av : dv, ev: att === 'p' ? dv : av, win, pot: 0 };
  h.turn++;
  if (!win) {
    h.pot.push([pid, eid]);
    h.att = def;
    // Every card of both sides in the pot: each side takes its own back.
    if (!cardsOf(h, 'p') && !cardsOf(h, 'e')) { for (const [x, y] of h.pot) { h.p.push(x); h.e.push(y); } h.pot = []; }
  } else {
    res.pot = h.pot.length * 2;
    // Its own card first, then the other, then the pot's (each pair its own first too).
    h[win].push(...(win === att ? [a, d] : [d, a]), ...h.pot.flatMap(([x, y]) => win === 'p' ? [x, y] : [y, x]));
    h.pot = [];
    h.att = win;
  }
  draw(h, 'p');
  draw(h, 'e');
  const np = cardsOf(h, 'p'), ne = cardsOf(h, 'e'), more = np > ne ? 'p' : ne > np ? 'e' : null;
  h.over = !np ? 'e' : !ne ? 'p' : h.turn >= HAND_TURNS && more ? more : h.turn >= HARD_TURNS ? more || 'draw' : null;
  return res;
}

const lowest = cards => cards.reduce((x, c) => total(c) < total(x) ? c : x);

/**
 * The computer attacks with hand `ids`: { a: card id, stat }. ai 'rand' a card and one of its statistics at random;
 * 'high' the pair with the highest value; 'smart' the pair hardest to beat (odds: battle.js winOdds). On equal pairs it
 * risks the card with the lowest total.
 */
export function cpuAttack(ids, ai, rnd, odds, byId) {
  const cards = ids.map(byId);
  if (ai === 'rand') {
    const c = cards[Math.floor(rnd() * cards.length)], o = options(c);
    return { a: c.id, stat: o[Math.floor(rnd() * o.length)] };
  }
  const score = ai === 'smart' ? (c, k) => odds[k][c.stats[k] || 0] : (c, k) => c.stats[k] || 0;
  let best = null;
  for (const c of cards) for (const k of options(c)) {
    const s = score(c, k);
    if (!best || s > best.s || (s === best.s && total(c) < total(best.c))) best = { c, k, s };
  }
  return { a: best.c.id, stat: best.k };
}

/**
 * The computer defends with hand `ids` against value `av` of statistic `stat`: the attacker's card is face up, as it
 * is for the player. ai 'rand' any card; 'high' its highest value in the statistic; 'smart' the cheapest card (lowest
 * total) that beats it, else one that ties (the pot, and the attack to the computer), else the cheapest of all.
 */
export function cpuDefend(ids, stat, av, ai, rnd, byId) {
  const cards = ids.map(byId);
  if (ai === 'rand') return cards[Math.floor(rnd() * cards.length)].id;
  const v = c => c.stats[stat] || 0;
  if (ai === 'high') return cards.reduce((x, c) => v(c) > v(x) ? c : x).id;
  const beat = cards.filter(c => v(c) > av), tie = cards.filter(c => v(c) === av);
  return lowest(beat.length ? beat : tie.length ? tie : cards).id;
}
