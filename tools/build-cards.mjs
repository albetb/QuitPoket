// Builds data/sostanze.json from the sheet data/sostanze.tsv.
//   node tools/build-cards.mjs          (or: npm run cards)
//
// Levels 0-6 per statistic (rules in README.md, "Come si calcolano le statistiche"):
//   cancer: FDA CA only 1 · IARC 2B 2 · 2A 3 · 1 4 · +1 CLP Carc 1A/1B · +1 FDA abbreviated list
//   lungs:  FDA RT 3 + inal (0-2) + abbreviated list; without FDA RT: 0 (inal is acute toxicity, not lung damage)
//   heart:  FDA CT 3 + abbreviated list
//   repro:  FDA RDT 3 + CLP Repr (1A +2, 1B +1) + abbreviated list; without FDA RDT: 1A/1B 2, cat. 2 1
//   addict: FDA AD 3 + abbreviated list
//   column "valori" overrides a level: "heart=~4" is an estimate (striped bar), "addict=6" a fixed value.
// Rarity: cards ranked by total score; top 5 R5, next 20 R4, then 28 R3, 29 R2, 29 R1.
// Column "rarita" (1-5) forces a card's rarity; quotas still hold.

import fs from 'node:fs';

const SRC = 'data/sostanze.tsv', OUT = 'data/sostanze.json';
const QUOTA = [29, 29, 28, 20, 5]; // R1..R5
const STATS = ['cancer', 'lungs', 'heart', 'repro', 'addict'];
const FDA_URL = 'https://www.fda.gov/tobacco-products/tobacco-products-ingredients-components/harmful-and-potentially-harmful-constituents-hphcs';
const CLP_URL = 'https://echa.europa.eu/information-on-chemicals/annex-vi-to-clp';
const IARC_URL = 'https://monographs.iarc.who.int/agents-classified-by-the-iarc/';

const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** 'C2H4O' -> 'C₂H₄O', '210Po' -> '²¹⁰Po' */
const pretty = f => f.replace(/^\d+/, m => [...m].map(d => SUP[d]).join('')).replace(/\d/g, d => SUB[d]);

const lines = fs.readFileSync(SRC, 'utf8').replace(/^﻿/, '').trim().split(/\r?\n/);
const head = lines.shift().split('\t');
const rows = lines.map(l => Object.fromEntries(l.split('\t').map((v, i) => [head[i], v.trim()])));

const clamp = v => Math.max(0, Math.min(6, v));

function levels(r) {
  const fda = new Set(r.fda.split(/\s+/).filter(Boolean));
  const rid = r.ridotta === 'si' ? 1 : 0;
  const inal = +r.inal || 0;
  const iarcBase = { '1': 4, '2A': 3, '2B': 2 }[r.iarc] || (fda.has('CA') ? 1 : 0);
  const why = {};
  const s = {};

  s.cancer = iarcBase ? iarcBase + (['1A', '1B'].includes(r.carc) ? 1 : 0) + rid : 0;
  why.cancer = [fda.has('CA') && 'FDA', r.iarc !== '-' && `IARC ${r.iarc}`, ['1A', '1B'].includes(r.carc) && `CLP ${r.carc}`].filter(Boolean);

  s.lungs = fda.has('RT') ? 3 + inal + rid : 0;
  why.lungs = [fda.has('RT') && 'FDA', fda.has('RT') && inal && 'CLP inalazione'].filter(Boolean);

  s.heart = fda.has('CT') ? 3 + rid : 0;
  why.heart = [fda.has('CT') && 'FDA'].filter(Boolean);

  const rb = { '1A': 2, '1B': 1 }[r.repr] || 0;
  s.repro = fda.has('RDT') ? 3 + rb + rid : (rb ? 2 : r.repr === '2' ? 1 : 0);
  why.repro = [fda.has('RDT') && 'FDA', r.repr !== '-' && `CLP Repr ${r.repr}`].filter(Boolean);

  s.addict = fda.has('AD') ? 3 + rid : 0;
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
    id: +r.n, name: r.nome, full: r.nome_completo, fda: r.nome_fda, formula: pretty(r.formula),
    stats, est, why, iarc: r.iarc === '-' ? null : r.iarc,
    cas: r.cas, desc: r.descrizione, where: r.dove, note: r.note || undefined,
    sources: [
      { name: 'FDA, elenco HPHC', url: FDA_URL },
      ...(r.iarc !== '-' ? [{ name: 'IARC, classificazioni', url: IARC_URL }] : []),
      ...(r.carc !== '-' || r.repr !== '-' || +r.inal ? [{ name: 'ECHA, CLP Allegato VI', url: CLP_URL }] : []),
    ],
    _score: total, _max: max, _rid: r.ridotta === 'si', _force: r.rarita ? +r.rarita - 1 : null,
  };
});

// ---- rarity by ranking, with manual overrides ----
const left = [...QUOTA];
for (const c of cards) if (c._force !== null) { c.rarity = c._force; left[c._force]--; }
if (left.some(n => n < 0)) throw new Error('Troppe rarità forzate per una quota');
const free = cards.filter(c => c._force === null)
  .sort((a, b) => b._score - a._score || b._max - a._max || b._rid - a._rid || a.id - b.id);
let i = 0;
for (let r = 4; r >= 0; r--) for (let k = 0; k < left[r]; k++) free[i++].rarity = r;

// 2D structures (tools/fetch-molecules.mjs), merged here so the app loads one file.
const MOL = JSON.parse(fs.readFileSync(new URL('../data/molecole.json', import.meta.url), 'utf8'));
const missing = cards.filter(c => !MOL[c.id]).map(c => c.id);
if (missing.length) console.warn('Senza struttura (npm run molecole):', missing.join(', '));
const PUBCHEM = cid => ({ name: 'PubChem, struttura', url: `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}` });
const out = cards.map(({ _score, _max, _rid, _force, ...c }) => ({
  ...c, sources: [...c.sources, ...(MOL[c.id]?.cid ? [PUBCHEM(MOL[c.id].cid)] : [])], score: _score, mol: MOL[c.id],
}));
// One card per line: readable diffs without spreading the coordinates over thousands of lines.
fs.writeFileSync(OUT, '[\n' + out.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');

// ---- report ----
const names = ['R1', 'R2', 'R3', 'R4', 'R5'];
for (let r = 4; r >= 0; r--) {
  const l = out.filter(c => c.rarity === r).sort((a, b) => b.score - a.score);
  const sc = l.map(c => c.score);
  console.log(`${names[r]} (${l.length}) punteggio ${Math.min(...sc)}-${Math.max(...sc)}, media ${(sc.reduce((a, b) => a + b, 0) / l.length).toFixed(1)}`);
  if (r >= 3) console.log('   ' + l.map(c => `${c.name} ${c.score}`).join(', '));
}
console.log(`Scritto ${OUT}: ${out.length} carte`);
