// The "Mano di 3" simulator (docs/variante-mano.md): how often the player wins each battle, with the real rules
// (js/hand.js) and the computer on both sides. Used to pick the enemies' 8-card decks and their order.
//   node tools/sim-hand.mjs                 the battles as they are in js/enemies.js (--n=<games a deck>)
//   node tools/sim-hand.mjs pick            looks for each enemy's deck in its family, within the points
//     --only=grill,tar  only these enemies   --points=22 (the bosses)   --n=<games of the first pass>  --top=<decks shown>
// (Its "cuts" mode, which tried every way to drop 2 cards from the decks of 10, went with them: see git history.)
// The player's decks: the best 8 cards within DECK_POINTS (R6) of the Commons and Uncommons, up to the Rares, and of
// the whole game; "best" = the most score in all (the catalogue's own score), picked exactly, not by eye.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rng, winOdds } from '../js/battle.js';
import { newHand, playHand, cpuAttack, cpuDefend } from '../js/hand.js';
import { ENEMIES, BOSSES } from '../js/enemies.js';
import { DECK_SIZE, RARITY_COST, DECK_POINTS } from '../js/appsettings.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const m = new Map(catalog.map(c => [c.id, c])), byId = id => m.get(id);
const odds = winOdds(catalog);
export const cost = ids => ids.reduce((s, id) => s + RARITY_COST[byId(id).rarity], 0);
export const power = ids => ids.reduce((s, id) => s + Object.values(byId(id).stats).reduce((a, v) => a + v, 0), 0);
export const mix = ids => RARITY_COST.map((_, r) => ids.filter(id => byId(id).rarity === r).length).join('-');

/** The best DECK_SIZE cards within DECK_POINTS among those f lets through: the most score in all (exact, by dynamic
 *  programming over how many cards and how many points; on equal score the lower ids, so it never changes). */
function best(f) {
  const pool = catalog.filter(f).sort((a, b) => b.score - a.score || a.id - b.id);
  // dp[k][c] = the best score with k cards costing c in all, and the cards that give it
  let dp = [[{ s: 0, ids: [] }]];
  for (const card of pool) {
    const next = dp.map(row => row.slice());
    for (let k = 0; k < dp.length && k < DECK_SIZE; k++) for (const [c, v] of dp[k].entries()) {
      if (!v) continue;
      const nc = c + RARITY_COST[card.rarity];
      if (nc > DECK_POINTS) continue;
      next[k + 1] ??= [];
      if (!next[k + 1][nc] || next[k + 1][nc].s < v.s + card.score) next[k + 1][nc] = { s: v.s + card.score, ids: [...v.ids, card.id] };
    }
    dp = next;
  }
  return (dp[DECK_SIZE] || []).filter(Boolean).reduce((x, y) => y.s > x.s ? y : x).ids;
}
export const PLAYERS = { uncommon: best(c => c.rarity <= 1), rare: best(c => c.rarity <= 2), all: best(() => true) };

/** The player's win rate (0..1) with deck p against e played with strategy ai, over n games. */
export function rate(p, e, ai, n = 400) {
  let w = 0;
  for (let s = 0; s < n; s++) {
    const r = rng(s * 7919 + 1), h = newHand(p, e, r);
    while (!h.over) {
      const me = h.att === 'p';
      const { a, stat } = cpuAttack(h.hand[h.att], me ? 'smart' : ai, r, odds, byId);
      const d = cpuDefend(h.hand[me ? 'e' : 'p'], stat, byId(a).stats[stat] || 0, me ? ai : 'smart', r, byId);
      playHand(h, { a, stat, d }, byId);
    }
    w += h.over === 'p';
  }
  return w / n;
}

/** The player's win rate against this deck, on average over the three decks of PLAYERS. */
export const avgRate = (cards, ai, n = 400) =>
  Object.values(PLAYERS).reduce((s, p) => s + rate(p, cards, ai, n), 0) / 3;

// ---- the families (pick) ----
// The cards each enemy may hold: its family of substances (docs/modalita-sfida.md), wider than the 8 it plays, so that
// the deck can be made again within the points. `core`: the cards a boss cannot lose, or its story would go.
export const FAMILIES = {
  grill: [66, 95, 59, 60, 106, 107, 18, 71, 2, 32, 101, 12, 50, 16],
  tar: [19, 22, 23, 37, 44, 48, 47, 77, 46, 42, 65, 75, 20, 26, 45],
  perfume: [68, 73, 27, 3, 4, 5, 61, 99, 51, 67, 74, 78, 97, 6],
  aldehydes: [56, 1, 98, 30, 41, 58, 43, 6, 57, 14, 4, 74],
  nitro: [86, 85, 84, 88, 91, 92, 76, 89, 87, 90],
  group1: [9, 21, 25, 11, 13, 35, 52, 62, 104, 10, 103, 96, 34, 101],
  factory: [105, 103, 94, 54, 100, 110, 111, 8, 81, 40, 55, 53, 49, 99],
  metals: [36, 70, 79, 38, 72, 102, 17, 28, 96, 109, 108, 31, 92, 91, 87, 90],
  cloud: [33, 64, 55, 29, 7, 69, 63, 83, 14, 56, 9, 111, 82, 57],
  chimney: [33, 7, 21, 63, 64, 14, 83, 69, 57, 34, 82, 9, 56, 29, 55, 1],
  nicotine: [80, 1, 29, 7, 9, 79, 64, 13, 14, 15, 93, 10, 104, 31, 33, 34, 101],
  ashtray: [31, 70, 21, 29, 56, 81, 104, 36, 38, 96, 102, 72, 110, 34, 82, 101, 12],
  count: [17, 70, 72, 79, 10, 96, 102, 39, 49, 109, 38, 36, 16, 101, 12, 34, 64, 31, 7],
};
// What a boss cannot lose, or its story would go (docs/modalita-sfida.md).
export const CORE = { chimney: [33, 7], nicotine: [80, 15, 93], ashtray: [31, 70, 21], count: [17, 70, 72, 79, 10] };

/** Every deck of DECK_SIZE cards from `pool` that keeps `core` and stays within `points`. */
export function decksOf(pool, core = [], points = DECK_POINTS) {
  const rest = pool.filter(id => !core.includes(id)), out = [], take = [...core];
  const walk = (i, c) => {
    if (take.length === DECK_SIZE) return out.push([...take]);
    if (i >= rest.length || take.length + rest.length - i < DECK_SIZE) return;
    const q = RARITY_COST[byId(rest[i]).rarity];
    if (c + q <= points) { take.push(rest[i]); walk(i + 1, c + q); take.pop(); }
    walk(i + 1, c);
  };
  walk(0, cost(core));
  return out;
}

const pc = x => (100 * x).toFixed(0).padStart(3) + '%';
const pc1 = x => (100 * x).toFixed(1).padStart(5) + '%';
const line = (i, en, r) => console.log(`${String(i).padStart(2)} ${en.id.padEnd(10)} ${en.ai.padEnd(5)} ${cost(en.cards).toString().padStart(2)}p pw ${power(en.cards).toString().padStart(2)} ${mix(en.cards)}  ${Object.entries(r).map(([k, v]) => `${k} ${pc(v)}`).join('  ')}  avg ${pc1((r.uncommon + r.rare + r.all) / 3)}`);

// Run from the command line (tests/hand.test.js imports rate, avgRate and PLAYERS only).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || '', opt = Object.fromEntries(process.argv.slice(mode.startsWith('--') ? 2 : 3).map(x => x.replace(/^--/, '').split('=')));
  const n = +opt.n || 400;
  for (const [k, p] of Object.entries(PLAYERS)) console.log(`player ${k.padEnd(9)} ${cost(p).toString().padStart(2)}p pw ${power(p).toString().padStart(2)} ${mix(p)} [${p.join(', ')}]`);
  if (mode === 'pick') {
    const only = opt.only ? opt.only.split(',') : null, top = +opt.top || 8;
    for (const en of [...ENEMIES, ...BOSSES]) {
      if (only && !only.includes(en.id)) continue;
      const all = decksOf(FAMILIES[en.id], CORE[en.id] || [], +opt.points || DECK_POINTS);
      // First pass over every deck of the family with few games; then the 40 closest to the target (--target=45, else
      // spread over the whole range) again with many games.
      const first = all.map(cards => ({ cards, r: avgRate(cards, en.ai, n) })).sort((a, b) => b.r - a.r);
      const near = opt.target
        ? first.slice().sort((a, b) => Math.abs(a.r - opt.target / 100) - Math.abs(b.r - opt.target / 100)).slice(0, 40)
        : first.filter((_, i) => i % Math.max(1, Math.floor(first.length / 40)) === 0);
      const some = near.map(({ cards }) => ({ cards, r: avgRate(cards, en.ai, 8 * n) }));
      console.log(`${en.id}: ${all.length} mazzi nella famiglia, ${8 * n} partite per i ${some.length} tenuti`);
      const show = opt.target ? some.sort((a, b) => Math.abs(a.r - opt.target / 100) - Math.abs(b.r - opt.target / 100)).slice(0, top)
        : some.sort((a, b) => b.r - a.r).filter((_, i, l) => i % Math.max(1, Math.floor(l.length / top)) === 0);
      for (const { cards, r } of show)
        console.log(`   ${pc1(r)}  ${cost(cards).toString().padStart(2)}p pw ${power(cards).toString().padStart(2)} ${mix(cards)}  [${cards.join(', ')}]  ${cards.map(id => byId(id).name).join(', ')}`);
    }
  } else {
    for (const [i, en] of [...ENEMIES, ...BOSSES].entries()) {
      const r = Object.fromEntries(Object.entries(PLAYERS).map(([k, p]) => [k, rate(p, en.cards, en.ai, n)]));
      line(i + 1, en, r);
    }
  }
}
