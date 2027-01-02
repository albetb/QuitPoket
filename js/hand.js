// The card battle, "Mano di 3" (docs/variante-mano.md), pure: the same decks, seed and choices always give the same
// game. The shared pieces (random numbers, shuffle, statistics, odds) are in battle.js.
//
// h = {
//   p, e,          // card ids of the player's and the enemy's deck, top first
//   hand: { p, e } // the cards in hand (at most HAND_SIZE), in the order they were drawn
//   pot,           // [[playerCard, enemyCard], ...] cards of tied turns, waiting for the next winner
//   turn,          // turns played
//   att,           // who attacks: 'p' | 'e'
//   over,          // null while playing, then the winner: 'p' | 'e' | 'draw'
//   fx, mem        // only if somebody has catalysts (catalysts.js): fx = { p, e: the effects of each side, rules: those of
//                  // both } (ids), mem = { p, e: what they remember of each side (newMem) }
//   own            // only in a run (run.js): { p, e: what the effects of a side know from outside the battle }
// }
// All of it is plain data: a game can be saved, or made again from its moves (pvp.js), memory of the catalysts included.
// A turn: the attacker plays a card of its hand and one of its statistics; the defender, seeing that card, plays a card
// of its own hand. The higher value wins: the winner puts its own card, then the other, then the pot, at the bottom of
// its deck and attacks next. A tie puts both cards in the pot and passes the attack to the other side. Then both draw back up to HAND_SIZE. The game ends when a side has no cards left (deck and hand),
// or after HAND_TURNS turns with more cards in all (the pot does not count); with as many, the next won turn decides.
import { STATS, STAT_MAX } from './cards.js';
import { HAND_TURNS, HAND_SIZE } from './appsettings.js';
import { shuffle, options } from './battle.js';
import { effectOf, newMem } from './catalysts.js';

// Safety net: a game where every turn ties forever (it never happens with real decks) ends after this many times its turns.
const HARD = 4;

const IDS = STATS.map(s => s.id);

/** A card's statistics summed: the card the computer risks or gives up first is the lowest. */
export const total = card => IDS.reduce((s, k) => s + (card.stats[k] || 0), 0);

/** Cards a side holds in all, deck and hand: the number on its box. */
export const cardsOf = (h, side) => h[side].length + h.hand[side].length;

const other = side => side === 'p' ? 'e' : 'p';

const draw = (h, side) => { while (h.hand[side].length < HAND_SIZE && h[side].length) h.hand[side].push(h[side].shift()); };

/** A new game: both decks shuffled with rnd, then HAND_SIZE cards drawn each; the player attacks first.
 *  cats: { p, e }, the ids of the catalysts of each side (none: the game without them); own: as in h. */
export function newHand(p, e, rnd, cats = {}) {
  const h = { p: shuffle(p, rnd), e: shuffle(e, rnd), hand: { p: [], e: [] }, pot: [], turn: 0, att: 'p', over: null };
  const known = (ids = [], rule) => [...new Set(ids)].filter(id => effectOf(id)?.rule === rule);
  const fx = { p: known(cats.p, false), e: known(cats.e, false), rules: known([...cats.p || [], ...cats.e || []], true) };
  if (fx.p.length + fx.e.length + fx.rules.length) { h.fx = fx; h.mem = { p: newMem(), e: newMem() }; }
  if (cats.own) h.own = cats.own;
  draw(h, 'p');
  draw(h, 'e');
  return h;
}

/* ---- the catalysts (catalysts.js) ---- */
const effects = (h, side) => h.fx[side].map(effectOf);
const rules = h => h.fx ? h.fx.rules.map(effectOf) : [];
/** What a hook is asked with, for a card of `side` (catalysts.js). */
const asked = (h, side, stat, card = null) => ({ stat, card, att: h.att === side, turn: h.turn, limit: turnsOf(h), mem: h.mem[side], left: cardsOf(h, side), own: h.own?.[side] });

/** The ids of the rules that hold for both sides in this game. */
export const rulesOf = h => h.fx ? [...h.fx.rules] : [];

/** How many turns this game lasts (then the tie-break). */
export const turnsOf = h => rules(h).find(c => c.turns)?.turns ?? HAND_TURNS;

/**
 * What a card of `side` with the printed value `printed` in `stat` is worth this turn (h.att says who attacks):
 * { v, by: [{ id, side }] }. by: the catalysts that moved it, in order, side null for a rule. card: the card itself, for the effects that
 * look at it (none: they say nothing).
 */
export function worth(h, side, printed, stat, card = null) {
  if (!h.fx) return { v: printed, by: [] };
  const foe = other(side), x = asked(h, side, stat, card), by = [], mine = effects(h, side);
  let v = printed;
  if (!v) { // a 0 stays 0, unless an effect says otherwise
    const c = mine.find(c => c.wake?.(x));
    if (!c) return { v, by };
    v = c.wake(x);
    by.push({ id: c.id, side });
  }
  const times = (c, n) => Array(Number(n) || 0).fill(c);
  const less = mine.some(c => c.immune?.(x)) ? [] : effects(h, foe).flatMap(c => times(c, c.less?.(x)));
  for (const c of mine) if (c.floor?.(x) > v) { v = c.floor(x); by.push({ id: c.id, side }); }
  // Over the most a card is worth a +1 still counts against a -1, but is told only if there is one.
  for (const c of mine) for (const p of times(c, c.plus?.(x))) { if (v < STAT_MAX + less.length) by.push({ id: p.id, side }); v++; }
  for (const c of less) { v--; by.push({ id: c.id, side: foe }); }
  v = Math.max(0, Math.min(STAT_MAX, v));
  for (const c of effects(h, foe)) if (c.lid?.(x) < v) { v = c.lid(x); by.push({ id: c.id, side: foe }); }
  for (const c of rules(h)) if (c.cap?.(x) < v) { v = c.cap(x); by.push({ id: c.id, side: null }); }
  return { v, by };
}

/** The value of a card of `side` in `stat` this turn, with the catalysts of both. */
export const valueOf = (h, side, card, stat) => worth(h, side, card.stats[stat] || 0, stat, card).v;

/**
 * `side`'s value v against the other's w (both with the catalysts already) in `stat`: { d: 1 it wins | 0 a tie | -1 it
 * loses, by: the catalysts that decided it, as in worth }.
 */
export function compare(h, side, stat, v, w) {
  let d = Math.sign(v - w);
  const by = [];
  if (!h.fx) return { d, by };
  for (const c of rules(h)) { const r = c.beats?.(v, w); if (r && r !== d) { d = r; by.push({ id: c.id, side: null }); } }
  const low = v === w - 1 ? side : v === w + 1 ? other(side) : null;
  if (low) for (const c of effects(h, low)) if (c.near?.(stat)) { d = 0; by.push({ id: c.id, side: low }); }
  if (!d) { // who wins the ties, unless both do
    const own = s => effects(h, s).find(c => c.ties?.(asked(h, s, stat))), a = own(side), b = own(other(side));
    if (!a !== !b) { d = a ? 1 : -1; by.push({ id: (a || b).id, side: a ? side : other(side) }); }
  }
  if (!d) for (const c of rules(h)) if (c.defTies) { d = h.att === side ? -1 : 1; by.push({ id: c.id, side: null }); }
  return { d, by };
}

/**
 * The statistics `side` can attack with playing `card` of its hand: those of the card (options), less what a rule
 * forbids. None ([]) if only other cards of the hand can be played; a rule that would leave nothing to the whole hand
 * does not hold for this turn.
 */
export function playable(h, side, card, byId) {
  let o = options(card);
  const rule = rules(h).filter(c => c.legal);
  if (h.fx && effects(h, side).some(c => c.wake)) { const some = IDS.filter(k => valueOf(h, side, card, k) > 0); if (some.length) o = some; }
  if (!rule.length) return o;
  const can = stat => rule.every(c => c.legal({ stat, mem: h.mem[side] })), ok = o.filter(can);
  const some = ok.length || h.hand[side].some(id => IDS.some(k => byId(id).stats[k] > 0 && can(k)));
  return some ? ok : o;
}

/**
 * The catalysts at work for the whole of this turn, whatever is played: [{ id, side: 'p' | 'e' | null for a rule }], as in
 * playHand's `acted`. Those whose bonus holds now for every card of their side (`lasts`), and a rule that forbids the
 * attacker a statistic (not when it is suspended: playable).
 */
export function lasting(h, byId) {
  if (!h.fx || h.over) return [];
  const on = [];
  for (const side of ['p', 'e']) {
    for (const c of effects(h, side)) if (c.lasts && c.plus(asked(h, side, null))) on.push({ id: c.id, side });
  }
  for (const c of rules(h)) {
    if (!c.legal) continue;
    const can = stat => c.legal({ stat, mem: h.mem[h.att] });
    if (!IDS.every(can) && h.hand[h.att].some(id => options(byId(id)).some(can))) on.push({ id: c.id, side: null });
  }
  return on;
}

/**
 * Play one turn: the attacker (h.att) plays card `a` on statistic `stat`, the defender card `d`, both from their hands.
 * byId(id) -> card. Changes h and returns what happened: { stat, att, p, e (the player's and the enemy's card), pv, ev
 * (their values, those compared), pp, ep (the printed ones: different only with catalysts), win: 'p' | 'e' | null (a
 * tie), pot (cards that leave the pot), back (the one of them that goes back to the loser: Residuo; else null), acted
 * ([{ id, side: 'p' | 'e' | null for a rule }]: the catalysts that changed something this turn, each once) }.
 */
export function playHand(h, { a, stat, d }, byId) {
  if (h.over) throw new Error('La partita è finita');
  const att = h.att, def = other(att);
  const ai = h.hand[att].indexOf(a), di = h.hand[def].indexOf(d);
  if (ai < 0 || di < 0) throw new Error('Carta non in mano');
  if (!playable(h, att, byId(a), byId).includes(stat)) throw new Error('Statistica non giocabile');
  const [pid, eid] = att === 'p' ? [a, d] : [d, a], pp = byId(pid).stats[stat] || 0, ep = byId(eid).stats[stat] || 0;
  // With both cards still in the hands, as the values were shown.
  const P = worth(h, 'p', pp, stat, byId(pid)), E = worth(h, 'e', ep, stat, byId(eid)), { d: won, by } = compare(h, 'p', stat, P.v, E.v);
  h.hand[att].splice(ai, 1);
  h.hand[def].splice(di, 1);
  const win = won > 0 ? 'p' : won < 0 ? 'e' : null;
  const res = { stat, att, p: byId(pid), e: byId(eid), pv: P.v, ev: E.v, pp, ep, win, pot: 0, back: null, acted: [] };
  const act = (id, side = null) => { if (!res.acted.some(x => x.id === id && x.side === side)) res.acted.push({ id, side }); };
  for (const x of [...P.by, ...E.by, ...by]) act(x.id, x.side);
  h.turn++;
  if (!win) {
    h.pot.push([pid, eid]);
    const keep = h.fx && effects(h, att).find(c => c.keep);
    if (keep) act(keep.id, att); else h.att = def;
    // Every card of both sides in the pot: each side takes its own back.
    if (!cardsOf(h, 'p') && !cardsOf(h, 'e')) { for (const [x, y] of h.pot) { h.p.push(x); h.e.push(y); } h.pot = []; }
  } else {
    res.pot = h.pot.length * 2;
    // Its own card first, then the other, then the pot's (each pair its own first too).
    const spoils = [...(win === att ? [a, d] : [d, a]), ...h.pot.flatMap(([x, y]) => win === 'p' ? [x, y] : [y, x])];
    const lost = other(win), back = h.pot.length && h.fx && !h.mem[lost].back && effects(h, lost).find(c => c.back);
    if (back) {
      res.back = h.pot[0][lost === 'p' ? 0 : 1];
      spoils.splice(spoils.indexOf(res.back), 1);
      h[lost].push(res.back);
      h.mem[lost].back = true;
      act(back.id, lost);
    }
    h[win].push(...spoils);
    h.pot = [];
    h.att = win;
  }
  if (h.fx) {
    for (const s of ['p', 'e']) {
      h.mem[s].run = win === s ? h.mem[s].run + 1 : 0;
      h.mem[s].lost = win === other(s) ? h.mem[s].lost + 1 : 0;
    }
    const m = h.mem[att], stop = win && effects(h, other(win)).find(c => c.halt?.(h.mem[win]));
    if (stop) { h.att = other(win); act(stop.id, h.att); }
    m.used[stat]++;
    m.row = { stat, n: m.row.stat === stat ? m.row.n + 1 : 1 };
    for (const c of rules(h)) if (c.swap) { if (h.att !== def) act(c.id); h.att = def; }
  }
  draw(h, 'p');
  draw(h, 'e');
  const np = cardsOf(h, 'p'), ne = cardsOf(h, 'e'), more = np > ne ? 'p' : ne > np ? 'e' : null;
  const limit = turnsOf(h);
  h.over = !np ? 'e' : !ne ? 'p' : h.turn >= limit && more ? more : h.turn >= limit * HARD ? more || 'draw' : null;
  if (np && ne && h.over && h.turn < HAND_TURNS) for (const c of rules(h)) if (c.turns) act(c.id);
  return res;
}

const lowest = cards => cards.reduce((x, c) => total(c) < total(x) ? c : x);

/** 'smart' with catalysts: the share of the catalogue that value v of `side` in stat beats, each card worth what the
 *  catalysts of the other side make of it. odds gives how many cards have each printed value; rounded, so that equal
 *  shares stay equal. */
function beaten(h, side, stat, v, odds) {
  let p = 0;
  for (let w = 0; w <= STAT_MAX; w++) {
    const share = (odds[stat][w + 1] ?? 1) - odds[stat][w];
    if (share > 0 && compare(h, side, stat, v, worth(h, other(side), w, stat).v).d > 0) p += share;
  }
  return Math.round(p * 1e9);
}

/**
 * The computer attacks with hand `ids`: { a: card id, stat }. ai 'rand' a card and one of its statistics at random;
 * 'high' the pair with the highest value; 'smart' the pair hardest to beat (odds: battle.js winOdds). On equal pairs it
 * risks the card with the lowest total. h: the game, needed with catalysts (it reads the values with their effects, and
 * follows the rules); ids is then the hand of h.att.
 */
export function cpuAttack(ids, ai, rnd, odds, byId, h = null) {
  const cards = ids.map(byId), fx = !!h?.fx, side = h?.att;
  const can = c => fx ? playable(h, side, c, byId) : options(c);
  if (ai === 'rand') {
    const some = cards.filter(c => can(c).length), c = some[Math.floor(rnd() * some.length)], o = can(c);
    return { a: c.id, stat: o[Math.floor(rnd() * o.length)] };
  }
  const value = (c, k) => fx ? valueOf(h, side, c, k) : c.stats[k] || 0;
  const score = ai !== 'smart' ? value : fx ? (c, k) => beaten(h, side, k, value(c, k), odds) : (c, k) => odds[k][value(c, k)];
  let best = null;
  for (const c of cards) for (const k of can(c)) {
    const s = score(c, k);
    if (!best || s > best.s || (s === best.s && total(c) < total(best.c))) best = { c, k, s };
  }
  return { a: best.c.id, stat: best.k };
}

/**
 * The computer defends with hand `ids` against value `av` of statistic `stat`: the attacker's card is face up, as it
 * is for the player. ai 'rand' any card; 'high' its highest value in the statistic; 'smart' the cheapest card (lowest
 * total) that beats it, else one that ties (the pot, and the attack to the computer), else the cheapest of all.
 * av is the printed value; h as in cpuAttack: ids is then the hand of who defends, before the turn is played. card: the attacker's, for
 * the effects that look at it.
 */
export function cpuDefend(ids, stat, av, ai, rnd, byId, h = null, card = null) {
  const cards = ids.map(byId), fx = !!h?.fx, side = fx && other(h.att);
  if (ai === 'rand') return cards[Math.floor(rnd() * cards.length)].id;
  const v = c => fx ? valueOf(h, side, c, stat) : c.stats[stat] || 0;
  if (ai === 'high') return cards.reduce((x, c) => v(c) > v(x) ? c : x).id;
  const foe = fx ? worth(h, h.att, av, stat, card).v : av, how = c => fx ? compare(h, side, stat, v(c), foe).d : Math.sign(v(c) - foe);
  const beat = cards.filter(c => how(c) > 0), tie = cards.filter(c => how(c) === 0);
  return lowest(beat.length ? beat : tie.length ? tie : cards).id;
}
