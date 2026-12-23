// The "Mano di 3" simulator (docs/variante-mano.md): how often the player wins each battle, with the real rules
// (js/hand.js) and the computer on both sides. Used to pick the enemies' 8-card decks and their order.
//   node tools/sim-hand.mjs            the battles as they are in js/enemies.js
// (Its "cuts" mode, which tried every way to drop 2 cards from the decks of 10, went with them: see git history.)
// The player's decks: the 8 best cards (by score) of the Commons and Uncommons, up to the Rares, of the whole game.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rng, winOdds } from '../js/battle.js';
import { newHand, playHand, cpuAttack, cpuDefend } from '../js/hand.js';
import { ENEMIES, BOSSES } from '../js/enemies.js';
import { DECK_SIZE } from '../js/appsettings.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const m = new Map(catalog.map(c => [c.id, c])), byId = id => m.get(id);
const odds = winOdds(catalog);
const best = f => catalog.filter(f).sort((a, b) => b.score - a.score).slice(0, DECK_SIZE).map(c => c.id);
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
const pc = x => (100 * x).toFixed(0).padStart(3) + '%';

// Run from the command line (tests/hand.test.js imports rate and PLAYERS only).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [i, en] of [...ENEMIES, ...BOSSES].entries()) {
    const r = Object.fromEntries(Object.entries(PLAYERS).map(([k, p]) => [k, rate(p, en.cards, en.ai)]));
    console.log(`${String(i + 1).padStart(2)} ${en.id.padEnd(10)} ${en.ai.padEnd(5)} ${Object.entries(r).map(([k, v]) => `${k} ${pc(v)}`).join('  ')}  avg ${pc((r.uncommon + r.rare + r.all) / 3)}`);
  }
}
