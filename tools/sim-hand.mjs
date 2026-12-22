// The "Mano di 3" simulator (docs/variante-mano.md): how often the player wins each battle, with the real rules
// (js/hand.js) and the computer on both sides. Used to pick the enemies' 8-card decks and their order.
//   node tools/sim-hand.mjs            the battles as they are in js/enemies.js (HAND_ENEMIES, HAND_BOSSES)
//   node tools/sim-hand.mjs cuts       for every enemy, the win rate with each strategy of every way to drop 2 cards
// The player's decks: the 8 best cards (by score) of the Commons and Uncommons, up to the Rares, of the whole game.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rng, winOdds } from '../js/battle.js';
import { newHand, playHand, cpuAttack, cpuDefend, total } from '../js/hand.js';
import { ENEMIES, BOSSES, HAND_ENEMIES, HAND_BOSSES } from '../js/enemies.js';
import { HAND_DECK } from '../js/appsettings.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const m = new Map(catalog.map(c => [c.id, c])), byId = id => m.get(id);
const odds = winOdds(catalog);
const best = f => catalog.filter(f).sort((a, b) => b.score - a.score).slice(0, HAND_DECK).map(c => c.id);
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
const avg = (e, ai, n) => Object.values(PLAYERS).reduce((s, p) => s + rate(p, e, ai, n), 0) / Object.keys(PLAYERS).length;
const pc = x => (100 * x).toFixed(0).padStart(3) + '%';

// Run from the command line (tests/hand.test.js imports rate and PLAYERS only).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'cuts') {
    for (const en of [...ENEMIES, ...BOSSES]) {
      const rows = [];
      for (let i = 0; i < en.cards.length; i++) for (let j = i + 1; j < en.cards.length; j++) {
        const drop = [en.cards[i], en.cards[j]], deck = en.cards.filter(id => !drop.includes(id));
        if (BOSSES.includes(en) && drop.some(id => byId(id).rarity === 4)) continue;
        rows.push({ drop, deck, rand: avg(deck, 'rand', 120), high: avg(deck, 'high', 120), smart: avg(deck, 'smart', 120) });
      }
      rows.sort((a, b) => a.smart - b.smart);
      console.log(`\n${en.id}`);
      for (const r of rows) console.log(`  drop ${r.drop.join(',').padEnd(7)} rand ${pc(r.rand)} high ${pc(r.high)} smart ${pc(r.smart)}  total ${r.deck.reduce((s, id) => s + total(byId(id)), 0)}`);
    }
  } else {
    for (const [i, en] of [...HAND_ENEMIES, ...HAND_BOSSES].entries()) {
      const r = Object.fromEntries(Object.entries(PLAYERS).map(([k, p]) => [k, rate(p, en.cards, en.ai)]));
      console.log(`${String(i + 1).padStart(2)} ${en.id.padEnd(10)} ${en.ai.padEnd(5)} ${Object.entries(r).map(([k, v]) => `${k} ${pc(v)}`).join('  ')}  avg ${pc((r.uncommon + r.rare + r.all) / 3)}`);
    }
  }
}
