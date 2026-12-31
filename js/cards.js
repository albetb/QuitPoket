// Card catalog, rarity, pack opening and dust. Pure except loadCatalog(). The numbers are in appsettings.js.
import { SLOTS, PITY, DUST, ALT_DUST, SECRET_DUST, CRAFT_DUPES, LEGEND_CRAFT_DUPES, MAX_DUST } from './appsettings.js';
import { SECRETS, SECRET_TEXTS } from './secret.js';
import { t } from './i18n.js';
import { dayOf, dayStart } from './util.js';

export const CARDS_PER_PACK = SLOTS.length;
export const EPIC = 3, LEGEND = 4;

// R1..R5, from most common to rarest. dust: what one duplicate is worth.
// Names are texts: 'rarity.<id>' (Comune, Non comune, Rara, Epica, Leggendaria).
// color: the CSS variable of the rarity, whose value is set once in css/base.css (--r1 … --r5).
export const RARITIES = ['r1', 'r2', 'r3', 'r4', 'r5']
  .map((id, i) => ({ id, color: `var(--${id})`, dust: DUST[i] }));

/* ---- the versions of a card ---- */
// Some cards also exist in another version: same statistics and rarity, another look (ui/card.js). A version is a card of
// its own, { ...card, id, ver }: found, counted and played by its own id, the card's number + ver * VERSION (75B is
// 1075), so one number says it all in a deck, in g.seen, in the QR code of a battle. It is not in the catalogue, which
// is the album: it is in none of its counters. The copies are in g.alt, apart from g.coll (copies()); a game saved
// before has none. To add a version: a line here, its chances in SLOTS, its look in ui/card.js.
// code: what follows the number; marks: how many times the rarity's symbol is drawn; dust: a duplicate is worth this
// many times the normal one; of(card): which cards have it, as the fields that change (none: only the look), or null.
export const VERSION = 1000, ALT = 1, SECRET = 2; // ALT: the alternative version; SECRET: the secret one, of one card only (secret.js)
// The alternative version is of the Epic and Legendary cards. These six had one with the old statistics (R11) and
// are Rare now: they keep it, so that the copies already found do not vanish from the collection, the saved decks or
// a battle. They cannot come out of a pack any more (the pull rates draw an alternative only among the Epic and
// Legendary ones). To be dropped with the reset (R5 in docs/da-fare.md), which clears g.alt.
const ALT_BEFORE = new Set([1, 38, 81, 94, 100, 105]);
const secretOf = c => SECRETS[c.id] && { ...SECRETS[c.id], ...Object.fromEntries(SECRET_TEXTS.map(k => [k, t('secret.' + c.id + '.' + k)])) };
export const VERSIONS = [
  { code: '', marks: 1, dust: 1, of: () => null },
  { code: 'B', marks: 2, dust: ALT_DUST, of: c => c.rarity >= EPIC || ALT_BEFORE.has(c.id) ? {} : null },
  { code: 'R', marks: 3, dust: SECRET_DUST, of: secretOf },
];
/** The card's number in the catalogue, whatever its version; the version of an id. */
export const baseId = id => id % VERSION;
export const verOf = id => Math.floor(id / VERSION);
/** '75B': the number of a version. */
export const codeOf = c => baseId(c.id) + VERSIONS[c.ver || 0].code;

const versions = new WeakMap(); // catalogue -> its cards in the other versions
/** The other versions of the catalogue's cards, in its order. */
export function otherVersions(catalog) {
  if (!versions.has(catalog)) versions.set(catalog, catalog.flatMap(c => VERSIONS.map((V, ver) => [V.of(c), ver])
    .filter(([more]) => more).map(([more, ver]) => ({ ...c, ...more, id: c.id + ver * VERSION, ver }))));
  return versions.get(catalog);
}
/** The catalogue's cards, each followed by its other versions. */
export const withVersions = catalog => catalog.flatMap(c => [c, ...otherVersions(catalog).filter(o => baseId(o.id) === c.id)]);
/** What the collection's grid shows: the catalogue's cards, and of the other versions only those the player has. */
export const inAlbum = (g, catalog) => withVersions(catalog).filter(c => !c.ver || copies(g, c.id));
/** id -> card, in any version. */
export function cardIndex(catalog) {
  const m = new Map([...catalog, ...otherVersions(catalog)].map(c => [c.id, c]));
  return id => m.get(id);
}
/** How many copies of the card `id` (in its version) the player has. */
export const copies = (g, id) => (id < VERSION ? g.coll : g.alt)?.[id] || 0;
/** What a duplicate of this card is worth. */
export const dustOf = c => RARITIES[c.rarity].dust * VERSIONS[c.ver || 0].dust;

/* ---- dust, one balance for each collection ---- */
// A duplicate gives dust of its own collection, that pays only for what is of that collection (its missing cards; one
// day its catalysts). g.dust = {collection: balance}. A card says which it is of in `set`; without it, of the first.
export const FIRST_SET = 1;
export const setOf = c => c.set || FIRST_SET;
export const dustIn = (g, set = FIRST_SET) => g.dust?.[set] || 0;
/** Add n (negative: spend) to a collection's dust, up to MAX_DUST. Returns how much it changed. */
export function addDust(g, n, set = FIRST_SET) {
  const was = dustIn(g, set);
  g.dust = { ...g.dust, [set]: Math.min(MAX_DUST, was + n) };
  return g.dust[set] - was;
}
/** The dust of a saved game: before the collections had each its own it was one number, all from the first. */
export function cleanDust(g) {
  const old = g.dust && typeof g.dust === 'object' ? g.dust : { [FIRST_SET]: g.dust };
  g.dust = Object.fromEntries(Object.entries(old).filter(([set, n]) => +set > 0 && Number.isFinite(n) && n > 0).map(([set, n]) => [set, Math.min(MAX_DUST, Math.floor(n))]));
}

/** Drop from g.alt (a backup's) what is not a count of a card in another version: with the catalogue, also the
 *  versions no card has. */
export function cleanAlt(g, catalog = null) {
  const real = catalog?.length ? new Set(otherVersions(catalog).map(c => c.id)) : null, alt = {};
  if (g.alt && typeof g.alt === 'object') for (const [k, n] of Object.entries(g.alt)) {
    const id = +k;
    if (Number.isInteger(id) && id > VERSION && baseId(id) && VERSIONS[verOf(id)] && Number.isInteger(n) && n > 0 && (!real || real.has(id))) alt[id] = n;
  }
  g.alt = alt;
}

// Statistics, each 0-5 (see tools/build-cards.mjs for how they are computed). Names are texts: 'stat.<id>'.
export const STATS = [{ id: 'cancer' }, { id: 'lungs' }, { id: 'heart' }, { id: 'repro' }, { id: 'addict' }];
export const STAT_MAX = 5;

// Pity: the PITY-th pack in a row without a Legendary card has one in its last slot (crafted cards do not count).
/** The next pack must hold a Legendary card. g.dry = packs opened since the last Legendary card. */
export const pityDue = g => (g.dry || 0) >= PITY - 1;
/** Count a pack just opened (its cards) towards the pity. */
export function countDry(g, cards) {
  g.dry = cards.some(c => c.rarity === LEGEND) ? 0 : (g.dry || 0) + 1;
}

/**
 * The pull rates per card slot, slots with the same rates grouped: [{from, to, odds: [[rarity, p, version], ...]}],
 * slot indexes from 0, rarities from the commonest, each followed by its other versions, only those that can come out.
 * Read from SLOTS.
 */
export function pullGroups() {
  const groups = [];
  SLOTS.forEach((slot, i) => {
    const key = JSON.stringify(slot), last = groups[groups.length - 1];
    if (last?.key === key) { last.to = i; return; }
    const odds = slot.odds.map(([r, q, v = 0]) => [r, q, v]), rest = 1 - odds.reduce((s, [, q]) => s + q, 0);
    const def = odds.find(([r, , v]) => r === slot.def && !v);
    if (def) def[1] += rest; else odds.push([slot.def, rest, 0]);
    groups.push({ key, from: i, to: i, odds: odds.filter(([, q]) => q > 1e-9).sort((a, b) => a[0] - b[0] || a[2] - b[2]) });
  });
  return groups.map(({ key, ...g }) => g);
}

/**
 * Drop the "new" marker from the cards obtained before today (which starts at DAY_START_HOUR).
 * g.seen = {cardId: time obtained in ms}; 0, from older saves, counts as long ago. Returns true if it changed.
 */
export function expireNew(g, now = Date.now()) {
  const cut = dayStart(dayOf(now));
  let changed = false;
  for (const id of Object.keys(g.seen || {})) if (g.seen[id] < cut) { delete g.seen[id]; changed = true; }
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

/** The rarity and the version drawn in a slot. */
function rollSlot(slot, rng) {
  let x = rng();
  for (const [r, p, v = 0] of slot.odds) {
    if (x < p) return [r, v];
    x -= p;
  }
  return [slot.def, 0];
}

/**
 * Draw one card per slot, then sort so the rarest is revealed last.
 * ensure: a rarity the pack must reach. It is drawn as any other first: only if no card is of that rarity or a better
 * one, in any version, the last card becomes one of that rarity, in the normal version.
 */
export function rollPack(catalog, rng = Math.random, { ensure = null } = {}) {
  const by = RARITIES.map((_, r) => catalog.filter(c => c.rarity === r));
  const drawn = SLOTS.map(slot => rollSlot(slot, rng));
  if (ensure !== null && !drawn.some(([r]) => r >= ensure)) drawn[drawn.length - 1] = [ensure, 0];
  return drawn.map(([r, ver]) => {
    const other = ver ? otherVersions(catalog).filter(c => c.rarity === r && c.ver === ver) : [];
    if (other.length) return other[Math.floor(rng() * other.length)];
    // An empty rarity falls back to the nearest lower one, then to any non-empty one.
    while (r > 0 && !by[r].length) r--;
    if (!by[r].length) r = by.findIndex(l => l.length);
    const pool = by[r];
    return pool[Math.floor(rng() * pool.length)];
  }).sort((a, b) => a.rarity - b.rarity || (a.ver || 0) - (b.ver || 0)); // reveal order: rarest last
}

/**
 * Add drawn cards to the collection, each version by itself. A copy beyond the first becomes dust.
 * Returns [{card, isNew, dust}] in the same order.
 */
export function addToCollection(g, cards) {
  return cards.map(card => {
    const had = copies(g, card.id);
    (card.ver ? g.alt ??= {} : g.coll)[card.id] = had + 1;
    const dust = had ? dustOf(card) : 0;
    if (dust) addDust(g, dust, setOf(card));
    return { card, isNew: !had, dust };
  });
}

/** Buy a missing card with the dust of its collection. Returns false if not possible (never another version: those come only from packs). */
export function craft(g, card) {
  if (card.ver) return false;
  const cost = craftCost(card.rarity);
  if (g.coll[card.id] || dustIn(g, setOf(card)) < cost) return false;
  addDust(g, -cost, setOf(card));
  g.coll[card.id] = 1;
  return true;
}

export const ownedCount = (g, catalog) => catalog.filter(c => g.coll[c.id]).length;
/** Whether the player has a card in version `ver`. */
export const hasVersion = (g, ver) => Object.keys(g?.alt || {}).some(id => verOf(+id) === ver && copies(g, id) > 0);
/** The rows of the dust table, [rarity, version]: the secret card has its own only once found. */
export const dustRows = g => [...RARITIES.flatMap((_, r) => r < EPIC ? [[r, 0]] : [[r, 0], [r, ALT]]), ...(hasVersion(g, SECRET) ? [[LEGEND, SECRET]] : [])];
/** How many different cards of version `ver` the player has. */
export const versionCount = (g, catalog, ver = ALT) => otherVersions(catalog).filter(c => c.ver === ver && copies(g, c.id)).length;
