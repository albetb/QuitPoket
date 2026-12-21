// Card catalog, rarity, pack opening and dust. Pure except loadCatalog(). The numbers are in appsettings.js.
import { SLOTS, PITY, DUST, CRAFT_DUPES, LEGEND_CRAFT_DUPES, NEW_RESET_HOUR, MAX_DUST } from './appsettings.js';

export const CARDS_PER_PACK = SLOTS.length;
const LEGEND = 4;

// R1..R5, from most common to rarest. dust: what one duplicate is worth.
// Names are texts: 'rarity.<id>' (Comune, Non comune, Rara, Epica, Leggendaria).
// color: the CSS variable of the rarity, whose value is set once in css/base.css (--r1 … --r5).
export const RARITIES = ['r1', 'r2', 'r3', 'r4', 'r5']
  .map((id, i) => ({ id, color: `var(--${id})`, dust: DUST[i] }));

// Statistics, each 0-6 (see tools/build-cards.mjs for how they are computed). Names are texts: 'stat.<id>'.
export const STATS = [{ id: 'cancer' }, { id: 'lungs' }, { id: 'heart' }, { id: 'repro' }, { id: 'addict' }];
export const STAT_MAX = 6;

// Pity: the PITY-th pack in a row without a Legendary card has one in its last slot (crafted cards do not count).
/** The next pack must hold a Legendary card. g.dry = packs opened since the last Legendary card. */
export const pityDue = g => (g.dry || 0) >= PITY - 1;
/** Count a pack just opened (its cards) towards the pity. */
export function countDry(g, cards) {
  g.dry = cards.some(c => c.rarity === LEGEND) ? 0 : (g.dry || 0) + 1;
}

/**
 * The pull rates per card slot, slots with the same rates grouped: [{from, to, odds: [[rarity, p], ...]}],
 * slot indexes from 0, rarities from the commonest, only those that can come out. Read from SLOTS.
 */
export function pullGroups() {
  const groups = [];
  SLOTS.forEach((slot, i) => {
    const key = JSON.stringify(slot), last = groups[groups.length - 1];
    if (last?.key === key) { last.to = i; return; }
    const p = new Map(slot.odds);
    p.set(slot.def, (p.get(slot.def) || 0) + 1 - slot.odds.reduce((s, [, q]) => s + q, 0));
    groups.push({ key, from: i, to: i, odds: [...p].filter(([, q]) => q > 1e-9).sort((a, b) => a[0] - b[0]) });
  });
  return groups.map(({ key, ...g }) => g);
}

/**
 * Drop the "new" marker from the cards obtained before the last NEW_RESET_HOUR o'clock (local time).
 * g.seen = {cardId: time obtained in ms}; 0, from older saves, counts as long ago. Returns true if it changed.
 */
export function expireNew(g, now = Date.now()) {
  const cut = new Date(now);
  cut.setHours(NEW_RESET_HOUR, 0, 0, 0);
  if (cut.getTime() > now) cut.setDate(cut.getDate() - 1);
  let changed = false;
  for (const id of Object.keys(g.seen || {})) if (g.seen[id] < cut.getTime()) { delete g.seen[id]; changed = true; }
  return changed;
}

export const craftCost = r => RARITIES[r].dust * (r === LEGEND ? LEGEND_CRAFT_DUPES : CRAFT_DUPES);

/**
 * The catalogue (Italian texts). With lang other than Italian, the texts of data/sostanze.<lang>.json are laid over
 * it; a card or field that is not translated, or a missing file, stays in Italian.
 */
export async function loadCatalog(lang = 'it', url = 'data/sostanze.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Catalogo non trovato');
  const catalog = await res.json();
  if (lang === 'it') return catalog;
  try {
    const tr = await fetch(url.replace(/\.json$/, `.${lang}.json`));
    return tr.ok ? localizeCatalog(catalog, await tr.json()) : catalog;
  } catch (e) { return catalog; }
}

/** Lay translated texts ({id: {name, full, desc, where, note}}) over the catalogue. */
export const localizeCatalog = (catalog, texts) => catalog.map(c => ({ ...c, ...(texts[c.id] || {}) }));

function rollSlot(slot, rng) {
  let x = rng();
  for (const [r, p] of slot.odds) {
    if (x < p) return r;
    x -= p;
  }
  return slot.def;
}

/**
 * Draw one card per slot, then sort so the rarest is revealed last.
 * guaranteeTop: the last card is of the top rarity.
 * ensure: a rarity the pack must contain; if no slot drew it, the last card is of that rarity.
 */
export function rollPack(catalog, rng = Math.random, { guaranteeTop = false, ensure = null } = {}) {
  const by = RARITIES.map((_, r) => catalog.filter(c => c.rarity === r));
  const last = SLOTS.length - 1;
  const rs = SLOTS.map((slot, i) => guaranteeTop && i === last ? RARITIES.length - 1 : rollSlot(slot, rng));
  if (ensure !== null && !rs.includes(ensure)) rs[last] = ensure;
  return rs.map(r => {
    // An empty rarity falls back to the nearest lower one, then to any non-empty one.
    while (r > 0 && !by[r].length) r--;
    if (!by[r].length) r = by.findIndex(l => l.length);
    const pool = by[r];
    return pool[Math.floor(rng() * pool.length)];
  }).sort((a, b) => a.rarity - b.rarity); // reveal order: rarest last
}

/**
 * Add drawn cards to the collection. A copy beyond the first becomes dust.
 * Returns [{card, isNew, dust}] in the same order.
 */
export function addToCollection(g, cards) {
  return cards.map(card => {
    const had = g.coll[card.id] || 0;
    g.coll[card.id] = had + 1;
    const dust = had ? RARITIES[card.rarity].dust : 0;
    g.dust = Math.min(MAX_DUST, g.dust + dust);
    return { card, isNew: !had, dust };
  });
}

/** Buy a missing card with dust. Returns false if not possible. */
export function craft(g, card) {
  const cost = craftCost(card.rarity);
  if (g.coll[card.id] || g.dust < cost) return false;
  g.dust -= cost;
  g.coll[card.id] = 1;
  return true;
}

export const ownedCount = (g, catalog) => catalog.filter(c => g.coll[c.id]).length;
