// Card catalog, rarity, pack opening and dust. Pure except loadCatalog().

export const CARDS_PER_PACK = 5;
export const CRAFT_DUPES = 10; // a missing card costs as much dust as 10 duplicates of its rarity

// Ordered from most common to rarest. dust: what one duplicate is worth (x4 per level).
export const RARITIES = [
  { id: 'common',    name: 'Comune',      p: 0.60, dust: 1,   color: '#c3ced9' },
  { id: 'uncommon',  name: 'Non comune',  p: 0.25, dust: 4,   color: '#22b26a' },
  { id: 'rare',      name: 'Rara',        p: 0.10, dust: 16,  color: '#1fc8d6' },
  { id: 'epic',      name: 'Molto rara',  p: 0.04, dust: 64,  color: '#8b5cf6' },
  { id: 'legendary', name: 'Leggendaria', p: 0.01, dust: 256, color: '#e0a92a' },
];

export const STATS = [
  { id: 'lungs',  name: 'Polmoni' },
  { id: 'heart',  name: 'Cuore' },
  { id: 'repro',  name: 'Riproduzione' },
  { id: 'addict', name: 'Dipendenza' },
];

/** punteggio = tacche cancro (0-3) + icone accese (0-4) */
export const score = s => (s.cancer || 0) + STATS.reduce((n, st) => n + (s[st.id] ? 1 : 0), 0);

/** Rarity index 0..4 from the score: 0-1, 2, 3, 4, 5+. */
export const rarityOf = card => Math.max(0, Math.min(4, score(card.stats) - 1));

export const craftCost = r => RARITIES[r].dust * CRAFT_DUPES;

export async function loadCatalog(url = 'data/sostanze.json') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Catalogo non trovato');
  const list = await res.json();
  return list.map(c => ({ ...c, rarity: rarityOf(c) }));
}

function rollRarity(rng) {
  let x = rng();
  for (let i = 0; i < RARITIES.length; i++) {
    if (x < RARITIES[i].p) return i;
    x -= RARITIES[i].p;
  }
  return 0;
}

/** Draw CARDS_PER_PACK cards, sorted so the rarest comes last. */
export function rollPack(catalog, rng = Math.random) {
  const by = RARITIES.map((_, r) => catalog.filter(c => c.rarity === r));
  const out = [];
  for (let i = 0; i < CARDS_PER_PACK; i++) {
    let r = rollRarity(rng);
    // An empty rarity falls back to the nearest lower one, then to any non-empty one.
    while (r > 0 && !by[r].length) r--;
    if (!by[r].length) r = by.findIndex(l => l.length);
    const pool = by[r];
    out.push(pool[Math.floor(rng() * pool.length)]);
  }
  return out.sort((a, b) => a.rarity - b.rarity);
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
