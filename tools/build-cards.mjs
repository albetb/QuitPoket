// Builds data/sostanze.json from the sheet data/sostanze.tsv.
//   node tools/build-cards.mjs          (or: npm run cards)
//
// Levels 0-5 per statistic (rules in README.md, "Come si calcolano le statistiche"):
//   cancer: FDA CA only 0 · IARC 2B 1 · 2A 2 · 1 3 · +1 CLP Carc 1A/1B · +1 FDA abbreviated list; at least 1
//   lungs:  FDA RT 2 + inal (0-2) + abbreviated list; without FDA RT: 0 (inal is acute toxicity, not lung damage)
//   heart:  FDA CT 2 + abbreviated list
//   repro:  FDA RDT 2 + CLP Repr (1A +2, 1B +1) + abbreviated list; without FDA RDT: any CLP Repr 1
//   addict: FDA AD 2 + abbreviated list
//   column "valori" overrides a level: "heart=~3" is an estimate (striped bar), "addict=5" a fixed value.
// Rarity: cards ranked by total score and split by the shares of the first set (111 cards: top 5 R5, next 20 R4,
// then 28 R3, 29 R2, 29 R1); with another number of cards the quotas scale (quotas()).
// Ties: more points outside cancer first (cancer is the most common statistic, so the weakest), then highest value.
// Column "rarita" (1-5) forces a card's rarity; quotas still hold.
// Column "famiglia": the chemical family's id (e.g. aldehydes); its name is a text of the interface ('family.<id>').
//
// Translations: for every data/sostanze.<lang>.tsv (columns n, nome, nome_completo, descrizione, dove, note) it also
// writes data/sostanze.<lang>.json with only those texts; the app lays them over the Italian catalogue.
// Source names are texts of the interface ('source.<id>' in locales/), here only their id.

import fs from 'node:fs';

const SRC = 'data/sostanze.tsv', OUT = 'data/sostanze.json';
const SHARE = [29, 29, 28, 20, 5]; // R1..R5, out of the 111 cards of the first set
const STATS = ['cancer', 'lungs', 'heart', 'repro', 'addict'];
const FDA_URL = 'https://www.fda.gov/tobacco-products/tobacco-products-ingredients-components/harmful-and-potentially-harmful-constituents-hphcs';
const CLP_URL = 'https://echa.europa.eu/information-on-chemicals/annex-vi-to-clp';
const IARC_URL = 'https://monographs.iarc.who.int/agents-classified-by-the-iarc/';

const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** 'C2H4O' -> 'C₂H₄O', '210Po' -> '²¹⁰Po' */
const pretty = f => f.replace(/^\d+/, m => [...m].map(d => SUP[d]).join('')).replace(/\d/g, d => SUB[d]);

/** Rows of a TSV sheet as objects keyed by the header. */
function readTSV(file) {
  const lines = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const head = lines.shift().split('\t').map(h => h.trim());
  return lines.map(l => Object.fromEntries(l.split('\t').map((v, i) => [head[i], v.trim()])));
}
const rows = readTSV(SRC);
for (const r of rows) if (!/^[a-z_]+$/.test(r.famiglia || '')) throw new Error(`Famiglia mancante o non valida: ${r.n} ${r.nome}`);

/** Cards per rarity for n cards: SHARE scaled, the cards left by rounding down go to the largest remainders. */
function quotas(n) {
  const tot = SHARE.reduce((a, b) => a + b, 0);
  const q = SHARE.map(s => Math.floor(s * n / tot));
  const rest = SHARE.map((s, r) => [s * n % tot, r]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, over = n - q.reduce((a, b) => a + b, 0); k < over; k++) q[rest[k][1]]++;
  return q;
}

const clamp = v => Math.max(0, Math.min(5, v));

function levels(r) {
  const fda = new Set(r.fda.split(/\s+/).filter(Boolean));
  const rid = r.ridotta === 'si' ? 1 : 0;
  const inal = +r.inal || 0;
  const iarcBase = { '1': 3, '2A': 2, '2B': 1 }[r.iarc] ?? (fda.has('CA') ? 0 : null);
  const why = {};
  const s = {};

  s.cancer = iarcBase === null ? 0 : Math.max(1, iarcBase + (['1A', '1B'].includes(r.carc) ? 1 : 0) + rid);
  why.cancer = [fda.has('CA') && 'FDA', r.iarc !== '-' && `IARC ${r.iarc}`, ['1A', '1B'].includes(r.carc) && `CLP ${r.carc}`].filter(Boolean);

  s.lungs = fda.has('RT') ? 2 + inal + rid : 0;
  why.lungs = [fda.has('RT') && 'FDA', fda.has('RT') && inal && 'CLP inalazione'].filter(Boolean);

  s.heart = fda.has('CT') ? 2 + rid : 0;
  why.heart = [fda.has('CT') && 'FDA'].filter(Boolean);

  const rb = { '1A': 2, '1B': 1 }[r.repr] || 0;
  s.repro = fda.has('RDT') ? 2 + rb + rid : (r.repr !== '-' ? 1 : 0);
  why.repro = [fda.has('RDT') && 'FDA', r.repr !== '-' && `CLP Repr ${r.repr}`].filter(Boolean);

  s.addict = fda.has('AD') ? 2 + rid : 0;
  why.addict = [fda.has('AD') && 'FDA'].filter(Boolean);

  for (const k of STATS) {
    s[k] = clamp(s[k]);
    if (s[k] && rid) why[k].push('lista ridotta FDA');
  }
  const est = [];
  for (const part of (r.valori || '').split(';').filter(Boolean)) {
    const [k, v] = part.split('=');
    if (!STATS.includes(k)) throw new Error(`Riga ${r.n}: statistica sconosciuta "${k}"`);
    const isEst = v.startsWith('~');
    s[k] = clamp(+v.replace('~', ''));
    if (isEst) { est.push(k); why[k] = ['stima']; } else why[k] = ['valore fissato'];
  }
  return { stats: s, est, why };
}

const cards = rows.map(r => {
  const { stats, est, why } = levels(r);
  const total = STATS.reduce((n, k) => n + stats[k], 0);
  const max = Math.max(...STATS.map(k => stats[k]));
  return {
    id: +r.n, name: r.nome, full: r.nome_completo, fda: r.nome_fda, formula: pretty(r.formula), family: r.famiglia,
    stats, est, why, iarc: r.iarc === '-' ? null : r.iarc,
    cas: r.cas, desc: r.descrizione, where: r.dove, note: r.note || undefined,
    sources: [
      ...(r.fda ? [{ id: 'fda', url: FDA_URL }] : []), // empty column: not on the FDA list
      ...(r.iarc !== '-' ? [{ id: 'iarc', url: IARC_URL }] : []),
      ...(r.carc !== '-' || r.repr !== '-' || +r.inal ? [{ id: 'clp', url: CLP_URL }] : []),
    ],
    _score: total, _other: total - stats.cancer, _max: max, _rid: r.ridotta === 'si', _force: r.rarita ? +r.rarita - 1 : null,
  };
});

// ---- rarity by ranking, with manual overrides ----
const left = quotas(cards.length);
for (const c of cards) if (c._force !== null) { c.rarity = c._force; left[c._force]--; }
if (left.some(n => n < 0)) throw new Error('Troppe rarità forzate per una quota');
const free = cards.filter(c => c._force === null)
  .sort((a, b) => b._score - a._score || b._other - a._other || b._max - a._max || b._rid - a._rid || a.id - b.id);
let i = 0;
for (let r = 4; r >= 0; r--) for (let k = 0; k < left[r]; k++) free[i++].rarity = r;

// 2D structures (tools/fetch-molecules.mjs), merged here so the app loads one file.
const MOL = JSON.parse(fs.readFileSync(new URL('../data/molecole.json', import.meta.url), 'utf8'));
const missing = cards.filter(c => !MOL[c.id]).map(c => c.id);
if (missing.length) console.warn('Senza struttura (npm run molecole):', missing.join(', '));
const PUBCHEM = cid => ({ id: 'pubchem', url: `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}` });
const out = cards.map(({ _score, _other, _max, _rid, _force, ...c }) => ({
  ...c, sources: [...c.sources, ...(MOL[c.id]?.cid ? [PUBCHEM(MOL[c.id].cid)] : [])], score: _score, mol: MOL[c.id],
}));
// One card per line: readable diffs without spreading the coordinates over thousands of lines.
fs.writeFileSync(OUT, '[\n' + out.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');

// ---- report ----
const names = ['R1', 'R2', 'R3', 'R4', 'R5'];
for (let r = 4; r >= 0; r--) {
  const l = out.filter(c => c.rarity === r).sort((a, b) => b.score - a.score);
  if (!l.length) continue; // a very small sheet
  const sc = l.map(c => c.score);
  console.log(`${names[r]} (${l.length}) punteggio ${Math.min(...sc)}-${Math.max(...sc)}, media ${(sc.reduce((a, b) => a + b, 0) / l.length).toFixed(1)}`);
  if (r >= 3) console.log('   ' + l.map(c => `${c.name} ${c.score}`).join(', '));
}
console.log(`Scritto ${OUT}: ${out.length} carte`);

// ---- translations of the card texts ----
// A cell left empty or still equal to the Italian is not written: the app shows the Italian.
const TEXT = { nome: 'name', nome_completo: 'full', descrizione: 'desc', dove: 'where', note: 'note' };
const byId = Object.fromEntries(rows.map(r => [r.n, r]));
for (const f of fs.readdirSync('data')) {
  const m = f.match(/^sostanze\.([a-z]{2,3}(?:-[A-Z]{2})?)\.tsv$/);
  if (!m) continue;
  const texts = {};
  let cells = 0;
  for (const r of readTSV('data/' + f)) {
    const it = byId[r.n];
    if (!it) { console.warn(`${f}: riga ${r.n} non esiste nel foglio italiano`); continue; }
    for (const [col, field] of Object.entries(TEXT)) {
      if (!r[col] || r[col] === it[col]) continue;
      (texts[r.n] ||= {})[field] = r[col];
      cells++;
    }
  }
  const outT = `data/sostanze.${m[1]}.json`;
  fs.writeFileSync(outT, '{\n' + Object.entries(texts).map(([id, v]) => JSON.stringify(id) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
  console.log(`Scritto ${outT}: ${cells} testi tradotti`);
}
