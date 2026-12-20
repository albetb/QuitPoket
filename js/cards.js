// Card catalog, rarity, pack opening and dust. Pure except loadCatalog().

export const CARDS_PER_PACK = 5; // = SLOTS.length
export const CRAFT_DUPES = 10; // a missing card costs as much dust as 10 duplicates of its rarity

// R1..R5, from most common to rarest. dust: what one duplicate is worth (x4 per level).
export const RARITIES = [
  { id: 'r1', name: 'Comune',      dust: 1,   color: '#c3ced9' },
  { id: 'r2', name: 'Non comune',  dust: 4,   color: '#22b26a' },
  { id: 'r3', name: 'Rara',        dust: 16,  color: '#1fc8d6' },
  { id: 'r4', name: 'Epica',       dust: 64,  color: '#8b5cf6' },
  { id: 'r5', name: 'Leggendaria', dust: 256, color: '#e0a92a' },
];

// Statistics, each 0-6 (see tools/build-cards.mjs for how they are computed).
export const STATS = [
  { id: 'cancer', name: 'Cancro' },
  { id: 'lungs',  name: 'Polmoni' },
  { id: 'heart',  name: 'Cuore' },
  { id: 'repro',  name: 'Riproduzione' },
  { id: 'addict', name: 'Dipendenza' },
];
export const STAT_MAX = 6;

// Pull rates per card slot: [rarity index, probability], the rest goes to `def`.
export const SLOTS = [
  { def: 0, odds: [] },
  { def: 0, odds: [] },
  { def: 0, odds: [] },
  { def: 1, odds: [[4, 0.001], [3, 0.01], [2, 0.05]] },
  { def: 2, odds: [[4, 0.01], [3, 0.10]] },
];

export const craftCost = r => RARITIES[r].dust * CRAFT_DUPES;

export async function loadCatalog(url = 'data/sostanze.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Catalogo non trovato');
  return res.json();
}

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
    g.dust += dust;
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
