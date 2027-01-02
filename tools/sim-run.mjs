// The simulator of the run ("Spedizione", docs/idea-roguelike.md): whole runs played by programs, with the app's own rules (js/run.js,
// js/relics.js, js/hand.js; the numbers in RUN, js/appsettings.js).
//   node tools/sim-run.mjs runs    how far each kind of player gets, and against whom it loses
//   node tools/sim-run.mjs cats    each catalyst and each power alone, two random decks: how often who has it wins (who attacks first wins ~47%)
//   node tools/sim-run.mjs worth   the player who chooses well, with each catalyst given at the start: how much oftener it finishes
// Options: --n=<runs, or battles>, --asc=0..4 (the ascension; all: each one), --only=<part of a player's name>, --jobs=<threads>.
// The same options give the same numbers, whatever the threads.
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { RUN } from '../js/appsettings.js';
import { rng, options, winOdds } from '../js/battle.js';
import { newHand, playHand, cpuAttack, cpuDefend } from '../js/hand.js';
import { STATS, VERSION } from '../js/cards.js';
import { ALL, POWERS, rarityOf } from '../js/relics.js';
import * as R from '../js/run.js';

const opt = { n: 0, asc: 0, only: '', jobs: Math.max(1, Math.floor(os.cpus().length / 2)) };
for (const a of process.argv.slice(3)) { const m = a.match(/^--(\w+)=(.+)$/); if (m) opt[m[1]] = isNaN(m[2]) ? m[2] : +m[2]; }

const catalog = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url), 'utf8'));
const map = new Map(catalog.map(c => [c.id, c])), byId = id => map.get(id), odds = winOdds(catalog);
const real = catalog.filter(c => options(c).some(k => c.stats[k] > 0));
const pick = (a, r) => a[Math.floor(r() * a.length)];

/** A battle to its end; b as from run.js battleOf. */
function battle(b, ai, r) {
  const look = id => b.cards.get(id), h = newHand(b.deck, b.enemy.cards, r, { p: b.cats, e: b.enemy.cats, own: b.own });
  while (!h.over) {
    const A = h.att, D = A === 'p' ? 'e' : 'p', who = { p: ai, e: 'smart' };
    const x = cpuAttack(h.hand[A], who[A], r, odds, look, h), c = look(x.a);
    playHand(h, { ...x, d: cpuDefend(h.hand[D], x.stat, c.stats[x.stat] || 0, who[D], r, look, h, c) }, look);
  }
  return h;
}
/** Two decks of cards, one against the other, outside a run. */
function meet(mine, theirs, cats, foeCats, r, own = { p: { cats: 7, age: Object.fromEntries(ALL.map(id => [id, 9])) } }) {
  const cards = new Map(), add = (c, n) => { const id = c.id + n * VERSION; cards.set(id, { ...c, id }); return id; };
  return battle({ deck: mine.map((c, i) => add(c, 10 + i)), cards, cats, own, enemy: { cards: theirs.map((c, i) => add(c, 30 + i)), cats: foeCats } }, 'smart', r).over === 'p';
}
const five = (r, n = RUN.deck) => Array.from({ length: n }, () => pick(real, r));

/* ---- the players ---- */
// ai: how it plays; by: how it chooses the cards ('rand', 'rarity', 'value' with the values of `val`, measured).
const PLAYERS = {
  'tutto a caso, distratto': { ai: 'high', by: 'rand' },
  'mazzo a caso, gioca bene': { ai: 'smart', by: 'rand', rooms: true },
  'prende la più rara, distratto': { ai: 'high', by: 'rarity', rooms: true },
  'prende la più rara, gioca bene': { ai: 'smart', by: 'rarity', rooms: true },
  'sceglie bene, gioca bene': { ai: 'smart', by: 'value', rooms: true },
};
const key = (id, up) => id + (up ? '.' + up : '');
// What the catalysts that say nothing in two random decks are worth, by eye, as the others: points over a battle without them.
const BY_EYE = { vita: .25, clone: .2, spegnimento: .1, mantice: .09, alchimia: .07, tiratura: .07, setaccio: .05, doppiofondo: .03, spiccioli: .03, interessi: .03, tessera: .03,
  insegna: .12, concentrato: .1, brace: .07, nobilta: .15, stagionatura: .12, reagente: .1, scorza: .03 };

function play(asc, pl, val, seed, gift = null) {
  const me = rng(seed ^ 0x5bd1e995), r = R.newRun(asc, seed, catalog), log = [], got = { first: R.points(r.deck, byId), cards: 0, bought: 0, earned: 0, healed: 0 };
  if (gift) { r.cats.push(gift); r.got[gift] = 0; if (gift === 'vita') r.vita = true; }
  const card = d => pl.by === 'rarity' ? byId(d.id).rarity + (d.up?.length ? .5 : 0) : val.card[key(d.id, d.up?.[0])] + (d.up?.length > 1 ? .03 : 0);
  const cat = id => pl.by === 'rarity' ? rarityOf(id) : BY_EYE[id] ?? val.cat[id] - .47;
  const best = (list, f) => list.reduce((a, x) => f(x) > f(a) ? x : a);
  /** The best change of one card of the deck with one of `ids`: { i, at, gain }. */
  const swap = ids => best(ids.flatMap((id, i) => r.deck.map((d, at) => ({ i, at, gain: pl.by === 'rand' ? me() : card({ id }) - card(d) }))), x => x.gain);
  R.begin(r, catalog);
  for (let guard = 0; !r.end && guard < 500; guard++) {
    const s = r.todo[0];
    if (!s) {
      // Without the life, the rooms where nobody fights first, and the chief last.
      const want = r.hurt ? ['fire', 'chest', ...(r.coins >= 45 ? ['shop'] : []), 'fight', 'shop', 'elite'] : r.coins >= 45 ? ['chest', 'shop', 'fire', 'elite', 'fight'] : ['chest', 'fire', 'elite', 'fight', 'shop'];
      const all = r.rooms.map((x, i) => ({ ...x, i }));
      const k = want.find(k => all.some(x => x.k === k));
      R.enter(r, pl.rooms ? best(all.filter(x => x.k === k), x => x.foe ? -R.foePower(x.foe, byId) : 0).i : pick(all, me).i, catalog);
    } else if (s.k === 'foe') {
      const where = `${r.floor + 1} ${s.foe.kind}`, b = R.battleOf(r, byId), h = battle(b, pl.ai, rng(b.seed)), c0 = r.coins, { n, hurt } = r;
      const { won } = R.endBattle(r, h.over === 'p', h.turn, catalog);
      got.earned += r.coins - c0;
      log.push([where, won, s.foe.id, n, hurt]);
    } else if (s.k === 'card') {
      const x = swap(s.offer);
      if (pl.by !== 'rand' && x.gain <= 0) R.takeCard(r, null, null, catalog); else R.takeCard(r, x.i, x.at, catalog);
    } else if (s.k === 'cat') R.takeCat(r, pl.by === 'rand' ? Math.floor(me() * s.offer.length) : s.offer.indexOf(best(s.offer, cat)), catalog);
    else if (s.k === 'fire' && R.canHeal(r) && (pl.by !== 'rand' || me() < .5)) { R.heal(r, byId, catalog); got.healed++; }
    else if (s.k === 'fire') {
      const all = r.deck.flatMap((d, at) => R.canRaise(r, at, byId).map(k => ({ at, k })));
      const x = !all.length ? null : pl.by === 'value' ? best(all, x => r.deck[x.at].up.length ? .03 : val.card[key(r.deck[x.at].id, x.k)] - card(r.deck[x.at])) : pick(all, me);
      R.raise(r, x ? x.at : null, x?.k, byId, catalog);
    } else if (s.k === 'shop') {
      for (;;) {
        const can = s.goods.map((g, i) => ({ g, i })).filter(({ g }) => !g.sold && R.priceOf(r, g) <= r.coins);
        const cats = can.filter(x => x.g.cat), cards = can.filter(x => !x.g.cat), c = cats.length && (pl.by === 'rand' ? pick(cats, me) : best(cats, x => cat(x.g.id)));
        const w = cards.length && swap(cards.map(x => x.g.id));
        if (c) R.buy(r, c.i); else if (w && w.gain > (pl.by === 'rand' ? .5 : 0)) { R.buy(r, cards[w.i].i, w.at); got.cards++; } else break;
        got.bought++;
      }
      R.leave(r, catalog);
    }
  }
  return { won: r.end === 'won', floor: r.floor + (r.end === 'won' ? 1 : 0), dead: r.end === 'won' ? '' : log.at(-1)[0], by: r.by, log, battles: log.length, turns: r.turns, cats: r.cats, pts: R.points(r.deck, byId),
    up: r.deck.filter(d => d.up.length).length, left: r.coins, ...got };
}

/* ---- the jobs, each with its own seeds ---- */
const range = (from, n) => Array.from({ length: n }, (_, i) => from + i);
const JOBS = {
  alone: ({ cat, foe, from, n }) => range(from, n).filter(i => { const r = rng(5000 + i); return foe ? !meet(five(r), five(r), [], [cat], r) : meet(five(r), five(r), [cat], [], r); }).length,
  card: ({ id, up, from, n }) => range(from, n).filter(i => { const r = rng(9000 + i), c = R.cardOf({ id, up: up ? [up] : [] }, byId); return meet([c, ...five(r, RUN.deck - 1)], five(r), [], [], r); }).length,
  runs: ({ asc, player, val, gift, from, n }) => range(from, n).map(i => play(asc, PLAYERS[player], val, 77 + i * 7919, gift)),
};

if (!isMainThread) parentPort.on('message', ({ i, kind, job }) => parentPort.postMessage({ i, out: JOBS[kind](job) }));
else {
  const file = fileURLToPath(import.meta.url), cmd = process.argv[2], t0 = Date.now();
  const workers = Array.from({ length: opt.jobs }, () => new Worker(file));
  const all = (kind, jobs) => new Promise((ok, no) => {
    const out = []; let next = 0, left = jobs.length;
    for (const w of workers) {
      const give = () => { if (next < jobs.length) { w.postMessage({ i: next, kind, job: jobs[next] }); next++; } };
      w.removeAllListeners('message'); w.removeAllListeners('error');
      w.on('error', no); w.on('message', x => { out[x.i] = x.out; if (!--left) ok(out); else give(); });
      give();
    }
  });
  const split = (n, size, job) => range(0, Math.ceil(n / size)).map(k => ({ ...job, from: k * size, n: Math.min(size, n - k * size) }));
  const add = a => a.reduce((x, y) => x + y, 0), pct = (x, n) => (n ? (100 * x / n).toFixed(1) : '-').padStart(5) + '%', avg = (l, f) => l.length ? (add(l.map(f)) / l.length).toFixed(1) : '-';
  const share = async (kind, list, n) => { const size = Math.ceil(n / 4), o = await all(kind, list.flatMap(x => split(n, size, x))); return list.map((_, i) => add(o.slice(i * 4, i * 4 + 4)) / n); };
  const values = async () => {
    const ids = real.flatMap(c => [{ id: c.id }, ...STATS.map(s => s.id).filter(k => (c.stats[k] || 0) < 5).map(up => ({ id: c.id, up }))]);
    const c = await share('card', ids, 800), e = await share('alone', ALL.map(cat => ({ cat })), 2000);
    return { card: Object.fromEntries(ids.map((x, i) => [key(x.id, x.up), c[i]])), cat: Object.fromEntries(ALL.map((id, i) => [id, e[i]])) };
  };
  const runs = async job => (await all('runs', split(job.n, 25, job))).flat();
  const good = 'sceglie bene, gioca bene';

  if (cmd === 'cats') {
    const n = opt.n || 8000;
    const l = await share('alone', [...ALL.map(cat => ({ cat })), ...[...POWERS.map(p => p.id), 'corazza', 'freno'].map(cat => ({ cat, foe: true }))], n);
    console.log('Catalizzatori del giocatore');
    for (const rar of [0, 1, 2, 3, 4]) console.log(`  ${rar}: ` + ALL.map((id, i) => [id, l[i]]).filter(([id]) => rarityOf(id) === rar).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${id} ${(v * 100).toFixed(0)}`).join(', '));
    const base = await share('alone', [{ cat: 'x' }, { cat: 'x', foe: true }], n);
    console.log(`  senza: ${(base[0] * 100).toFixed(0)}\nPoteri dei nemici (senza: ${(base[1] * 100).toFixed(0)})`);
    console.log('  ' + [...POWERS.map(p => p.id), 'corazza', 'freno'].map((id, i) => `${id} ${(l[ALL.length + i] * 100).toFixed(0)}`).join(', '));
  } else if (cmd === 'runs') {
    const val = await values(), n = opt.n || 2000;
    for (const asc of opt.asc === 'all' ? range(0, RUN.debuffs.length + 1) : [opt.asc]) {
      console.log(`\n== ascensione ${asc + 1}${asc ? ': ' + R.debuffs(asc).join(', ') : ''} (${n} partite)`);
      for (const player of Object.keys(PLAYERS).filter(p => p.includes(opt.asc === 'all' && !opt.only ? good : opt.only))) {
        const s = await runs({ asc, player, val, n }), win = s.filter(y => y.won), lost = s.filter(y => !y.won), L = s.flatMap(y => y.log), dead = w => pct(lost.filter(y => y.dead.endsWith(w)).length, lost.length);
        console.log(`${player.padEnd(31)} finisce ${pct(win.length, n)} | piano 1 ${pct(s.filter(y => y.floor > 0).length, n)} piano 2 ${pct(s.filter(y => y.floor > 1).length, n)} | perde da: boss ${dead('boss')} capobranco ${dead('elite')} normali ${dead('fight')}`);
        if (player !== good) continue;
        // Each battle of the floor in its order: the curve of the run.
        for (const f of [1, 2, 3]) {
          const on = (w, n) => { const a = L.filter(y => y[0] === `${f} ${w}` && (!n || y[3] === n)); return pct(a.filter(y => y[1]).length, a.length); };
          console.log(`   piano ${f}, battaglie vinte alla scelta ` + range(1, 6).map(n => `${n}: ${on('fight', n)}`).join('  ') + ` | normali ${on('fight')} capobranco ${on('elite')} boss ${on('boss')}`);
        }
        const hit = L.filter(y => !y[1] && !y[4]);
        console.log(`   vita persa ${(hit.length / n).toFixed(1)} volte a partita: boss ${pct(hit.filter(y => y[0].endsWith('boss')).length, hit.length)} capobranco ${pct(hit.filter(y => y[0].endsWith('elite')).length, hit.length)} normali ${pct(hit.filter(y => y[0].endsWith('fight')).length, hit.length)}; ripresa al falò ${avg(s, y => y.healed)} volte`);
        console.log('   boss battuti: ' + R.BOSSES.flat().map(b => { const a = L.filter(y => y[2] === b.id); return `${b.id} ${pct(a.filter(y => y[1]).length, a.length)}`; }).join(' | '));
        console.log(`   se finisce: ${avg(win, y => y.battles)} battaglie, ${avg(win, y => y.turns)} turni, mazzo da ${avg(s, y => y.first)} a ${avg(win, y => y.pts)} punti, ${avg(win, y => y.up)} carte potenziate, ${avg(win, y => y.cats.length)} catalizzatori; monete ${avg(win, y => y.earned)} dalle battaglie, ${avg(win, y => y.bought)} acquisti (${avg(win, y => y.cards)} carte), ${avg(win, y => y.left)} avanzate`);
        let same = 0;
        for (let i = 1; i < win.length; i++) { const a = win[i - 1].cats, b = win[i].cats, both = a.filter(c => b.includes(c)).length; same += both / (a.length + b.length - both); }
        console.log(`   somiglianza dei catalizzatori tra due partite finite: ${(same / (win.length - 1)).toFixed(2)}`);
      }
    }
  } else if (cmd === 'worth') {
    const val = await values(), n = opt.n || 400, f = s => s.filter(y => y.won).length, base = f(await runs({ asc: opt.asc, player: good, val, n: n * 3 })) / 3;
    const out = [];
    for (const id of ALL) out.push([id, (f(await runs({ asc: opt.asc, player: good, val, gift: id, n })) - base) / n * 100]);
    console.log(`senza regalo finisce ${pct(base, n)}; con un catalizzatore in più dall'inizio (punti, errore circa ±${(200 * Math.sqrt(.16 / n)).toFixed(0)}):`);
    for (const rar of [0, 1, 2, 3, 4]) console.log(`  ${rar}: ` + out.filter(([id]) => rarityOf(id) === rar).sort((a, b) => b[1] - a[1]).map(([id, d]) => `${id} ${d > 0 ? '+' : ''}${d.toFixed(0)}`).join(', '));
  } else console.log('runs | cats | worth (vedi in cima al file)');
  await Promise.all(workers.map(w => w.terminate()));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
