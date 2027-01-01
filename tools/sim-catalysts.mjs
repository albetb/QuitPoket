// The simulator of the catalysts (passive effects of a deck, docs/catalizzatori.md): how much each one is worth, alone
// and in threes, in the "Mano di 3" with decks of at most DECK_POINTS points. The 15 of the set are in the app too (js/catalysts.js,
// js/hand.js), written apart: tests/catalysts.test.js checks that the two play the same game.
//   node tools/sim-catalysts.mjs check      it plays the same games as js/hand.js, turn by turn, without effects and with random catalysts
//   node tools/sim-catalysts.mjs table      each effect of the table of N3 alone against no effect ("extra": the variants tried)
//   node tools/sim-catalysts.mjs set        the proposed set: alone, and with the deck that suits it best (--fit=<games>: thinking)
//   node tools/sim-catalysts.mjs triples    every three of the set against nothing (--rules=1: its rules too; --think=3 --part=1/4 --with=<id>: thinking)
//   node tools/sim-catalysts.mjs versus --sets=a+b+c,d+e+f   these threes against nothing and against other threes
//   node tools/sim-catalysts.mjs rules      the rules that change for both sides: what they do to the game and to each deck (--fit: a deck made for each)
//   node tools/sim-catalysts.mjs problems   the rules as a remedy: what DECKS win against decks that insist on one thing
//   node tools/sim-catalysts.mjs decks      make the decks again (DECKS below), with rounds of hill climbing
// Options: --n=<games a test>, --only=<id,id,...>, --think=3 (table, versus: both players "thinking"; in set, how many
// such games). The same options give the same numbers. A thinking test of 10000 games takes about half a minute.
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { rng, shuffle, winOdds } from '../js/battle.js';
import { newHand, playHand, cpuAttack, cpuDefend, playable, valueOf, compare, turnsOf } from '../js/hand.js';
import { rollPack } from '../js/cards.js';
import { DECK_SIZE, HAND_SIZE, HAND_TURNS, DECK_POINTS } from '../js/appsettings.js';

const HARD_TURNS = HAND_TURNS * 4; // as in js/hand.js
const COST = [0, 1, 2, 3, 4], POINTS = DECK_POINTS;
const MAX = 5;
const K = ['cancer', 'lungs', 'heart', 'repro', 'addict'], [CANCER, LUNGS, HEART, REPRO, ADDICT] = [0, 1, 2, 3, 4];

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const cards = catalog.map(c => {
  const s = K.map(k => c.stats[k] || 0), top = Math.max(...s);
  return { id: c.id, r: c.rarity, s, total: s.reduce((a, b) => a + b, 0), type: s.map(v => top > 0 && v === top), two: top > 0 && s.filter(v => v === top).length > 1, top };
});
const byId = new Map(cards.map(c => [c.id, c]));
const cost = ids => ids.reduce((n, id) => n + COST[byId.get(id).r], 0);

/* ---- decks ---- */
// Made by "decks" (again on 31/12/2026, with the statistics and the rarities of R11, and again for the points of now) and
// kept here, so that the tests do not depend on the search. best: the strongest found with every
// card; have<N>: the strongest with the cards of a player who has opened N boosters; fair: put together by eye (a
// random mix of rarities, good cards of each).
const DECKS = {
  best1: [31, 33, 56, 80, 20, 45, 65, 90], // 4-0-0-0-4, 16 points, wins  61.9%
  best2: [7, 33, 56, 80, 12, 39, 101, 106], // 4-0-0-0-4, 16 points, wins  56.7%
  best3: [31, 33, 80, 28, 19, 75, 82, 106], // 3-1-0-1-3, 16 points, wins  60.8%
  best4: [31, 56, 80, 28, 74, 65, 69, 87], // 3-1-0-1-3, 16 points, wins  57.4%
  best5: [31, 33, 80, 28, 27, 24, 45, 50], // 3-1-0-1-3, 16 points, wins  56.8%
  best6: [31, 56, 80, 43, 110, 75, 90, 101], // 3-0-2-0-3, 16 points, wins  56.2%
  have30a: [36, 28, 10, 27, 46, 66, 96, 99], // 0-5-1-1-1, 14 points, wins  32.4%
  have30b: [31, 11, 100, 111, 16, 30, 85, 42], // 1-3-2-1-1, 14 points, wins  40.9%
  have60a: [56, 25, 43, 100, 111, 85, 24, 106], // 2-1-3-1-1, 14 points, wins  41.6%
  have60b: [7, 31, 28, 14, 43, 96, 39, 59], // 2-1-2-1-2, 16 points, wins  56.1%
  have120a: [31, 25, 28, 111, 5, 46, 66, 67], // 0-4-1-2-1, 16 points, wins  47.3%
  have120b: [56, 25, 43, 44, 30, 46, 96, 82], // 1-3-2-1-1, 14 points, wins  38.0%
  fair1: [31, 35, 64, 70, 94, 47, 83, 90], // 2-1-1-3-1, 16 points, wins  51.6%
  fair2: [80, 28, 70, 43, 94, 23, 57, 60], // 2-1-2-2-1, 15 points, wins  36.0%
  fair3: [17, 31, 28, 44, 94, 96, 75, 90], // 2-1-2-1-2, 16 points, wins  49.3%
  fair4: [7, 17, 31, 38, 40, 96, 83, 101], // 2-2-1-0-3, 16 points, wins  54.0%
};

/* ---- the game ---- */
// g = { deck: [[], []], hand: [[], []], pot: [[c0, c1]], turn, att (0 | 1), over: null | 0 | 1 | 0.5 (a draw), sd: [side, side] }
// sd[s]: what the effects remember: { fx, boost (bonuses waiting for the card of the next turn: see next()), last (statistic of its last
// attack), lost (turns lost in a row), ties }
// A rule (both: true) holds for the two sides, whoever has it: it is put among the effects of both, once.
const draw = (g, s) => { while (g.hand[s].length < g.size && g.deck[s].length) g.hand[s].push(g.deck[s].shift()); };
const count = (g, s) => g.deck[s].length + g.hand[s].length;
const side = fx => ({ fx, boost: 0, last: -1, lost: 0, ties: 0 });

function newGame(a, b, fa, fb, rnd) {
  const rules = [...new Set([...fa, ...fb].filter(f => f.both))];
  if (rules.length) { fa = [...rules, ...fa.filter(f => !f.both)]; fb = [...rules, ...fb.filter(f => !f.both)]; }
  const g = { deck: [shuffle(a, rnd), shuffle(b, rnd)], hand: [[], []], pot: [], turn: 0, att: 0, over: null, sd: [side(fa), side(fb)], ks: [], rules, size: HAND_SIZE, limit: HAND_TURNS };
  for (const f of rules) { if (f.size) g.size = f.size; if (f.limit) g.limit = f.limit; }
  draw(g, 0);
  draw(g, 1);
  return g;
}
const copy = g => ({ ...g, deck: g.deck.map(d => d.slice()), hand: g.hand.map(d => d.slice()), pot: g.pot.slice(), sd: g.sd.map(x => ({ ...x })) });

/** The value of card c of side s in statistic k this turn, with every effect. foe: the other card (null: not known). */
let single = false; // the corrective tried: of the bonuses of one side only the highest counts, they do not add up
function value(g, s, c, k, foe) {
  let v = c.s[k];
  const att = g.att === s;
  if (single) {
    let more = 0, less = 0;
    for (const f of g.sd[s].fx) if (f.val) more = Math.max(more, f.val(v, c, k, g, s, att, foe) - v);
    for (const f of g.sd[1 - s].fx) if (f.foe) less = Math.min(less, f.foe(v, c, k, g, s, att, foe) - v);
    return Math.max(0, Math.min(MAX, v + more + less));
  }
  for (const f of g.sd[s].fx) if (f.val) v = f.val(v, c, k, g, s, att, foe);
  for (const f of g.sd[1 - s].fx) if (f.foe) v = f.foe(v, c, k, g, s, att, foe);
  for (const f of g.rules) if (f.cap) v = f.cap(v, k); // after every bonus
  return v > MAX ? MAX : v < 0 ? 0 : v;
}
/** Who wins: 1 side s, -1 the other, 0 a tie (v and w: their values). */
function outcome(g, s, k, v, w) {
  let d = v > w ? 1 : v < w ? -1 : 0;
  for (const f of g.rules) if (f.beats) d = f.beats(v, w, d, k, g);
  const o = 1 - s, a = g.sd[s].fx, b = g.sd[o].fx;
  if (!a.length && !b.length) return d;
  if (v === w - 1) { for (const f of a) if (f.near && f.near(k, g, s, g.att === s)) d = 0; }
  else if (v === w + 1) for (const f of b) if (f.near && f.near(k, g, o, g.att === o)) d = 0;
  if (d) return d;
  for (const f of a) if (f.tie && f.tie(k, g, s, g.att === s, v !== w, v)) d++;
  for (const f of b) if (f.tie && f.tie(k, g, o, g.att === o, v !== w, w)) d--;
  return Math.sign(d);
}
/** The statistics card c can attack with. */
function options(g, s, c) {
  const o = [];
  for (let k = 0; k < 5; k++) if (c.s[k] > 0 || (g.sd[s].fx.length && value(g, s, c, k, null) > 0)) o.push(k);
  if (!o.length) o.push(CANCER);
  for (const f of g.rules) if (f.legal) {
    // Only what the rule allows; if no card in hand has any of it, the rule is suspended for this turn.
    const ok = o.filter(k => f.legal(k, g, s));
    if (ok.length || g.hand[s].some(x => x.s.some((v, k) => v > 0 && f.legal(k, g, s)))) return ok;
  }
  return o;
}

/** Play a turn (js/hand.js playHand, with the effects): the attacker's card a on k, the defender's d. */
function play(g, a, k, d) {
  const s = g.att, o = 1 - s;
  g.hand[s].splice(g.hand[s].indexOf(a), 1);
  g.hand[o].splice(g.hand[o].indexOf(d), 1);
  const res = outcome(g, s, k, value(g, s, a, k, d), value(g, o, d, k, a));
  const win = res > 0 ? s : res < 0 ? o : null, mine = s ? [d, a] : [a, d];
  g.sd[0].boost = g.sd[1].boost = 0;
  g.sd[s].last = k;
  g.ks = [...g.ks, k];
  g.turn++;
  const pot = g.pot;
  if (win === null) {
    g.pot.push(mine);
    g.att = o;
    g.sd[0].ties++;
    g.sd[1].ties++;
    if (!count(g, 0) && !count(g, 1)) { for (const [x, y] of g.pot) { g.deck[0].push(x); g.deck[1].push(y); } g.pot = []; }
  } else {
    const spoils = [mine[win], mine[1 - win], ...pot.flatMap(x => [x[win], x[1 - win]])];
    // Cards that the loser takes back.
    const L = 1 - win;
    for (const f of g.sd[L].fx) if (f.back) for (const c of f.back(g, L, mine, pot, spoils)) {
      const i = spoils.indexOf(c);
      if (i >= 0) { spoils.splice(i, 1); g.deck[L].push(c); }
    }
    g.deck[win].push(...spoils);
    g.pot = [];
    g.att = win;
    g.sd[win].lost = 0;
    g.sd[L].lost++;
  }
  for (const x of [0, 1]) for (const f of g.sd[x].fx) if (f.after) f.after(g, x, win, mine, pot, k, s);
  for (const f of g.rules) if (f.att) g.att = f.att(g, win, s);
  draw(g, 0);
  draw(g, 1);
  const n0 = count(g, 0), n1 = count(g, 1), more = n0 > n1 ? 0 : n1 > n0 ? 1 : null;
  g.over = !n0 ? 1 : !n1 ? 0 : g.turn >= g.limit && more !== null ? more : g.turn >= g.limit * 4 ? more ?? 0.5 : null;
  return win;
}

/* ---- the players ---- */
// "Quick": the app's 'smart' computer (cpuAttack, cpuDefend), but it reads the values with the effects of both sides
// and counts what a tie is worth. Without effects it is the same player (see check()).
const same = new Map(); // equal cards of the catalogue together: { c, n }
for (const c of cards) { const key = c.r + ':' + c.s; if (same.has(key)) same.get(key).n++; else same.set(key, { c, n: 1 }); }
const REF = [...same.values()];
const under = K.map((_, k) => Array.from({ length: MAX + 2 }, (_, v) => cards.filter(c => c.s[k] < v).length)); // cards with less than v

function attack(g) {
  const s = g.att, o = 1 - s, mine = g.sd[s].fx, his = g.sd[o].fx;
  // The fast way: only this side's values change, and not because of the other's card.
  const fast = !g.rules.some(f => f.beats || f.cap) && !his.some(f => f.val || f.foe || f.tie || f.near) && !mine.some(f => f.vs || f.foe || f.tie || f.near || f.keep);
  const tieIsGood = mine.some(f => f.keep && f.keep(g, s)) ? 0.5 : 0;
  const vs = mine.some(f => f.vs) || his.some(f => f.vs), seen = [];
  let best = null, bs = -1;
  for (const c of g.hand[s]) for (const k of options(g, s, c)) {
    let p = 0;
    if (fast) p = under[k][mine.length ? value(g, s, c, k, null) : c.s[k]];
    else if (vs) for (const { c: f, n } of REF) {
      const r = outcome(g, s, k, value(g, s, c, k, f), value(g, o, f, k, c));
      p += r > 0 ? n : r === 0 ? n * tieIsGood : 0;
    } else {
      // The other's values do not depend on card c: count them once for each statistic.
      if (!seen[k]) { seen[k] = [0, 0, 0, 0, 0, 0]; for (const { c: f, n } of REF) seen[k][value(g, o, f, k, null)] += n; }
      const v = value(g, s, c, k, null);
      for (let w = 0; w <= MAX; w++) if (seen[k][w]) { const r = outcome(g, s, k, v, w); p += seen[k][w] * (r > 0 ? 1 : r === 0 ? tieIsGood : 0); }
    }
    if (p > bs || (p === bs && c.total < best.c.total)) { bs = p; best = { c, k }; }
  }
  return [best.c, best.k];
}

function defend(g, a, k) {
  const s = 1 - g.att, plain = !g.sd[0].fx.length && !g.sd[1].fx.length;
  let best = null, br = -2;
  for (const c of g.hand[s]) {
    const r = plain ? Math.sign(c.s[k] - a.s[k]) : outcome(g, s, k, value(g, s, c, k, a), value(g, 1 - s, a, k, c));
    if (r > br || (r === br && c.total < best.total)) { br = r; best = c; }
  }
  return best;
}

// "Thinking": tries every move, plays each one on a few turns (both sides "quick") with the cards it cannot see mixed
// again, and keeps the one that leaves it best off. It finds by itself how to use an effect.
const TRIES = 8, AHEAD = 4;
function look(g, s, move, rnd) {
  const seen = copy(g), o = 1 - s;
  // What s does not see: the other's hand and both decks (when it defends the attacker's card is already out).
  seen.deck[s] = shuffle(seen.deck[s], rnd);
  const n = seen.hand[o].length, keep = move.a && s !== g.att ? [move.a] : [];
  const rest = shuffle([...seen.hand[o].filter(c => !keep.includes(c)), ...seen.deck[o]], rnd);
  seen.hand[o] = [...keep, ...rest.splice(0, n - keep.length)];
  seen.deck[o] = rest;
  play(seen, move.a, move.k, move.d || defend(seen, move.a, move.k));
  for (let i = 0; i < AHEAD && seen.over === null; i++) { const [a, k] = attack(seen); play(seen, a, k, defend(seen, a, k)); }
  if (seen.over !== null) return seen.over === s ? 1 : seen.over === o ? 0 : 0.5;
  const lead = count(seen, s) - count(seen, o), left = g.limit - seen.turn;
  return 1 / (1 + Math.exp(-(lead + (seen.att === s ? 0.8 : -0.8)) / (1 + 0.35 * Math.max(0, left))));
}
function think(g, s, moves, rnd) {
  if (moves.length === 1) return moves[0];
  const seed = Math.floor(rnd() * 2 ** 31);
  let best = null, bs = -1;
  for (const m of moves) {
    let p = 0;
    for (let i = 0; i < TRIES; i++) p += look(g, s, m, rng(seed + i * 7919));
    if (p > bs + 1e-9) { bs = p; best = m; }
  }
  return best;
}
function thinkAttack(g, rnd) {
  const [a, k] = attack(g), moves = [{ a, k }]; // on equal results, the quick player's
  for (const c of g.hand[g.att]) for (const x of options(g, g.att, c)) if (c !== a || x !== k) moves.push({ a: c, k: x });
  const m = think(g, g.att, moves, rnd);
  return [m.a, m.k];
}
function thinkDefend(g, a, k, rnd) {
  const d = defend(g, a, k);
  return think(g, 1 - g.att, [{ a, k, d }, ...g.hand[1 - g.att].filter(c => c !== d).map(c => ({ a, k, d: c }))], rnd).d;
}

// The computer of the first battles (js/hand.js cpuAttack and cpuDefend, reading the values with the effects): 'rand'
// a card and one of its statistics at random, 'high' its highest value. 'smart' is the quick player above.
function aiAttack(g, ai, rnd) {
  const s = g.att, hand = g.hand[s];
  // (Among the cards that can be played: with Assuefazione one may have no statistic left.)
  if (ai === 'rand') { const some = hand.filter(c => options(g, s, c).length), c = some[Math.floor(rnd() * some.length)], o = options(g, s, c); return [c, o[Math.floor(rnd() * o.length)]]; }
  let best = null, bs = -1;
  for (const c of hand) for (const k of options(g, s, c)) {
    const v = value(g, s, c, k, null);
    if (v > bs || (v === bs && c.total < best[0].total)) { bs = v; best = [c, k]; }
  }
  return best;
}
function aiDefend(g, a, k, ai, rnd) {
  const s = 1 - g.att, hand = g.hand[s];
  if (ai === 'rand') return hand[Math.floor(rnd() * hand.length)];
  return hand.reduce((x, c) => value(g, s, c, k, a) > value(g, s, x, k, a) ? c : x);
}

/** Play a game: who wins (0, 1, or 0.5: a draw). slow: which sides think (1: the first, 2: the second, 3: both).
 *  ai: how side 1 plays, when it is not the 'smart' one (the enemies of battles 1-6, js/enemies.js). */
function game(a, b, fa, fb, seed, slow = 0, tally = null, ai = 'smart') {
  const rnd = rng(seed), g = newGame(a, b, fa, fb, rnd);
  while (g.over === null) {
    const s = g.att, dumb = ai !== 'smart';
    const [c, k] = dumb && s === 1 ? aiAttack(g, ai, rnd) : slow & 1 << s ? thinkAttack(g, rnd) : attack(g);
    const d = dumb && s === 0 ? aiDefend(g, c, k, ai, rnd) : slow & 2 >> s ? thinkDefend(g, c, k, rnd) : defend(g, c, k);
    const w = play(g, c, k, d);
    if (tally) { tally.k[k]++; if (w === null) tally.tie++; else if (w !== s) tally.def++; }
  }
  if (tally) { tally.turns += g.turn; tally.games++; if (g.turn < g.limit) tally.ko++; }
  return g.over;
}

/* ---- the effects ---- */
// val(v, c, k, g, s, att, foe): the value of a card of its side; foe(...): of a card of the other side; tie(k, g, s, att, near): it
// wins the ties; near(k, g, s, att): one point less is a tie; keep(g, s): a tie leaves it the attack; back(...): cards it
// takes back; after(...): what it remembers. vs: the value depends on the other's card.
// A bonus never lifts a 0 ("up"), except where the name says "0 too": see the document.
const up = (v, n = 1) => v > 0 ? v + n : 0;
const second = c => { const o = c.s.filter(v => v > 0).sort((x, y) => x - y); return o.length > 1 ? c.s.indexOf(o[1]) : -1; };
const FX = {};
const fx = (id, label, hooks) => { FX[id] = { id, label, ...hooks }; };
// The first ideas, tried and dropped or changed (docs/catalizzatori.md, "Effetti scartati"). "0 too": the bonus lifts a 0 too, as it did there.
fx('second2', '+2 alla seconda stat più bassa', { val: (v, c, k) => k === second(c) ? v + 2 : v });
fx('addict2', '+2 Dipendenza a chi non ce l\'ha (0 too)', { val: (v, c, k) => k === ADDICT && !c.s[k] ? 2 : v });
fx('addict1', '+1 Dipendenza (0 too)', { val: (v, c, k) => k === ADDICT ? v + 1 : v });
fx('min1', 'Minimo 1 a tutte le stat', { val: v => Math.max(v, 1) });
fx('top1', '+1 alla stat più alta', { val: (v, c, k) => c.type[k] ? v + 1 : v });
fx('late16', '+1 a tutte dal turno 16 (0 too)', { val: (v, c, k, g) => g.turn >= 15 ? v + 1 : v });
fx('late16up', '+1 a tutte dal turno 16', { val: (v, c, k, g) => g.turn >= 15 ? up(v) : v });
K.forEach((id, i) => {
  fx('plus0_' + id, `+1 ${id} (0 too)`, { val: (v, c, k) => k === i ? v + 1 : v });
  fx('plus_' + id, `+1 ${id}`, { val: (v, c, k) => k === i ? up(v) : v });
  fx('tie_' + id, `Vinci le parità di ${id}`, { tie: k => k === i });
  fx('near_' + id, `Con ${id} pareggi anche con -1`, { near: k => k === i });
  fx('low_' + id, `Con 1 o 2 in ${id} vale il doppio`, { val: (v, c, k) => k === i && (c.s[k] === 1 || c.s[k] === 2) ? v + c.s[k] : v });
});
fx('low_all', 'Ogni 1 o 2 vale il doppio', { val: (v, c, k) => c.s[k] === 1 || c.s[k] === 2 ? v + c.s[k] : v });
fx('tie_all', 'Vinci tutte le parità', { tie: () => true });
fx('near_all', 'Pareggi sempre anche con -1', { near: () => true });
// (If both sides have it, the attack goes to the other side as always.)
const mineOnly = (g, x) => !g.sd[1 - x].fx.some(f => f.keep);
const again = most => ({ keep: (g, s) => g.sd[s].ties < most && mineOnly(g, s), after: (g, x, win) => { if (win === null && g.sd[x].ties <= most && mineOnly(g, x)) g.att = x; } });
fx('again', 'Primo pareggio: ritocca a te', again(1));
fx('early3', '+1 a tutte nei primi 3 turni (0 too)', { val: (v, c, k, g) => g.turn < 3 ? v + 1 : v });
fx('early3up', '+1 a tutte nei primi 3 turni', { val: (v, c, k, g) => g.turn < 3 ? up(v) : v });
fx('antidote', 'Leggendarie avversarie: -1 alla stat più alta', { foe: (v, c, k) => c.r === 4 && c.type[k] ? v - 1 : v });
fx('back4', 'Perdi un piatto di 4 o più: riprendi una carta', { back: (g, L, mine, pot) => pot.length >= 2 ? [pot[0][L]] : [] });
fx('rarer2', '+1 contro 2 rarità in più', { vs: true, val: (v, c, k, g, s, att, foe) => foe && foe.r >= c.r + 2 ? up(v) : v });
fx('hand2', '+1 con 2 carte in mano', { val: (v, c, k, g, s) => g.hand[s].length + (g.hand[s].includes(c) ? 0 : 1) <= 2 ? up(v) : v });
fx('streak3', '+1 dopo 3 turni persi di fila', { val: (v, c, k, g, s) => g.sd[s].lost >= 3 ? up(v) : v });
const TABLE = Object.keys(FX);
// Variants tried for the set.
fx('x_tiecan5', 'parita cancro solo 5=5', { tie: (k, g, s, att, near, v) => k === CANCER && v === 5 });
fx('x_tiecanlt5', 'parita cancro solo sotto 5', { tie: (k, g, s, att, near, v) => k === CANCER && v < 5 });
fx('x_tiecanatt', 'parita cancro in attacco', { tie: (k, g, s, att) => k === CANCER && att });
fx('x_tiecandef', 'parita cancro in difesa', { tie: (k, g, s, att) => k === CANCER && !att });
fx('x_tielunatt', 'parita polmoni in attacco', { tie: (k, g, s, att) => k === LUNGS && att });
fx('x_tielundef', 'parita polmoni in difesa', { tie: (k, g, s, att) => k === LUNGS && !att });
fx('x_plus_can_att', '+1 cancro att', { val: (v, c, k, g, s, att) => k === CANCER && att ? up(v) : v });
fx('x_plus_can_def', '+1 cancro def', { val: (v, c, k, g, s, att) => k === CANCER && !att ? up(v) : v });
fx('x_plus_lun_att', '+1 polm att', { val: (v, c, k, g, s, att) => k === LUNGS && att ? up(v) : v });
fx('x_plus_lun_def', '+1 polm def', { val: (v, c, k, g, s, att) => k === LUNGS && !att ? up(v) : v });
fx('x_top_def', '+1 top def', { val: (v, c, k, g, s, att) => c.type[k] && !att ? up(v) : v });
fx('x_top_att', '+1 top att', { val: (v, c, k, g, s, att) => c.type[k] && att ? up(v) : v });
fx('x_top_com', '+1 comuni', { val: (v, c, k, g, s, att) => c.r === 0 ? up(v) : v });
fx('x_top2_com', '+2 comuni', { val: (v, c, k, g, s, att) => c.r === 0 ? up(v, 2) : v });
fx('x_com_unc', '+1 comuni e non comuni', { val: (v, c, k, g, s, att) => c.r <= 1 ? up(v) : v });
fx('x_min2can', 'min 2 cancro (0 resta 0)', { val: (v, c, k) => k === CANCER && v ? Math.max(v, 2) : v });
fx('x_min3can', 'min 3 cancro (0 resta 0)', { val: (v, c, k) => k === CANCER && v ? Math.max(v, 3) : v });
fx('x_min3lun', 'min 3 polmoni (0 resta 0)', { val: (v, c, k) => k === LUNGS && v ? Math.max(v, 3) : v });
fx('x_min1lun', 'min 1 polmoni', { val: (v, c, k) => k === LUNGS ? Math.max(v, 1) : v });
fx('x_min1can', 'min 1 cancro', { val: (v, c, k) => k === CANCER ? Math.max(v, 1) : v });
fx('x_min2all', 'min 2 (0 resta 0)', { val: v => v ? Math.max(v, 2) : v });
fx('x_min3all', 'min 3 (0 resta 0)', { val: v => v ? Math.max(v, 3) : v });
fx('x_min1rare', 'min 1 a tutte, solo Rare o meno', { val: (v, c) => c.r <= 2 ? Math.max(v, 1) : v });
fx('x_min1com', 'min 1 a tutte, solo Comuni', { val: (v, c) => c.r === 0 ? Math.max(v, 1) : v });
fx('x_min1def', 'min 1 a tutte, in difesa', { val: (v, c, k, g, s, att) => !att ? Math.max(v, 1) : v });
for (const t of [12, 14, 17]) fx('x_late' + t, '+1 dal turno ' + t, { val: (v, c, k, g) => g.turn >= t - 1 ? up(v) : v });
for (const t of [4, 5, 6, 7]) fx('x_early' + t, '+1 primi ' + t, { val: (v, c, k, g) => g.turn < t ? up(v) : v });
fx('x_early3two', '+2 primi 3', { val: (v, c, k, g) => g.turn < 3 ? up(v, 2) : v });
fx('x_anti', '-1 a tutte le stat delle Leggendarie', { foe: (v, c) => c.r === 4 ? v - 1 : v });
fx('x_anti34', '-1 top Epiche e Leggendarie', { foe: (v, c, k) => c.r >= 3 && c.type[k] ? v - 1 : v });
fx('x_anti2', '-2 top Leggendarie', { foe: (v, c, k) => c.r === 4 && c.type[k] ? v - 2 : v });
fx('x_back2', 'perdi piatto: riprendi una', { back: (g, L, mine, pot) => pot.length ? [pot[0][L]] : [] });
fx('x_back2all', 'perdi piatto: riprendi tutte le tue', { back: (g, L, mine, pot) => pot.map(x => x[L]) });
// "The next card has +n": what gives it is remembered in the bits of boost, one for each effect, for one turn only.
let bits = 0;
const next = (n, when) => { const bit = 1 << bits++; return { val: (v, c, k, g, s) => g.sd[s].boost & bit ? up(v, n) : v, after: (g, x, ...rest) => { if (when(g, x, ...rest)) g.sd[x].boost |= bit; } }; };
fx('x_chain', 'dopo una vittoria +1', next(1, (g, x, win) => win === x));
fx('x_chainatt', 'vinci in difesa, attacco dopo +1', next(1, (g, x, win, m, p, k, s) => win === x && s !== x));
fx('x_afterloss', 'dopo una sconfitta +1', next(1, (g, x, win) => win === 1 - x));
fx('x_streak2', 'dopo 2 sconfitte di fila +1', { val: (v, c, k, g, s) => g.sd[s].lost >= 2 ? up(v) : v });
fx('x_potrich', 'vinci un piatto: +1', next(1, (g, x, win, m, pot) => win === x && pot.length));
fx('x_potrich2', 'vinci un piatto: +2', next(2, (g, x, win, m, pot) => win === x && pot.length));
fx('x_tieboost', 'dopo un pareggio +1', next(1, (g, x, win) => win === null));
fx('x_sacr', 'perdi una Comune: +1', next(1, (g, x, win, m) => win === 1 - x && m[x].r === 0));
fx('x_sacr2', 'perdi una Comune: +2', next(2, (g, x, win, m) => win === 1 - x && m[x].r === 0));
fx('x_vers', 'attacchi con stat diversa dall ultima +1', { val: (v, c, k, g, s, att) => att && g.sd[s].last >= 0 && g.sd[s].last !== k ? up(v) : v });
fx('x_same', 'attacchi con la stessa stat dell ultima +1', { val: (v, c, k, g, s, att) => att && g.sd[s].last === k ? up(v) : v });
fx('x_two', 'carte con due tipi +1', { val: (v, c) => c.two ? up(v) : v });
fx('x_twostat', 'carte con due o piu stat +1 alla piu bassa', { val: (v, c, k) => { const o = c.s.filter(x => x > 0); return o.length > 1 && c.s[k] === Math.min(...o) ? up(v) : v; } });
fx('x_lowest', '+1 a chi difende da Cancro/Polmoni con altro tipo', { val: (v, c, k, g, s, att) => !att && !c.type[k] ? up(v) : v });
fx('x_rarer1', '+1 contro 1 rarita in piu', { vs: true, val: (v, c, k, g, s, att, foe) => foe && foe.r >= c.r + 1 ? up(v) : v });
fx('x_rarer2two', '+2 contro 2 rarita in piu', { vs: true, val: (v, c, k, g, s, att, foe) => foe && foe.r >= c.r + 2 ? up(v, 2) : v });
fx('x_rarer2top', '+1 0 too contro 2 rarita in piu', { vs: true, val: (v, c, k, g, s, att, foe) => foe && foe.r >= c.r + 2 ? v + 1 : v });
fx('x_neardef', 'difesa: -1 e pareggio', { near: (k, g, s, att) => !att });
fx('x_nearcl', 'cancro o polmoni: -1 e pareggio', { near: k => k <= LUNGS });
fx('x_nearcldef', 'cancro o polmoni, in difesa: -1 e pareggio', { near: (k, g, s, att) => k <= LUNGS && !att });
fx('x_nearclatt', 'cancro o polmoni, in attacco: -1 e pareggio', { near: (k, g, s, att) => k <= LUNGS && att });
fx('x_again2', 'ogni pareggio ritocca a te', again(Infinity));
fx('x_behind', 'se hai meno carte: +1', { val: (v, c, k, g, s) => count(g, s) < count(g, 1 - s) ? up(v) : v });
fx('x_behind4', 'se hai 4 carte meno: +1', { val: (v, c, k, g, s) => count(g, s) <= count(g, 1 - s) - 4 ? up(v) : v });
fx('y_once', 'primo piatto perso: riprendi una carta', { back: (g, L, mine, pot) => pot.length && !g.sd[L].took ? (g.sd[L].took = 1, [pot[0][L]]) : [] });
fx('y_onceall', 'primo piatto perso: riprendi tutte le tue', { back: (g, L, mine, pot) => pot.length && !g.sd[L].took ? (g.sd[L].took = 1, pot.map(x => x[L])) : [] });
fx('y_common', 'piatto perso: riprendi una Comune', { back: (g, L, mine, pot) => { const c = [...pot.map(x => x[L]), mine[L]].find(c => c.r === 0); return pot.length && c ? [c] : []; } });
fx('y_low', 'piatto perso: riprendi la tua piu debole', { back: (g, L, mine, pot) => pot.length ? [[...pot.map(x => x[L]), mine[L]].reduce((a, b) => b.r < a.r || (b.r === a.r && b.total < a.total) ? b : a)] : [] });
fx('y_def', 'piatto perso in difesa: riprendi una', { back: (g, L, mine, pot) => pot.length && g.att !== L ? [pot[0][L]] : [] });
fx('y_e8', '+1 primi 8', { val: (v, c, k, g) => g.turn < 8 ? up(v) : v });
fx('y_e10', '+1 primi 10', { val: (v, c, k, g) => g.turn < 10 ? up(v) : v });
fx('y_e42', '+2 primi 4', { val: (v, c, k, g) => g.turn < 4 ? up(v, 2) : v });
fx('y_e52', '+2 primi 5', { val: (v, c, k, g) => g.turn < 5 ? up(v, 2) : v });
fx('y_l16t2', '+2 dal turno 18', { val: (v, c, k, g) => g.turn >= 17 ? up(v, 2) : v });
fx('y_chain2', 'dopo una vittoria +2', next(2, (g, x, win) => win === x));
fx('y_versdef', 'stat diversa att, 0 too', { val: (v, c, k, g, s, att) => att && g.sd[s].last >= 0 && g.sd[s].last !== k ? v + 1 : v });
fx('y_ctypedef', 'tipo Cancro +1 a tutto in difesa', { val: (v, c, k, g, s, att) => c.type[0] && !att ? up(v) : v });
fx('y_ltype', 'tipo Polmoni +1 a tutto', { val: (v, c, k, g, s, att) => c.type[1] ? up(v) : v });
fx('y_ltypedef', 'tipo Polmoni difende Cancro con +1 (0 too)', { val: (v, c, k, g, s, att) => !att && c.type[1] && k === 0 ? v + 1 : v });
fx('y_swap', 'in difesa tipo Polmoni usa il valore Polmoni contro Cancro (-1)', { val: (v, c, k, g, s, att) => !att && c.type[1] && k === 0 ? Math.max(v, c.s[1] - 1) : v });
fx('y_foecan', 'Cancro avversario 5 vale 4', { foe: (v, c, k) => k === 0 && v >= 5 ? 4 : v });
fx('y_foecandef', 'quando difendi, Cancro avversario -1', { foe: (v, c, k, g, s, att) => k === 0 && att ? v - 1 : v });
fx('y_foefirst', 'attacchi avversari con la stessa stat dell ultimo: -1', { foe: (v, c, k, g, s, att) => att && g.sd[s].last === k ? v - 1 : v });
fx('z_rare', 'piatto perso: riprendi una carta, Rara o meno', { back: (g, L, mine, pot) => { const c = pot.map(x => x[L]).find(c => c.r <= 2); return c ? [c] : []; } });
fx('z_unc', 'piatto perso: riprendi una carta, Non comune o meno', { back: (g, L, mine, pot) => { const c = pot.map(x => x[L]).find(c => c.r <= 1); return c ? [c] : []; } });
fx('z_oncerare', 'primo piatto perso: riprendi una carta, Rara o meno', { back: (g, L, mine, pot) => { const c = pot.map(x => x[L]).find(c => c.r <= 2); return c && !g.sd[L].took ? (g.sd[L].took = 1, [c]) : []; } });
fx('z_onceatt', 'primo piatto perso attaccando', { back: (g, L, mine, pot) => pot.length && g.att === L && !g.sd[L].took ? (g.sd[L].took = 1, [pot[0][L]]) : [] });
fx('z_second', 'secondo piatto perso', { back: (g, L, mine, pot) => { if (!pot.length) return []; g.sd[L].took = (g.sd[L].took || 0) + 1; return g.sd[L].took === 2 ? [pot[0][L]] : []; } });
fx('w_sacr1', 'perdi una Comune o Non comune: +1', next(1, (g, x, win, m) => win === 1 - x && m[x].r <= 1));
fx('w_sacr2', 'perdi una Comune o Non comune: +2', next(2, (g, x, win, m) => win === 1 - x && m[x].r <= 1));
fx('w_again2', 'primi due pareggi: ritocca a te', again(2));
// Weaker versions tried on 31/12/2026, after R11 had made nearly every effect too strong.
for (const t of [18, 19]) fx('v_late' + t, '+1 dal turno ' + t, { val: (v, c, k, g) => g.turn >= t - 1 ? up(v) : v });
fx('v_last5', '+1 negli ultimi 5 turni', { val: (v, c, k, g) => g.turn >= g.limit - 5 ? up(v) : v });
fx('v_last4', '+1 negli ultimi 4 turni', { val: (v, c, k, g) => g.turn >= g.limit - 4 ? up(v) : v });
fx('v_last3', '+1 negli ultimi 3 turni (con Emivita, di 12) e nello spareggio', { val: (v, c, k, g) => g.turn >= g.limit - 3 ? up(v) : v });
fx('v_chaindef', 'dopo un turno vinto, +1 se poi difendi', { val: (v, c, k, g, s, att) => !att && g.sd[s].won ? up(v) : v, after: (g, x, win) => { g.sd[x].won = win === x; } });
fx('v_chain2', 'dopo 2 turni vinti di fila, +1', { val: (v, c, k, g, s) => g.sd[s].run >= 2 ? up(v) : v, after: (g, x, win) => { g.sd[x].run = win === x ? (g.sd[x].run || 0) + 1 : 0; } });
fx('v_versfirst', 'la prima volta che attacchi con una statistica, +1', { val: (v, c, k, g, s, att) => att && !(g.sd[s].seen >> k & 1) ? up(v) : v, after: (g, x, win, m, p, k, s) => { if (x === s) g.sd[x].seen |= 1 << k; } });
fx('v_versnew2', 'attacchi con una stat diversa dalle ultime due: +1', { val: (v, c, k, g, s, att) => att && g.sd[s].last >= 0 && g.sd[s].last !== k && g.sd[s].prev !== k ? up(v) : v, after: (g, x, win, m, p, k, s) => { if (x === s) { g.sd[x].prev = g.sd[x].now ?? -1; g.sd[x].now = k; } } });
fx('v_min3cldef', 'in difesa Cancro e Polmoni a 1 o 2 valgono 3', { val: (v, c, k, g, s, att) => !att && k <= LUNGS && v ? Math.max(v, 3) : v });
fx('v_min3clatt', 'in attacco Cancro e Polmoni a 1 o 2 valgono 3', { val: (v, c, k, g, s, att) => att && k <= LUNGS && v ? Math.max(v, 3) : v });
const EXTRA = Object.keys(FX).filter(x => !TABLE.includes(x));
fx('w_min3cl', 'min 3 in Cancro e Polmoni (0 resta 0)', { val: (v, c, k) => k <= LUNGS && v ? Math.max(v, 3) : v });
fx('w_min2x', 'min 3 alle carte Rare o meno (0 resta 0)', { val: (v, c) => v && c.r <= 2 ? Math.max(v, 3) : v });
// Rules: they change the game for both sides, whoever has them.
const RULES = [];
const rule = (id, label, hooks) => { fx(id, label, { both: true, ...hooks }); RULES.push(id); };
const streak = (g, n) => { const l = g.ks.slice(-n); return l.length === n && l.every(k => k === l[0]) ? l[0] : -1; };
rule('r_3row', 'Una statistica non si attacca 3 volte di fila (contano tutti e due)', { legal: (k, g) => streak(g, 2) !== k });
rule('r_2row', 'Una statistica non si attacca 2 volte di fila (contano tutti e due)', { legal: (k, g) => streak(g, 1) !== k });
rule('r_own2', 'Nessuno attacca con la sua ultima statistica', { legal: (k, g, s) => g.sd[s].last !== k });
rule('r_max2', 'Ognuno attacca con la stessa statistica al massimo 2 volte di fila', { legal: (k, g, s) => (g.sd[s].used?.[k] || 0) < 2, after: (g, x, win, m, p, k, s) => { if (x === s) { const u = [0, 0, 0, 0, 0]; u[k] = (g.sd[x].used?.[k] || 0) + 1; g.sd[x].used = u; } } });
rule('r_max3', 'Ognuno attacca con la stessa statistica al massimo 3 volte di fila', { legal: (k, g, s) => (g.sd[s].used?.[k] || 0) < 3, after: FX.r_max2.after });
rule('r_cap4', 'Nessuna statistica vale piu di 4', { val: v => Math.min(v, 4) });
rule('r_cap3', 'Nessuna statistica vale piu di 3', { val: v => Math.min(v, 3) });
rule('r_capcan4', 'Il Cancro vale al massimo 4', { cap: (v, k) => k === CANCER ? Math.min(v, 4) : v });
rule('r_capcan3', 'Il Cancro vale al massimo 3', { val: (v, c, k) => k === CANCER ? Math.min(v, 3) : v });
rule('r_nocan5', 'Nei primi 6 turni non si attacca con il Cancro', { legal: (k, g) => g.turn >= 6 || k !== CANCER });
rule('r_1b5', 'Un 1 batte un 5', { beats: (v, w, d) => v === 1 && w === 5 ? 1 : v === 5 && w === 1 ? -1 : d });
rule('r_12b5', 'Un 1 o un 2 battono un 5', { beats: (v, w, d) => (v === 1 || v === 2) && w === 5 ? 1 : v === 5 && (w === 1 || w === 2) ? -1 : d });
rule('r_tieatt', 'Le parità le vince chi attacca', { tie: (k, g, s, att) => att });
rule('r_tiedef', 'Le parità le vince chi difende', { tie: (k, g, s, att) => !att });
rule('r_near', 'Un punto di differenza è un pareggio', { beats: (v, w, d) => Math.abs(v - w) === 1 ? 0 : d });
rule('r_alt', 'Si attacca un turno a testa', { att: (g, win, s) => 1 - s });
rule('r_loser', 'Attacca chi ha perso il turno', { att: (g, win, s) => win === null ? 1 - s : 1 - win });
rule('r_12t', 'La partita dura 12 turni', { limit: 12 });
rule('r_30t', 'La partita dura 30 turni', { limit: 30 });
rule('r_hand2', 'Si gioca con 2 carte in mano', { size: 2 });
rule('r_hand4', 'Si gioca con 4 carte in mano', { size: 4 });
rule('r_min3', 'Gli 1 e i 2 valgono 3 per tutti', { val: v => v ? Math.max(v, 3) : v });
rule('r_lungs', 'Polmoni +1 per tutti', { val: (v, c, k) => k === LUNGS ? up(v) : v });
rule('r_low4', 'Ogni 4 turni vince il valore più basso (uno 0 perde)', { beats: (v, w, d, k, g) => g.turn % 4 === 3 && v && w ? -d : d });
rule('r_typedef', 'In difesa le carte valgono +1 nella loro statistica chiave', { val: (v, c, k, g, s, att) => c.type[k] && !att ? up(v) : v });
// Effects of one side only that look at the card's key statistic, or at every card.
const NEW = [];
const one = (id, label, hooks) => { fx(id, label, hooks); NEW.push(id); };
K.forEach((id, i) => one('t_' + id, `Le carte ${id} hanno +1 a tutto`, { val: (v, c) => c.type[i] ? up(v) : v }));
one('t_notcan', 'Le carte non Cancro hanno +1 a tutto', { val: (v, c) => !c.type[CANCER] ? up(v) : v });
one('t_notcandef', 'Le carte non Cancro difendono con +1', { val: (v, c, k, g, s, att) => !att && !c.type[CANCER] ? up(v) : v });
one('t_lungsdef', 'Le carte Polmoni difendono con +1', { val: (v, c, k, g, s, att) => !att && c.type[LUNGS] ? up(v) : v });
one('t_candef', 'Le carte Cancro difendono con +1', { val: (v, c, k, g, s, att) => !att && c.type[CANCER] ? up(v) : v });
one('t_offkey', '+1 alle statistiche che non sono la chiave', { val: (v, c, k) => !c.type[k] ? up(v) : v });
one('t_offkeydef', 'In difesa, +1 alle statistiche che non sono la chiave', { val: (v, c, k, g, s, att) => !att && !c.type[k] ? up(v) : v });
one('t_keydef', 'In difesa, +1 alla statistica chiave', FX.x_top_def);
one('t_foekey', 'Se difendi, la statistica chiave di chi attacca vale 1 in meno', { foe: (v, c, k, g, s, att) => att && c.type[k] ? v - 1 : v });
one('t_foeoff', 'Le statistiche non chiave dell\'avversario valgono 1 in meno', { foe: (v, c, k) => !c.type[k] ? v - 1 : v });
one('t_loss1', 'Dopo un turno perso, la prossima carta ha +1', FX.x_afterloss);
one('t_loss2', 'Dopo 2 turni persi di fila, +2 finché non vinci', { val: (v, c, k, g, s) => g.sd[s].lost >= 2 ? up(v, 2) : v });
one('t_losslung', 'Persa una carta Polmoni, la prossima ha +2', next(2, (g, x, win, m) => win === 1 - x && m[x].type[LUNGS]));
one('t_tie2', 'Dopo un pareggio, la prossima carta ha +2', next(2, (g, x, win) => win === null));
// The effects of the set proposed in docs/catalizzatori.md, and those in reserve.
const SET = [], RESERVE = [];
const pick = (to, id, label, from) => { fx(id, label, FX[from]); Object.assign(FX[id], { id, label }); to.push(id); }; // its own id: effects() looks for 'soglia'
pick(SET, 'inalazione', 'In difesa, i Polmoni valgono +1', 'x_plus_lun_def');
pick(SET, 'filtro', 'In difesa, il Cancro di chi attacca vale 1 in meno', 'y_foecandef');
pick(SET, 'soglia', 'In attacco, Cancro e Polmoni a 1 o 2 valgono 3', 'v_min3clatt');
pick(SET, 'latenza', 'Con Cancro, un punto in meno è un pareggio', 'near_cancer');
pick(SET, 'combustione', '+1 a tutto nei primi 5 turni', 'x_early5');
pick(SET, 'bioaccumulo', '+1 a tutto negli ultimi 5 turni', 'v_last5');
pick(SET, 'reazione', 'Dopo 2 turni vinti di fila, +1 finché non perdi', 'v_chain2');
pick(SET, 'miscela', 'La prima volta che attacchi con una statistica, +1', 'v_versfirst');
pick(SET, 'residuo', 'Il primo piatto che perdi: riprendi la tua carta', 'y_once');
// The rules of the set, by the names they have in the document.
const SETRULES = { equilibrio: 'r_tiedef', respiro: 'r_alt', emivita: 'r_12t', saturazione: 'r_capcan4', assuefazione: 'r_max2', ormesi: 'r_1b5' };
for (const [id, from] of Object.entries(SETRULES)) fx(id, FX[from].label, FX[from]);
for (const id in SETRULES) FX[id].id = id;
pick(RESERVE, 'apnea', 'Con Polmoni, un punto in meno è un pareggio', 'near_lungs');
pick(RESERVE, 'inerzia', 'Dopo il primo pareggio attacchi tu', 'again');
pick(RESERVE, 'raddoppio', 'Il Cancro a 1 o 2 vale il doppio', 'low_cancer');

/* ---- the battles against the computer (R6) ---- */
// The catalysts chosen for each opponent: battles 1-4 none, 5-6 one, 7-8 two, 9 and the bosses three, each picked to
// help that bot's own way of playing and that enemy's deck (the table with the numbers is in docs/catalizzatori.md).
// The same as `cats` in js/enemies.js (a test compares them), where they are off until CATALYSTS_ON.
export const BATTLE_FX = {
  grill: [], tar: [], perfume: [], aldehydes: [],
  nitro: ['filtro'],                                   // the filter keeps a little of your tar: in defence your Cancro is worth 1 less
  group1: ['latenza'],                                 // the latency of cancer: with Cancro, one point less is a tie
  factory: ['soglia', 'inalazione'],                   // solvent vapours: you breathe them, and a little is enough
  metals: ['bioaccumulo', 'filtro'],                   // metals pile up in the plant: +1 in the last 3 turns, and they filter
  cloud: ['inalazione', 'soglia', 'latenza'],          // the smoke in the lungs, a little is enough, the harm comes later
  chimney: ['combustione', 'inalazione', 'filtro'],    // it burns from the first puff, breathes you in and has its own filter
  nicotine: ['assuefazione', 'latenza', 'inalazione'], // tolerance and latency, and you breathe her in: her deck has five statistics, yours one
  ashtray: ['filtro', 'bioaccumulo', 'combustione'],   // the filter of the stub, the ash that piles up, what burns
  count: ['bioaccumulo', 'latenza', 'reazione'],       // the slow poison: it piles up, the harm comes later, and one thing leads to another
};

/** The player's wins against enemy `e` (card ids) played by bot `ai` with effects `b`, the player having `a`: every
 *  deck of DECKS as many times, the player attacking first as in the app. */
function battleRun({ e, ai, a, b, n, slow = 0, pick = null, own = null, from = 0, step = 1 }) {
  const E = e.map(i => byId.get(i)), fa = effects(a), fb = effects(b);
  const L = own ? own.map(ids => ({ cards: ids.map(i => byId.get(i)) })) : pick ? pick.map(i => list[i]) : list;
  let w = 0, t = 0;
  for (let h = from; h < n; h += step) {
    w += 1 - game(L[h % L.length].cards, E, fa, fb, (h * 7919 + 11) >>> 0, slow, null, ai);
    t++;
  }
  return { w, t };
}

/* ---- the tests, on every core ---- */
const pct = x => (100 * x).toFixed(1).padStart(5);
const list = Object.entries(DECKS).map(([id, ids]) => ({ id, cards: ids.map(i => byId.get(i)) }));

// Dose soglia comes before the bonuses, whatever slot it is in.
const effects = ids => ids.map(x => FX[x]).sort((x, y) => (y.id === 'soglia') - (x.id === 'soglia'));

/** One job: { a, b (effects of the two sides), n, seed, slow, deck (only this one with a), one (the corrective: single) } -> wins of side a (a draw is half) by its
 *  deck. Every pair of decks as many times (n a multiple of 512, or several jobs with another shift); every deal is played twice, a different side attacking first. */
function run({ a, b = [], n, seed = 1, slow = 0, deck, one = false, shift = 0, from = 0, step = 1 }) {
  single = one;
  const fa = effects(a), fb = effects(b), D = list.length, win = Array(D).fill(0), tot = Array(D).fill(0);
  for (let h = from; h < n / 2; h += step) {
    const x = deck ?? h % D, y = (Math.floor(h / (deck === undefined ? D : 1)) + shift) % D, sd = (seed * 1000003 + h * 7919) >>> 0;
    win[x] += 1 - game(list[x].cards, list[y].cards, fa, fb, sd, slow) + game(list[y].cards, list[x].cards, fb, fa, sd, slow >> 1 | (slow & 1) << 1);
    tot[x] += 2;
  }
  return { win, tot };
}

const CORES = Math.max(1, Math.min(18, os.availableParallelism() - 2));
let pool = null;
/** Do fn's work ({ kind, ... }) on every core, each job in `parts` parts; the answers, part by part. */
async function spread(jobs, parts) {
  pool ??= Array.from({ length: CORES }, () => new Worker(fileURLToPath(import.meta.url)));
  const todo = jobs.flatMap((job, i) => Array.from({ length: parts }, (_, from) => ({ i, job: { ...job, from, step: parts } })));
  const out = jobs.map(() => []);
  let next = 0;
  await Promise.all(pool.map(w => new Promise((done, fail) => {
    const give = () => {
      if (next >= todo.length) { w.off('message', got); w.off('error', fail); return done(); }
      w.postMessage(todo[next++]);
    };
    const got = ({ i, res }) => { out[i].push(res); give(); };
    w.on('message', got);
    w.on('error', fail);
    give();
  })));
  return out;
}
/** Play the jobs: { p, n, err (95%), decks: [p of each deck] } each. */
async function all(jobs, parts = 8) {
  return (await spread(jobs.map(j => ({ kind: 'run', ...j })), parts)).map(res => {
    const win = list.map((_, d) => res.reduce((s, r) => s + r.win[d], 0)), tot = list.map((_, d) => res.reduce((s, r) => s + r.tot[d], 0));
    const n = tot.reduce((x, y) => x + y, 0), p = win.reduce((x, y) => x + y, 0) / n;
    return { p, n, err: 1.96 * Math.sqrt(p * (1 - p) / n), decks: win.map((w, d) => tot[d] ? w / tot[d] : null) };
  });
}

/* ---- the decks ---- */
/** What the rules do: how the game goes (turns, ties, defences won, attacks by statistic) and each deck's wins. */
function tallyRun({ a, n, slow = 0, from = 0, step = 1 }) {
  const t = { k: [0, 0, 0, 0, 0], tie: 0, def: 0, turns: 0, games: 0, ko: 0 }, f = a.map(x => FX[x]);
  for (let h = from; h < n; h += step) game(list[h % list.length].cards, list[Math.floor(h / list.length) % list.length].cards, f, [], (h * 7919 + 5) >>> 0, slow, t);
  return t;
}
/** Decks that insist on one thing, within the points: the 8 cards with the most of it (greedy, dropping what costs too much). */
function insist(score) {
  let best = null, bs = -1;
  const r = rng(5), l = cards.filter(c => score(c) > 0).sort((a, b) => score(b) - score(a)).slice(0, 40);
  let d = cards.filter(c => c.r === 0).sort((a, b) => score(b) - score(a)).slice(0, DECK_SIZE);
  const val = x => x.reduce((q, c) => q + score(c), 0);
  best = d; bs = val(d);
  for (let i = 0; i < 60000; i++) {
    const t = best.slice();
    for (let j = 1 + Math.floor(r() * 2); j; j--) t[Math.floor(r() * DECK_SIZE)] = (r() < .6 ? l : cards)[Math.floor(r() * (l.length && r() < 1 ? l.length : cards.length))] || t[0];
    if (fits(t) && val(t) > bs) { best = t; bs = val(t); }
  }
  return best;
}
const PROBLEMS = {
  dipendenza: c => c.s[ADDICT] ** 2, cancro: c => c.s[CANCER] ** 2, polmoni: c => c.s[LUNGS] ** 2, 'cuore+ripr.': c => c.s[HEART] ** 2 + c.s[REPRO] ** 2,
  'tanti 5': c => c.s.filter(v => v === 5).length + c.total / 100, 'tanti totali': c => c.total,
};
const fits = d => new Set(d).size === DECK_SIZE && d.reduce((n, c) => n + COST[c.r], 0) <= POINTS;
/** A deck put together by eye from the cards owned: random rarities within the points, good cards of each. */
function byEye(own, r) {
  for (;;) {
    const d = [];
    while (d.length < DECK_SIZE) {
      const of = own.filter(c => !d.includes(c)), rar = Math.floor(r() * 5), l = of.filter(c => c.r === rar).sort((a, b) => b.total - a.total);
      if (l.length) d.push(l[Math.floor(r() * Math.ceil(l.length / 2))]);
    }
    if (fits(d) && d.reduce((n, c) => n + COST[c.r], 0) >= POINTS - 1) return d;
  }
}
const vsAll = (d, rivals, n, seed, f = [], slow = 0) => {
  let w = 0;
  for (let i = 0; i < n; i++) { const e = rivals[i % rivals.length], sd = seed + i * 7919; w += 1 - game(d, e, f, [], sd, slow) + game(e, d, [], f, sd, slow); }
  return w / n / 2;
};
/** Climb from a deck: change one or two cards as long as it wins more against the rivals. */
function climb(own, rivals, seed, steps = 700, f = []) {
  const r = rng(seed);
  let d = byEye(own, r), p = vsAll(d, rivals, 240, 1, f);
  for (let i = 0; i < steps; i++) {
    const t = d.slice();
    for (let j = r() < 0.5 ? 1 : 2; j; j--) t[Math.floor(r() * DECK_SIZE)] = own[Math.floor(r() * own.length)];
    if (!fits(t)) continue;
    const q = vsAll(t, rivals, 64, 1, f) > p - 0.06 ? vsAll(t, rivals, 480, 1, f) : 0;
    if (q > p) { d = t; p = q; }
  }
  return d;
}
/** The cards of a player who has opened n boosters. */
function owned(n, seed) {
  const r = rng(seed), ids = new Set();
  for (let i = 0; i < n; i++) for (const c of rollPack(catalog, r)) ids.add((c.card || c).id % 1000);
  return cards.filter(c => ids.has(c.id));
}
async function makeDecks() {
  const r = rng(20), ids = d => d.map(c => c.id), some = Array.from({ length: 48 }, () => byEye(cards, r));
  // Of 48 decks by eye, the 12 best against the others: good, but nobody has improved them.
  const eye = some.map(d => ({ d, p: vsAll(d, some, 960, 3) })).sort((a, b) => b.p - a.p).slice(0, 12).map(x => x.d);
  const go = async (plan, rivals) => (await spread(plan.map(p => ({ kind: 'climb', ...p, rivals: rivals.map(ids) })), 1)).map(x => x[0]);
  const real = d => d.map(id => byId.get(id));
  const first = (await go(Array.from({ length: 12 }, (_, i) => ({ seed: 100 + i })), eye)).map(real);
  const have = [30, 30, 60, 60, 120, 120];
  const second = (await go([...Array.from({ length: 12 }, (_, i) => ({ seed: 200 + i })), ...have.map((n, i) => ({ seed: 300 + i, packs: n }))], [...first, ...eye.slice(0, 6)])).map(real);
  const out = [];
  second.slice(0, 12).map(d => ({ d, p: vsAll(d, [...second, ...first], 2400, 5) })).sort((a, b) => b.p - a.p).slice(0, 6).forEach(({ d }, i) => out.push(['best' + (i + 1), d]));
  have.forEach((n, i) => out.push([`have${n}${'ab'[i % 2]}`, second[12 + i]]));
  [0, 3, 6, 9].map(i => eye[i]).forEach((d, i) => out.push(['fair' + (i + 1), d]));
  for (const [id, d] of out) console.log(`  ${id}: [${ids(d).sort((a, b) => byId.get(b).r - byId.get(a).r || a - b).join(', ')}], // ${COST.map((_, q) => d.filter(c => c.r === q).length).join('-')}, ${cost(ids(d))} points, wins ${pct(vsAll(d, out.map(x => x[1]), 4000, 9))}%`);
}

/* ---- check ---- */
/** The same games as js/hand.js with the app's computer, turn by turn; also with an effect that does nothing (the slow way). */
function check(n) {
  const odds = winOdds(catalog), cat = new Map(catalog.map(c => [c.id, c])), get = id => cat.get(id), ids = l => l.map(c => c.id).join();
  const nothing = { val: v => v, foe: v => v, tie: () => false, near: () => false, back: () => [], after: () => {}, vs: true };
  let turns = 0;
  for (let i = 0; i < n; i++) {
    const a = list[i % list.length].cards, b = list[Math.floor(i / list.length) % list.length].cards, f = i % 3 === 0 ? [nothing] : [];
    const g = newGame(a, b, f, f, rng(i)), h = newHand(a.map(c => c.id), b.map(c => c.id), rng(i));
    while (!h.over) {
      const x = h.att === 'p' ? 0 : 1, m = cpuAttack(h.hand[h.att], 'smart', null, odds, get);
      const d = cpuDefend(h.hand[x ? 'p' : 'e'], m.stat, get(m.a).stats[m.stat] || 0, 'smart', null, get);
      const [c, k] = attack(g), e = defend(g, c, k);
      if (x !== g.att || c.id !== m.a || K[k] !== m.stat || e.id !== d) throw new Error(`Partita ${i}, turno ${h.turn}: mossa diversa`);
      play(g, c, k, e);
      playHand(h, { a: m.a, stat: m.stat, d }, get);
      turns++;
      const now = [ids(g.deck[0]), ids(g.deck[1]), ids(g.hand[0]), ids(g.hand[1]), g.pot.map(p => ids(p)).join('|'), { 0: 'p', 1: 'e', 0.5: 'draw' }[g.over] ?? null].join(';');
      const app = [h.p.join(), h.e.join(), h.hand.p.join(), h.hand.e.join(), h.pot.map(p => p.join()).join('|'), h.over].join(';');
      if (now !== app) throw new Error(`Partita ${i}, turno ${h.turn}: ${now} invece di ${app}`);
    }
    if (g.over === null) throw new Error(`Partita ${i}: non finita`);
  }
  console.log(`${n} partite, ${turns} turni: identici a js/hand.js`);
}

/** The same with random catalysts: decks and catalysts (0-3 a side) at random, half of the games with moves at random and
 *  half with the computer's three ways of playing; at every turn the statistics that can be played, every value, every
 *  comparison, the computer's choices, the cards and what the catalysts remember must be the same as in js/hand.js.
 *  Throws at the first difference; returns { games, turns }. */
export function checkFx(n, from = 0) {
  const odds = winOdds(catalog), cat = new Map(catalog.map(c => [c.id, c])), get = id => cat.get(id), ids = l => l.map(c => c.id).join();
  const ALL = [...SET, ...Object.keys(SETRULES)], SIDES = ['p', 'e'];
  let turns = 0;
  for (let i = from; i < from + n; i++) {
    const r = rng(i * 7919 + 3), [a, b] = [0, 1].map(() => shuffle(cards, r).slice(0, DECK_SIZE)), [fa, fb] = [0, 1].map(() => shuffle(ALL, r).slice(0, Math.floor(r() * 4)));
    const g = newGame(a, b, effects(fa), effects(fb), rng(i)), h = newHand(a.map(c => c.id), b.map(c => c.id), rng(i), { p: fa, e: fb });
    const ai = ['rand', 'high', 'smart'][i % 3], r1 = rng(i + 1), r2 = rng(i + 1);
    const same = (what, x, y) => { if (String(x) !== String(y)) throw new Error(`Partita ${i} (${fa.join('+')} contro ${fb.join('+')}), turno ${h.turn + 1}, ${what}: ${y} invece di ${x}`); };
    while (g.over === null) {
      const s = g.att, o = 1 - s;
      same('chi attacca', SIDES[s], h.att);
      for (const c of g.hand[s]) same('statistiche di ' + c.id, options(g, s, c).map(k => K[k]), playable(h, SIDES[s], get(c.id), get));
      for (let k = 0; k < 5; k++) {
        const [mine, his] = [0, 1].map(x => g.hand[x].map(c => { const v = value(g, x, c, k, null); same(`${K[k]} di ${c.id}`, v, valueOf(h, SIDES[x], get(c.id), K[k])); return v; }));
        for (const v of mine) for (const w of his) same(`${v} contro ${w} in ${K[k]}`, outcome(g, 0, k, v, w), compare(h, 'p', K[k], v, w).d);
      }
      let c, k, d;
      if (i % 2) {
        const can = g.hand[s].flatMap(x => options(g, s, x).map(y => [x, y]));
        [c, k] = can[Math.floor(r() * can.length)];
        d = g.hand[o][Math.floor(r() * g.hand[o].length)];
      } else {
        [c, k] = ai === 'smart' ? attack(g) : aiAttack(g, ai, r1);
        d = ai === 'smart' ? defend(g, c, k) : aiDefend(g, c, k, ai, r1);
        const m = cpuAttack(h.hand[h.att], ai, r2, odds, get, h);
        same('attacco', [c.id, K[k]], [m.a, m.stat]);
        same('difesa', d.id, cpuDefend(h.hand[SIDES[o]], m.stat, get(m.a).stats[m.stat] || 0, ai, r2, get, h));
      }
      const v = [value(g, 0, s ? d : c, k, null), value(g, 1, s ? c : d, k, null)], win = play(g, c, k, d);
      const res = playHand(h, { a: c.id, stat: K[k], d: d.id }, get);
      same('risultato', [win === null ? 'pari' : SIDES[win], ...v], [res.win || 'pari', res.pv, res.ev]);
      same('carte', [ids(g.deck[0]), ids(g.deck[1]), ids(g.hand[0]), ids(g.hand[1]), g.pot.map(ids).join('|')].join(';'), [h.p, h.e, h.hand.p, h.hand.e, h.pot.map(x => x.join()).join('|')].join(';'));
      same('fine', { 0: 'p', 1: 'e', 0.5: 'draw' }[g.over] ?? null, h.over);
      same('turni', g.limit, turnsOf(h));
      // The simulator remembers only what somebody's effects need.
      if (h.fx) for (const x of [0, 1]) {
        const m = h.mem[SIDES[x]], sd = g.sd[x], used = K.map(q => m.used[q]);
        if (sd.used) same('attacchi di fila', sd.used, K.map(q => m.row.stat === q ? m.row.n : 0));
        if (sd.fx.some(f => f.id === 'miscela')) same('statistiche usate', sd.seen || 0, used.reduce((t, u, q) => t | (u ? 1 << q : 0), 0));
        if (sd.fx.some(f => f.id === 'reazione')) same('vinti di fila', sd.run, m.run);
        same('Residuo', !!sd.took, m.back);
      }
      turns++;
    }
  }
  return { games: n, turns };
}

/* ---- made to measure ---- */
/** The strongest deck found for these effects (the best of 6 climbs against DECKS) and its wins against DECKS without effects. */
async function fitted(sets, n, slow = 0) {
  const rivals = list.map(d => d.cards.map(c => c.id)), SEEDS = [1, 2, 3, 4, 5, 6];
  const found = await spread(sets.flatMap(a => SEEDS.map(i => ({ kind: 'climb', a, seed: 900 + i, rivals }))), 1);
  const tries = found.map(([d], i) => ({ kind: 'versus', a: sets[Math.floor(i / SEEDS.length)], d, n }));
  const res = (await spread(tries, 1)).map(x => x[0]);
  const best = sets.map((_, i) => SEEDS.map((_, j) => ({ d: found[i * SEEDS.length + j][0], p: res[i * SEEDS.length + j] })).reduce((x, y) => y.p > x.p ? y : x));
  if (slow) {
    // The same decks with players who think: 16 parts of n/16 games.
    const parts = await spread(best.flatMap(({ d }, i) => Array.from({ length: 16 }, (_, j) => ({ kind: 'versus', a: sets[i], d, n: slow / 32, slow: 3, seed: 5000 + j * 104729 }))), 1);
    best.forEach((x, i) => { x.slow = parts.slice(i * 16, i * 16 + 16).reduce((s, [p]) => s + p / 16, 0); });
  }
  return best;
}

const show = (id, r) => console.log(`${id.padEnd(16)} ${pct(r.p)} ±${pct(r.err).trim()}  by deck ${pct(Math.min(...r.decks))}-${pct(Math.max(...r.decks))}  ${FX[id]?.label || ''}`);
if (!isMainThread) {
  parentPort.on('message', ({ i, job }) => {
    const res = job.kind === 'battle' ? battleRun(job) : job.kind === 'tally' ? tallyRun(job) : job.kind === 'versus' ? vsAll(job.d.map(id => byId.get(id)), list.map(d => d.cards), job.n, job.seed || 77, job.a.map(x => FX[x]), job.slow) : job.kind === 'climb'
      ? climb(job.packs ? owned(job.packs, job.seed) : cards, job.rivals.map(d => d.map(id => byId.get(id))), job.seed, 700, (job.a || []).map(x => FX[x])).map(c => c.id)
      : run(job);
    parentPort.postMessage({ i, res });
  });
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { // not when a test imports it
  const mode = process.argv[2], opt = Object.fromEntries(process.argv.slice(3).map(x => x.replace(/^--/, '').split('=')));
  const n = +opt.n || 51200, t0 = Date.now();
  if (mode === 'foes') {
    // Looks for each enemy's deck inside its family (tools/sim-hand.mjs FAMILIES), within the points, against the 16
    // decks of DECKS: --target=72 the wins to aim at, --points=18 for the bosses, --fx=a+b+c the player's catalysts,
    // --cat=1 the enemy's own ones (BATTLE_FX). Prints the ten decks closest to the target.
    const { FAMILIES, CORE, decksOf } = await import('./sim-hand.mjs');
    const { ENEMIES, BOSSES } = await import('../js/enemies.js');
    const only = opt.only ? opt.only.split(',') : null, mine = (opt.fx || '').split('+').filter(Boolean);
    const target = (+opt.target || 50) / 100, slow = +opt.think || 0;
    for (const en of [...ENEMIES, ...BOSSES]) {
      if (only && !only.includes(en.id)) continue;
      const all = decksOf(FAMILIES[en.id], CORE[en.id] || [], +opt.points || POINTS);
      const b = opt.cat ? BATTLE_FX[en.id] : [];
      const ask = (decks, games) => spread(decks.map(e => ({ kind: 'battle', e, ai: en.ai, a: mine, b, n: games, slow })), 1)
        .then(out => out.map((res, i) => ({ cards: decks[i], p: res.reduce((x, r) => x + r.w, 0) / res.reduce((x, r) => x + r.t, 0) })));
      const first = await ask(all, +opt.n1 || 512);
      const near = first.sort((x, y) => Math.abs(x.p - target) - Math.abs(y.p - target)).slice(0, 24);
      const fine = (await ask(near.map(x => x.cards), n)).sort((x, y) => Math.abs(x.p - target) - Math.abs(y.p - target));
      console.log(`${en.id}: ${all.length} mazzi nella famiglia, ${n} partite per i 24 tenuti, obiettivo ${pct(target)}`);
      for (const { cards, p } of fine.slice(0, 10))
        console.log(`   ${pct(p)}  ${cost(cards).toString().padStart(2)}p  ${COST.map((_, q) => cards.filter(i => byId.get(i).r === q).length).join('-')}  [${cards.join(', ')}]  ${cards.map(i => catalog.find(c => c.id === i).name).join(', ')}`);
    }
  }
  else if (mode === 'battles') {
    // The 10 battles against the computer, with and without the catalysts of the enemies (BATTLE_FX) and of the player
    // (--fx=a+b+c). --think=3: both players think, the long run for the bosses.
    const { ENEMIES, BOSSES } = await import('../js/enemies.js');
    const mine = (opt.fx || '').split('+').filter(Boolean), slow = +opt.think || 0;
    // --set=metals:filtro+reazione,cloud:apnea tries other catalysts for those enemies, in place of BATTLE_FX.
    for (const x of (opt.set || '').split(',').filter(Boolean)) { const [id, fx] = x.split(':'); BATTLE_FX[id] = fx.split('+').filter(Boolean); }
    const foes = [...ENEMIES, ...BOSSES].filter(en => !opt.only || opt.only.split(',').includes(en.id));
    const cols = [['nessuno', [], false], ['nessuno', [], true], ['tre', mine, false], ['tre', mine, true]].filter(c => c[1].length || c[0] === 'nessuno');
    // --decks=have30a,have30b: only these decks of DECKS (a player at that point of the game), else all 16.
    const pick = opt.decks ? opt.decks.split(',').map(x => list.findIndex(d => d.id === x)) : null;
    if (pick?.includes(-1)) throw new Error('mazzo sconosciuto: ' + opt.decks);
    // --panel=naive: the three decks of tools/sim-hand.mjs (a beginner, up to the Rares, the whole game) instead of DECKS.
    const own = opt.panel === 'naive' ? Object.values((await import('./sim-hand.mjs')).PLAYERS) : null;
    const jobs = foes.flatMap(en => cols.map(([, a, on]) => ({ kind: 'battle', e: en.cards, ai: en.ai, a, b: on ? BATTLE_FX[en.id] : [], n, slow, pick, own })));
    const out = (await spread(jobs, 8)).map(res => {
      const w = res.reduce((x, r) => x + r.w, 0), t = res.reduce((x, r) => x + r.t, 0), p = w / t;
      return { p, err: 1.96 * Math.sqrt(p * (1 - p) / t), t };
    });
    console.log(`${n} partite per casella, giocatore ${slow ? 'che ragiona' : 'veloce'}; colonne: ${cols.map(([k, , on]) => `${k}/${on ? 'cat' : 'niente'}`).join('  ')}`);
    foes.forEach((en, i) => console.log(`${String(i + 1).padStart(2)} ${en.id.padEnd(10)} ${en.ai.padEnd(5)} ${cols.map((_, j) => `${pct(out[i * cols.length + j].p)} ±${pct(out[i * cols.length + j].err).trim()}`).join('  ')}  ${(BATTLE_FX[en.id] || []).join('+')}`));
  }
  else if (mode === 'decks') await makeDecks();
  else if (mode === 'check') {
    check(+opt.n || 20000);
    const { games, turns } = checkFx(+opt.n || 20000);
    console.log(`${games} partite con catalizzatori a caso, ${turns} turni: identici a js/hand.js`);
  }
  else if (mode === 'table' || mode === 'extra' || mode === 'new') {
    const ids = opt.only ? opt.only.split(',') : mode === 'extra' ? EXTRA : mode === 'new' ? NEW : TABLE;
    const res = await all([{ a: [], n, slow: +opt.think || 0 }, ...ids.map(id => ({ a: [id], n, slow: +opt.think || 0 }))]);
    show('(nothing)', res[0]);
    ids.forEach((id, i) => show(id, res[i + 1]));
  }
  else if (mode === 'problems') {
    const ids = opt.only ? opt.only.split(',') : RULES, bad = Object.entries(PROBLEMS).map(([id, f]) => [id, insist(f)]), slow = opt.think ? 3 : 0;
    for (const [id, d] of bad) console.log(`${id.padEnd(13)} ${d.map(c => c.id).join(',')}  ${cost(d.map(c => c.id))} punti`);
    const sets = [[], ...ids.map(id => [id])], jobs = sets.flatMap(a => bad.flatMap(([, d]) => Array.from({ length: slow ? 8 : 1 }, (_, j) => ({ kind: 'versus', a, d: d.map(c => c.id), n: slow ? +opt.think / 16 : 4096, slow, seed: 77 + j * 104729 }))));
    const out = (await spread(jobs, 1)).map(x => x[0]), k = slow ? 8 : 1;
    console.log(`quanto vincono i 16 mazzi contro ognuno: ${bad.map(x => x[0]).join(' / ')}`);
    sets.forEach((a, i) => console.log(`${(a[0] || '(nothing)').padEnd(11)} ${bad.map((_, j) => pct(1 - out.slice((i * bad.length + j) * k, (i * bad.length + j + 1) * k).reduce((x, y) => x + y, 0) / k)).join(' ')}  ${FX[a[0]]?.label || ''}`));
  }
  else if (mode === 'rules') {
    const ids = opt.only ? opt.only.split(',') : RULES, sets = [[], ...ids.map(id => id.split('+'))], slow = opt.think ? 3 : 0;
    const res = await all(sets.map(a => ({ a, n: slow ? +opt.think : n, slow }))), T = await spread(sets.map(a => ({ kind: 'tally', a, n: slow ? 1024 : 8192, slow })), 8);
    // A deck made for the rule, and the best deck of the game without it, both under the rule against DECKS.
    const fit = 'fit' in opt ? await fitted(sets, 8000) : null;
    const base = fit && (await spread(sets.map(a => ({ kind: 'versus', a, d: fit[0].d, n: 8000 })), 1)).map(x => x[0]);
    sets.forEach((a, i) => {
      const t = T[i].reduce((x, y) => ({ k: x.k.map((v, j) => v + y.k[j]), tie: x.tie + y.tie, def: x.def + y.def, turns: x.turns + y.turns, games: x.games + y.games, ko: x.ko + y.ko }));
      const d = res[i].decks.map((p, j) => 100 * (p - res[0].decks[j])), move = Math.sqrt(d.reduce((q, x) => q + x * x, 0) / d.length);
      console.log(`${(a.join('+') || '(nothing)').padEnd(11)} turni ${(t.turns / t.games).toFixed(1)} ko ${pct(t.ko / t.games)} pari ${pct(t.tie / t.turns)} difesa ${pct(t.def / t.turns)} | attacchi ${t.k.map(x => (100 * x / t.turns).toFixed(0).padStart(2)).join('/')} | mazzi ${move.toFixed(1)} (${Math.min(...d).toFixed(0)}..+${Math.max(...d).toFixed(0)})${fit ? ` | su misura ${pct(fit[i].p)}, il migliore di sempre ${pct(base[i])}, ${fit[i].d.map(id => byId.get(id)).reduce((m, c) => (c.type.forEach((x, k) => { if (x) m[k]++; }), m), [0, 0, 0, 0, 0]).join('-')}` : ''} ${FX[a[0]]?.label || ''}`);
    });
  }
  else if (mode === 'set') {
    const ids = opt.only ? opt.only.split(',') : [...SET, ...RESERVE], sets = [[], ...ids.map(id => [id])];
    const quick = await all(sets.map(a => ({ a, n }))), fit = await fitted(sets, 20000, +opt.fit || 0);
    const slow = opt.think ? await all(sets.map(a => ({ a, n: +opt.think, slow: 3 }))) : null;
    sets.forEach((a, i) => {
      const fits = fit[i].d.map(id => byId.get(id)), mix = COST.map((_, q) => fits.filter(c => c.r === q).length).join('-');
      console.log(`${(a[0] || '(nothing)').padEnd(16)} quick ${pct(quick[i].p)} ±${pct(quick[i].err).trim()}  ${slow ? `thinking ${pct(slow[i].p)} ±${pct(slow[i].err).trim()}  ` : ''}made-to-measure deck ${pct(fit[i].p)}${fit[i].slow ? `, thinking ${pct(fit[i].slow)}` : ''} (${mix})  ${FX[a[0]]?.label || ''}`);
    });
  } else if (mode === 'triples' && opt.think) {
    // Slow: --part=1/4 plays only a quarter of the threes, --with=<id> only those with that effect.
    const [part, parts] = (opt.part || '1/1').split('/').map(Number), three = [];
    SET.forEach((x, i) => SET.slice(i + 1).forEach((y, j) => SET.slice(i + j + 2).forEach(z => three.push([x, y, z]))));
    const some = three.filter(a => !opt.with || a.includes(opt.with)).filter((_, i) => i % parts === part - 1), res = await all(some.map(a => ({ a, n: +opt.n || 512, slow: 3 })), 4);
    some.forEach((a, i) => console.log(`${pct(res[i].p)} ±${pct(res[i].err).trim()} ${a.join(' + ')}`));
  } else if (mode === 'triples') {
    const ids = opt.only ? opt.only.split(',') : opt.rules ? [...SET, ...Object.keys(SETRULES)] : SET, three = [];
    ids.forEach((x, i) => ids.slice(i + 1).forEach((y, j) => ids.slice(i + j + 2).forEach(z => three.push([x, y, z]))));
    const N = +opt.n || 12800, logit = p => Math.log(p / (1 - p));
    const alone = await all(ids.map(id => ({ a: [id], n: 51200 }))), res = await all(three.map(a => ({ a, n: N }))), one = await all(three.map(a => ({ a, n: N, one: true })));
    const zero = logit((await all([{ a: [], n: 102400 }]))[0].p);
    // What the three would win if their strengths simply added up (in logits), to see what a combination adds.
    const rows = three.map((a, i) => ({ a, p: res[i].p, one: one[i].p, sum: 1 / (1 + Math.exp(-(zero + a.reduce((s, id) => s + logit(alone[ids.indexOf(id)].p) - zero, 0)))) })).sort((x, y) => y.p - x.p);
    const mean = f => rows.reduce((s, r) => s + f(r), 0) / rows.length;
    console.log(`${rows.length} terne contro nessun effetto (±${pct(1.96 * Math.sqrt(0.21 / N)).trim()}): media ${pct(mean(r => r.p))}, senza sommare i bonus ${pct(mean(r => r.one))}`);
    for (const lim of [0.7, 0.75, 0.8]) console.log(`oltre ${100 * lim}%: ${rows.filter(r => r.p > lim).length}, senza sommare ${rows.filter(r => r.one > lim).length}`);
    const line = r => console.log(`${r.a.join(' + ').padEnd(52)} ${pct(r.p)}  atteso ${pct(r.sum)}  senza sommare ${pct(r.one)}`);
    rows.slice(0, 25).forEach(line);
    console.log('... le più deboli');
    rows.slice(-6).forEach(line);
    console.log('... quelle che valgono più della loro somma');
    rows.slice().sort((x, y) => (y.p - y.sum) - (x.p - x.sum)).slice(0, 12).forEach(line);
    for (const id of ids) { const l = rows.filter(r => r.a.includes(id)); console.log(`con ${id.padEnd(14)} in media ${pct(l.reduce((s, r) => s + r.p, 0) / l.length)}`); }
  }
  else if (mode === 'versus') {
    // --sets=a+b+c,d+e: each against nothing, and against 20 threes of the set drawn at random (what one meets between two players).
    const r = rng(7), field = Array.from({ length: 20 }, () => shuffle(SET, r).slice(0, 3)), slow = +opt.think || 0, N = +opt.n || 10240;
    for (const a of opt.sets.split(',').map(x => x.split('+').filter(Boolean))) {
      const [zero, ...rest] = await all([{ a, n: N, slow }, ...field.map((b, i) => ({ a, b, n: Math.round(N / 20 / 128) * 128, slow, seed: 2 + i, shift: i * 4 }))]);
      const p = rest.reduce((x, y) => x + y.p, 0) / rest.length, n = rest.reduce((x, y) => x + y.n, 0);
      console.log(`${a.join(' + ').padEnd(44)} contro niente ${pct(zero.p)} ±${pct(zero.err).trim()}   contro altre terne ${pct(p)} ±${pct(1.96 * Math.sqrt(p * (1 - p) / n)).trim()}`);
    }
  }
  console.error(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(); // with the workers still waiting for jobs
}
