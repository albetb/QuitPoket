// The run ("Spedizione", docs/idea-roguelike.md), pure: a small deck that changes as you go, three floors made of rooms chosen one at a
// time, a boss at the end of each, one life: a battle lost costs it and is fought again, the next one lost without it ends the run; the fire
// gives it back instead of making a card stronger, a boss beaten does it too. The battles are those of hand.js; the catalysts found and the powers of the enemies are in
// relics.js, the numbers in RUN (appsettings.js). The screens (ui/run.js) and the simulator (tools/sim-run.mjs) use the same functions.
//
// Kept in game.run (saved and backed up with the game; created on first use, so older games need no new GAME_VERSION):
// { v, tries, wins, beaten: [ascensions beaten], floor: the most floors passed, bosses: { id: times beaten }, now: the run being played | null }
//
// A run, plain data:
// { asc (0 = the normal one), seed, k (random draws made: each has its own numbers, so a run goes on the same after a reload),
//   floor (0-2), n (the choice being made on this floor, from 1), pool (rooms left),
//   rooms ([{ k, foe? }] to choose from), boss (the enemy at the end of this floor),
//   todo ([...] the screens before the next choice, the first is the one on),
//   deck ([{ id, up: [statistics made stronger] }]), cats (ids), got ({ id: battles won when it was found }), vita (it has come already),
//   hurt (the life is lost; missing in the runs of before, when there was none: they have it), coins, won (battles), turns, end: null | 'won' | 'lost', by: the enemy that ended it }
//
// An enemy: { id (texts 'enemy.<id>', drawing in ui/foes.js), kind: 'fight' | 'elite' | 'boss', cards (ids), cats (its powers), seed }.
// The seed of its battle is kept: leaving halfway, the same battle starts again with the same cards in the same order.
//
// The screens in todo: { k: 'start' } the first deck | { k: 'foe', foe } | { k: 'card', offer: [ids] } | { k: 'cat', offer: [ids], from,
// coins } | { k: 'fire', left } | { k: 'shop', goods: [{ id, cat, price, sold }] }.
import { RUN, SLOTS, RARITY_COST, MAX_EXTRA } from './appsettings.js';
import { rng, options } from './battle.js';
import { total } from './hand.js';
import { STATS, STAT_MAX, EPIC, ALT, VERSION } from './cards.js';
import { ENEMIES } from './enemies.js';
import { ALL, rarityOf, POWERS, ageOf, strongest } from './relics.js';

const V = 1;
/** The choices of a floor: two rooms of the last three are never entered. */
const ROOMS = Object.values(RUN.pool).reduce((s, n) => s + n, 0) - 2;
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];

/** The enemies of each floor: the families of the normal battles and the bosses, each with its own powers; force: of its deck, more (or
 *  less) than RUN's, more: powers more, so that the two of a floor are about as hard. */
export const FAMILIES = [['grill', 'tar', 'perfume'], ['aldehydes', 'nitro', 'group1'], ['factory', 'metals', 'cloud']];
export const BOSSES = [
  [{ id: 'ember', cats: ['vampata'] }, { id: 'heap', cats: ['scorta'], force: 11 }],
  [{ id: 'tarlady', cats: ['laccio'] }, { id: 'dew', cats: ['abitudine'], force: 2 }],
  [{ id: 'butt', cats: ['valanga', 'ruggine'], force: 3, more: 1 }, { id: 'lastpuff', cats: ['ladro', 'tetto'], force: -8, more: -1 }],
];
/** The powers a chief, or a boss beside its own, can have. */
const COMMON_POWERS = ['veleno', 'furia', 'corazza', 'freno'];

/* ---- the saved part ---- */
export function runOf(g) {
  if (g.run?.v !== V) g.run = { v: V, tries: 0, wins: 0, beaten: [], floor: 0, bosses: {}, now: null, ...(g.run && { beaten: g.run.beaten || [] }) };
  return g.run;
}
/** The highest ascension that can be played: the first one not beaten. */
export const topAsc = g => Math.min(RUN.debuffs.length, runOf(g).beaten.length);
/** The debuffs of ascension `asc`. */
export const debuffs = asc => RUN.debuffs.slice(0, asc);
const has = (r, d) => debuffs(r.asc).includes(d);

/** Whether the run saved can be played by this version of the app (a backup can hold anything). */
export const sound = (r, byId) => !!r && !r.end && Array.isArray(r.deck) && r.deck.length === RUN.deck && r.deck.every(d => byId(d.id) && Array.isArray(d.up))
  && Array.isArray(r.cats) && r.cats.every(id => rarityOf(id) !== undefined) && Array.isArray(r.todo) && !!RUN.floors[r.floor];

/** Random numbers of the next draw. */
const draw = r => rng((r.seed + Math.imul(++r.k, 0x9E3779B1)) >>> 0);

/* ---- cards ---- */
const pools = new WeakMap(); // catalogue -> its cards by rarity, without the two with no statistics
const byRarity = catalog => {
  if (!pools.has(catalog)) pools.set(catalog, [0, 1, 2, 3, 4].map(r => catalog.filter(c => c.rarity === r && options(c).some(k => c.stats[k] > 0))));
  return pools.get(catalog);
};

/** A card as slot `i` of a booster gives it: another version, or the secret card, counts as the normal one. */
function slotCard(catalog, i, rnd, best = false) {
  let x = rnd(), rar = SLOTS[i].def;
  for (const [r, p] of SLOTS[i].odds) if ((x -= p) < 0) { rar = r; break; }
  if (best && rar === 1) rar = 2;
  return pick(byRarity(catalog)[rar], rnd).id;
}

/** The card of a place of the deck ({ id, up }), as it is in this run: a point more where it was made stronger, and its alternative
 *  look if it has one. */
export function cardOf(d, byId) {
  const c = byId(d.id);
  if (!d.up?.length) return c;
  const stats = { ...c.stats };
  for (const k of d.up) stats[k] = Math.min(STAT_MAX, (stats[k] || 0) + 1);
  return { ...c, stats, up: d.up, ...(c.rarity >= EPIC && { ver: ALT }) };
}
export const points = (deck, byId) => deck.reduce((s, d) => s + RARITY_COST[byId(d.id).rarity], 0);

/** What an enemy's deck is worth, as a deck of the Sfida (duel.js deckPower). */
export const foePower = (foe, byId) => foe.cards.reduce((s, id) => s + total(byId(id)), 0);

/* ---- enemies ---- */
/** The rarities a deck has at least: those of a booster, two cards out of five are not Common. */
const LEAST = SLOTS.map(x => x.def);
/** `n` different cards whose force (the sum of their statistics, as shown) is `force`, or as near as it gets, of the families of enemy `id`
 *  when it has one of that rarity: from a plain booster, one card at a time is changed for one that brings it nearer (of any family, if
 *  those of its own do not get there). */
function deckOf(catalog, force, n, id, rnd) {
  const by = byRarity(catalog), own = ENEMIES.find(e => e.id === id)?.cards, fam = own && new Set(catalog.filter(c => own.includes(c.id)).map(c => c.family)), out = [];
  const one = (rar, any = false) => {
    const free = by[rar].filter(c => !out.includes(c)), mine = fam && !any ? free.filter(c => fam.has(c.family)) : [];
    return pick(mine.length ? mine : free, rnd);
  };
  for (let i = 0; i < n; i++) out.push(one(LEAST[i] ?? 0));
  let miss = force - out.reduce((s, c) => s + total(c), 0);
  for (let k = 0; k < 400 && miss; k++) {
    const i = Math.floor(rnd() * n), up = out[i].rarity + Math.floor(rnd() * 3) - 1;
    const c = one(Math.max(LEAST[i] ?? 0, Math.min(4, up)), k >= 60), left = miss - total(c) + total(out[i]);
    if (Math.abs(left) < Math.abs(miss)) { out[i] = c; miss = left; }
  }
  return out.map(c => c.id);
}
const some = (list, n, rnd) => { const l = [...list], out = []; while (out.length < n && l.length) out.push(...l.splice(Math.floor(rnd() * l.length), 1)); return out; };

function makeFoe(r, catalog, kind, rnd, id = null) {
  const F = RUN.floors[r.floor], boss = kind === 'boss' && pick(BOSSES[r.floor], rnd);
  // A normal enemy is a little stronger at every choice of the floor, and not all three the same.
  const [from, to] = F.fight.force, way = from + (to - from) * (r.n - 1) / (ROOMS - 1);
  const force = Math.round(boss ? F.boss.force + (boss.force || 0) : kind === 'elite' ? F.elite.force : way * (1 + RUN.spread * (rnd() * 2 - 1)));
  const n = boss ? F.boss.more + (boss.more || 0) + has(r, 'rabbia') : kind === 'elite' ? F.elite.powers : F.fight.powers + (r.floor > 0 && has(r, 'agguato'));
  const cats = [...(boss ? boss.cats : []), ...some(COMMON_POWERS, n, rnd)];
  id = boss ? boss.id : id ?? pick(FAMILIES[r.floor], rnd);
  const size = RUN.deck + (cats.includes('scorta') ? 1 : 0);
  return { id, kind, cards: deckOf(catalog, force, size, id, rnd), cats, seed: Math.floor(rnd() * 2 ** 32) };
}
/** The powers an enemy fights with: Spegnimento takes one from chiefs and bosses. */
export const powersOf = (r, foe) => foe.kind !== 'fight' && r.cats.includes('spegnimento') ? foe.cats.slice(0, -1) : foe.cats;

/* ---- the way ---- */
/** A new run: its first deck is a booster. */
export function newRun(asc, seed, catalog) {
  const r = { asc, seed: seed >>> 0, k: 0, floor: 0, n: 0, pool: [], rooms: [], boss: null, todo: [{ k: 'start' }], deck: [], cats: [], got: {}, vita: false, hurt: false,
    coins: 0, won: 0, turns: 0, end: null, by: null };
  const rnd = draw(r);
  r.deck = SLOTS.slice(0, RUN.deck).map((_, i) => ({ id: slotCard(catalog, i, rnd), up: [] }));
  startFloor(r, catalog);
  return r;
}
function startFloor(r, catalog) {
  Object.assign(r, { n: 0, rooms: [], pool: Object.entries(RUN.pool).flatMap(([k, n]) => Array(n).fill(k)) });
  r.boss = makeFoe(r, catalog, 'boss', draw(r));
}

/** Rooms where nobody fights: at most one in a choice. */
export const CALM = ['fire', 'chest', 'shop'];
/** The next choice: three rooms of the pool (two or one with the chief, whose card is wide), or the last three. */
function deal(r, catalog) {
  const rnd = draw(r), left = [...r.pool];
  let hand = [];
  r.n++;
  if (left.length <= 3) hand = left;
  else if (r.n === 1) hand = ['fight', 'fight', 'fight'];
  else {
    while (hand.length < 3) {
      const ok = left.filter(x => (x !== 'elite' || r.n >= RUN.eliteFrom) && !(CALM.includes(x) && hand.some(y => CALM.includes(y))));
      const x = pick(ok.length ? ok : left, rnd);
      hand.push(x);
      left.splice(left.indexOf(x), 1);
    }
    // In the middle the chief is the only way; on a side it leaves the far card.
    const e = hand.indexOf('elite');
    if (e === 1) hand = ['elite']; else if (e >= 0) hand = e ? [hand[0], 'elite'] : ['elite', hand[2]];
  }
  const names = some(FAMILIES[r.floor], 3, rnd);
  r.rooms = hand.map((k, i) => k === 'fight' || k === 'elite' ? { k, foe: makeFoe(r, catalog, k, rnd, names[i]) } : { k });
}

/** After a screen: the next one, or the next choice, or the fire and the boss. Call it after everything that changes `todo`. */
export function advance(r, catalog) {
  if (r.end || r.todo.length || r.rooms.length) return;
  if (r.boss && r.pool.length) return deal(r, catalog);
  if (r.boss) { r.todo = [fire(r), { k: 'foe', foe: r.boss }]; r.boss = null; return; }
  r.floor++;
  startFloor(r, catalog);
  deal(r, catalog);
}
const fire = r => ({ k: 'fire', left: r.cats.includes('mantice') ? 2 : 1 });
const done = (r, catalog) => { r.todo.shift(); advance(r, catalog); };

/** Go into room i of those offered: the others go back into the pool (lost, if it was the last choice). */
export function enter(r, i, catalog) {
  const x = r.rooms[i];
  if (!x || r.todo.length || r.end) return false;
  const last = r.pool.length <= 3;
  r.pool.splice(r.pool.indexOf(x.k), 1);
  if (last) r.pool = [];
  r.rooms = [];
  if (x.foe) r.todo = [{ k: 'foe', foe: x.foe }];
  else if (x.k === 'fire') r.todo = [fire(r)];
  else if (x.k === 'chest') { r.coins += RUN.coins.chest; r.todo = [{ k: 'cat', from: 'chest', coins: RUN.coins.chest, offer: offerCats(r, r.cats.includes('doppiofondo') ? 3 : 1) }]; }
  else r.todo = [{ k: 'shop', goods: goods(r, catalog) }];
  return true;
}

/** The first deck has been seen. */
export function begin(r, catalog) { if (r.todo[0]?.k === 'start') done(r, catalog); }

/* ---- a battle ---- */
/**
 * What the battle of the first screen is played with: { enemy: { id, ai, cards, cats }, deck, cards, cats, own, seed }. Each card on
 * the field has an id of its own, whose last three digits are still its number: two copies, or the same card of the two sides, are different.
 */
export function battleOf(r, byId) {
  const { foe } = r.todo[0], cards = new Map();
  const add = (c, n) => { const id = c.id + n * VERSION; cards.set(id, { ...c, id }); return id; };
  const mine = r.deck.map(d => cardOf(d, byId)), cats = powersOf(r, foe);
  if (r.cats.includes('clone')) mine.push(strongest(mine));
  const theirs = foe.cats.includes('scorta') && !cats.includes('scorta') ? foe.cards.slice(0, RUN.deck) : foe.cards;
  const age = Object.fromEntries(r.cats.filter(ageOf).map(id => [id, r.won - (r.got[id] ?? 0)]));
  return {
    deck: mine.map((c, i) => add(c, 10 + i)), cards, cats: [...r.cats], own: { p: { cats: r.cats.length, age } }, seed: foe.seed,
    enemy: { id: foe.id, kind: foe.kind, ai: 'smart', cards: theirs.map((id, i) => add(byId(id), 30 + i)), cats },
  };
}

/** The battle is over. Lost: the same enemy again, with other luck, for the life, and then for Vita in più.
 *  Returns { won, coins, saved: null | 'life' | 'vita', healed (the life is back: a boss gives it, but with the debuff 'ferita') }. */
export function endBattle(r, won, turns, catalog) {
  const { foe } = r.todo[0];
  r.turns += turns;
  if (!won) {
    const saved = !r.hurt ? 'life' : r.cats.includes('vita') ? 'vita' : null;
    if (saved) {
      if (saved === 'life') r.hurt = true; else r.cats = r.cats.filter(id => id !== 'vita');
      foe.seed = Math.floor(draw(r)() * 2 ** 32);
    } else Object.assign(r, { end: 'lost', by: foe.id });
    return { won, coins: 0, saved, healed: false };
  }
  const coins = RUN.coins[foe.kind] + (r.cats.includes('spiccioli') ? 4 : 0) + (r.cats.includes('interessi') ? Math.min(5, Math.floor(r.coins / 10)) : 0);
  r.coins += coins;
  r.won++;
  const healed = foe.kind === 'boss' && !!r.hurt && !has(r, 'ferita');
  if (healed) r.hurt = false;
  if (foe.kind === 'boss' && r.floor === RUN.floors.length - 1) Object.assign(r, { end: 'won', by: foe.id, todo: [] });
  else {
    const more = foe.kind === 'fight' ? [] : [{ k: 'cat', from: foe.kind, offer: offerCats(r, RUN.offer, foe.kind === 'boss') }];
    if (foe.kind !== 'elite') more.push({ k: 'card', offer: offerCards(r, catalog) });
    r.todo = more.filter(x => x.offer.length);
    advance(r, catalog);
  }
  return { won, coins, saved: null, healed };
}

/* ---- cards and catalysts to take ---- */
const offerCards = (r, catalog, n = RUN.offer + (r.cats.includes('setaccio') ? 1 : 0)) => {
  const rnd = draw(r);
  return Array.from({ length: n }, () => slotCard(catalog, SLOTS.length - 1, rnd, r.cats.includes('tiratura')));
};
/** `n` catalysts the player does not have, by the odds of the rarities (legend: Legendary ones). Vita in più comes until it is taken. */
function offerCats(r, n, legend = false) {
  const rnd = draw(r), left = ALL.filter(id => !r.cats.includes(id) && (rarityOf(id) === 4) === legend && !(id === 'vita' && r.vita)), out = [];
  while (out.length < n && left.length) {
    let x = rnd(), k = 0;
    while (k < RUN.catOdds.length - 1 && (x -= RUN.catOdds[k]) >= 0) k++;
    const same = left.filter(id => rarityOf(id) === k), id = pick(same.length ? same : left, rnd);
    out.push(id);
    left.splice(left.indexOf(id), 1);
  }
  return out;
}
const gain = (r, id) => { r.cats.push(id); r.got[id] = r.won; if (id === 'vita') r.vita = true; };
const replace = (r, at, id) => { r.deck[at] = { id, up: [] }; };

/** Take card i of the offer in the place `at` of the deck; null: none of them. */
export function takeCard(r, i, at, catalog) {
  const s = r.todo[0];
  if (s?.k !== 'card' || (i !== null && (!s.offer[i] || !r.deck[at]))) return false;
  if (i !== null) replace(r, at, s.offer[i]);
  done(r, catalog);
  return true;
}
/** Take catalyst i of the offer. */
export function takeCat(r, i, catalog) {
  const s = r.todo[0];
  if (s?.k !== 'cat' || !s.offer[i]) return false;
  gain(r, s.offer[i]);
  done(r, catalog);
  return true;
}

/* ---- the fire ---- */
/** The statistics the card in place `at` can have a point more in: none if it has had it already (twice with Alchimia). */
export function canRaise(r, at, byId) {
  const d = r.deck[at];
  if (!d || d.up.length >= (r.cats.includes('alchimia') ? 2 : 1)) return [];
  const c = cardOf(d, byId);
  return STATS.map(s => s.id).filter(k => (c.stats[k] || 0) < STAT_MAX);
}
/** A point more to statistic k of the card in place `at`; at null: go on without. */
export function raise(r, at, k, byId, catalog) {
  const s = r.todo[0];
  if (s?.k !== 'fire') return false;
  if (at === null) { done(r, catalog); return true; }
  if (!canRaise(r, at, byId).includes(k)) return false;
  r.deck[at] = { ...r.deck[at], up: [...r.deck[at].up, k] };
  used(r, byId, catalog);
  return true;
}
/** Whether the fire can give the life back: lost, and not with the debuff 'ferita'. */
export const canHeal = r => !!r.hurt && !has(r, 'ferita');
/** The life back, instead of a card made stronger. */
export function heal(r, byId, catalog) {
  if (r.todo[0]?.k !== 'fire' || !canHeal(r)) return false;
  r.hurt = false;
  used(r, byId, catalog);
  return true;
}
/** One thing done at the fire: on, unless there is another to do. */
function used(r, byId, catalog) { if (!--r.todo[0].left || !(canHeal(r) || r.deck.some((_, i) => canRaise(r, i, byId).length))) done(r, catalog); }

/* ---- the merchant ---- */
function goods(r, catalog) {
  const by = new Map(catalog.map(c => [c.id, c])), k = has(r, 'caro') ? RUN.dear : 1;
  return [...offerCards(r, catalog, RUN.offer).map(id => ({ id, cat: false, price: Math.round(RUN.cardPrice[by.get(id).rarity] * k), sold: false })),
    ...offerCats(r, RUN.offer).map(id => ({ id, cat: true, price: Math.round(RUN.catPrice[rarityOf(id)] * k), sold: false }))];
}
/** What a thing costs now: Tessera fedeltà holds from the moment it is bought. */
export const priceOf = (r, g) => r.cats.includes('tessera') ? Math.round(g.price * .75) : g.price;
/** Buy thing i; a card goes in the place `at` of the deck. */
export function buy(r, i, at = null) {
  const s = r.todo[0], g = s?.k === 'shop' && s.goods[i];
  if (!g || g.sold || priceOf(r, g) > r.coins || (!g.cat && !r.deck[at])) return false;
  r.coins -= priceOf(r, g);
  g.sold = true;
  if (g.cat) gain(r, g.id); else replace(r, at, g.id);
  return true;
}
export function leave(r, catalog) { if (r.todo[0]?.k === 'shop') done(r, catalog); }

/* ---- the end ---- */
/** A boss beaten, for the records. */
export function countBoss(g, id) { const b = runOf(g).bosses; b[id] = (b[id] || 0) + 1; }
/** The run is over, or left: the records, and the packs of an ascension beaten for the first time. Returns the packs. */
export function record(g, r) {
  const rec = runOf(g), won = r.end === 'won';
  rec.now = null;
  rec.floor = Math.max(rec.floor, r.floor + (won ? 1 : 0));
  if (!won) return 0;
  rec.wins++;
  if (rec.beaten.includes(r.asc)) return 0;
  rec.beaten.push(r.asc);
  const had = g.extra || 0;
  g.extra = Math.min(MAX_EXTRA, had + RUN.packs);
  return g.extra - had;
}
