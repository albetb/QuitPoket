// Builds data/sostanze.json from the sheet data/sostanze.tsv.
//   node tools/build-cards.mjs          (or: npm run cards)
//
// Levels 0-5 per statistic (rules in README.md, "Come si calcolano le statistiche"):
//   cancer: FDA CA only 0 · IARC 2B 1 · 2A 2 · 1 3 · +1 CLP Carc 1A/1B · +1 if the potency is at least 1; at least 1
//   lungs:  FDA RT 2 + inal (0-2) + 1 if OEHHA marks the respiratory tract; without FDA RT: 0 (inal is acute
//           toxicity, not lung damage)
//   heart:  FDA CT 2 + 1 if OEHHA marks the heart and blood vessels
//   repro:  FDA RDT 2 + CLP Repr (1A +2, 1B +1) + 1 if OEHHA marks reproduction or development; without FDA RDT:
//           any CLP Repr 1
//   addict: FDA AD 2
// The OEHHA bonus, like the FDA categories, only adds to a value the FDA gives: a statistic the FDA does not
// classify stays 0 (see README).
//   column "valori" sets a level by hand: "heart=~3" is an estimate (striped bar), "addict=5" a fixed value. Every
//   value by hand needs its reason in "motivo" and a link in "fonte", with the same key, or the build stops; the
//   official classifications stay in `why` all the same, and the value the rule would give goes to `man`.
// Rarity: the strength of a statistic is its value times the share of the set it beats (a value that is rare in the
// set is worth more); the card's score is the root of the sum of the squares of the five strengths, so that the
// strongest statistics weigh more (in a battle a card wins above all with its best one). Cards are ranked by score
// and split by the shares of the first set (111 cards: top 8 R5, then 15 R4, 25 R3, 31 R2, 32 R1); with another
// number of cards the quotas scale (quotas()). Ties: the card's number, so that identical cards stay together.
// Column "rarita" (1-5) forces a card's rarity; quotas still hold.
// Column "famiglia": the chemical family's id (e.g. aldehydes); its name is a text of the interface ('family.<id>').
//
// Translations: for every data/sostanze.<lang>.tsv (columns n, nome, nome_completo, descrizione, dove, note, motivo)
// it also writes data/sostanze.<lang>.json with only those texts; the app lays them over the Italian catalogue.
// Source names are texts of the interface ('source.<id>' in locales/), here only their id.

import fs from 'node:fs';

const SRC = 'data/sostanze.tsv', OUT = 'data/sostanze.json';
const SHARE = [32, 31, 25, 15, 8]; // R1..R5, out of the 111 cards of the first set
const STATS = ['cancer', 'lungs', 'heart', 'repro', 'addict'];
const FDA_URL = 'https://www.fda.gov/tobacco-products/tobacco-products-ingredients-components/harmful-and-potentially-harmful-constituents-hphcs';
const CLP_URL = 'https://echa.europa.eu/information-on-chemicals/annex-vi-to-clp';
const IARC_URL = 'https://monographs.iarc.who.int/agents-classified-by-the-iarc/';
// Where a potency comes from (column "pot_fonte"), and the organs of the OEHHA tables (column "organi"):
// see fonti/oehha.tsv, read from the two tables of the Office of Environmental Health Hazard Assessment.
const POT_URL = {
  oehha: 'https://ww2.arb.ca.gov/sites/default/files/classic/toxics/healthval/contable09252025.pdf',
  prop65: 'https://www.law.cornell.edu/regulations/california/27-CCR-25705',
  jecfa: 'https://inchem.org/documents/jecfa/jecmono/v1002je01.pdf',
};
const OEHHA_URL = 'https://ww2.arb.ca.gov/sites/default/files/classic/toxics/healthval/totables07182025.pdf';
const ORGAN = { lungs: 'resp', heart: 'cardio', repro: 'repro' };   // the organ each statistic looks for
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

/** The values of a column written as "stat=value;stat=value" (valori, motivo, fonte).
 *  Only a ";" before another "key=" separates: a reason written by hand can hold one. */
function parts(r, col) {
  const out = {};
  for (const part of (r[col] || '').split(/;(?=\s*[a-z]+=)/).filter(Boolean)) {
    const i = part.indexOf('=');
    if (i < 0) throw new Error(`Riga ${r.n}: in "${col}" manca il segno = in "${part}"`);
    out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

function levels(r) {
  const fda = new Set(r.fda.split(/\s+/).filter(Boolean));
  const inal = +r.inal || 0;
  const pot = +r.potenza || 0;                                  // cancer potency, (mg/kg a day)⁻¹
  const organs = new Set((r.organi || '').split(',').filter(Boolean));
  const iarcBase = { '1': 3, '2A': 2, '2B': 1 }[r.iarc] ?? (fda.has('CA') ? 0 : null);
  const why = {};
  const s = {};

  s.cancer = iarcBase === null ? 0 : Math.max(1, iarcBase + (['1A', '1B'].includes(r.carc) ? 1 : 0) + (pot >= 1 ? 1 : 0));
  why.cancer = [fda.has('CA') && 'FDA', r.iarc !== '-' && `IARC ${r.iarc}`, ['1A', '1B'].includes(r.carc) && `CLP ${r.carc}`,
    iarcBase !== null && pot >= 1 && `potenza ${r.potenza}`].filter(Boolean);

  s.lungs = fda.has('RT') ? 2 + inal + (organs.has('resp') ? 1 : 0) : 0;
  why.lungs = [fda.has('RT') && 'FDA', fda.has('RT') && inal && 'CLP inalazione'].filter(Boolean);

  s.heart = fda.has('CT') ? 2 + (organs.has('cardio') ? 1 : 0) : 0;
  why.heart = [fda.has('CT') && 'FDA'].filter(Boolean);

  const rb = { '1A': 2, '1B': 1 }[r.repr] || 0;
  s.repro = fda.has('RDT') ? 2 + rb + (organs.has('repro') ? 1 : 0) : (r.repr !== '-' ? 1 : 0);
  why.repro = [fda.has('RDT') && 'FDA', r.repr !== '-' && `CLP Repr ${r.repr}`].filter(Boolean);

  s.addict = fda.has('AD') ? 2 : 0;
  why.addict = [fda.has('AD') && 'FDA'].filter(Boolean);

  for (const k of STATS) {
    s[k] = clamp(s[k]);
    // The OEHHA organ only counts where the FDA gives the statistic a value.
    if (s[k] && ORGAN[k] && organs.has(ORGAN[k])) why[k].push(`OEHHA ${ORGAN[k]}`);
  }
  // ---- values set by hand: the rule's value, the reason and the source stay with the card ----
  const vals = parts(r, 'valori'), motivo = parts(r, 'motivo'), fonte = parts(r, 'fonte');
  const est = [], man = {};
  for (const [k, v] of Object.entries(vals)) {
    if (!STATS.includes(k)) throw new Error(`Riga ${r.n}: statistica sconosciuta "${k}"`);
    if (!motivo[k] || !fonte[k]) throw new Error(`Riga ${r.n} ${r.nome}: il valore a mano "${k}" non ha motivo o fonte`);
    const isEst = v.startsWith('~');
    man[k] = { rule: s[k], why: motivo[k], url: fonte[k] };
    s[k] = clamp(+v.replace('~', ''));
    if (isEst) { est.push(k); why[k] = [...why[k], 'stima']; } else why[k] = [...why[k], 'valore fissato'];
  }
  // A potency estimated by us (pot_fonte "jecfa") also needs a reason and a source, under the key "potenza".
  if (r.pot_fonte === 'jecfa' && (!motivo.potenza || !fonte.potenza)) throw new Error(`Riga ${r.n} ${r.nome}: la potenza stimata non ha motivo o fonte`);
  for (const k of Object.keys({ ...motivo, ...fonte })) {
    if (k !== 'potenza' && !vals[k]) throw new Error(`Riga ${r.n} ${r.nome}: motivo o fonte per "${k}", che non è un valore a mano`);
    if (k === 'potenza' && r.pot_fonte !== 'jecfa') throw new Error(`Riga ${r.n} ${r.nome}: motivo o fonte della potenza, che non è una stima nostra`);
  }
  if (r.potenza && !POT_URL[r.pot_fonte]) throw new Error(`Riga ${r.n} ${r.nome}: potenza senza "pot_fonte" (${Object.keys(POT_URL).join(', ')})`);
  if (r.pot_fonte === 'jecfa') man.potenza = { rule: null, why: motivo.potenza, url: fonte.potenza };
  for (const o of organs) if (!Object.values(ORGAN).includes(o)) throw new Error(`Riga ${r.n} ${r.nome}: organo sconosciuto "${o}"`);
  return { stats: s, est, why, man };
}

const cards = rows.map(r => {
  const { stats, est, why, man } = levels(r);
  return {
    id: +r.n, name: r.nome, full: r.nome_completo, fda: r.nome_fda, formula: pretty(r.formula), family: r.famiglia,
    stats, est, why, iarc: r.iarc === '-' ? null : r.iarc,
    ...(Object.keys(man).length ? { man } : {}),
    ...(r.potenza ? { pot: +r.potenza, potSrc: r.pot_fonte } : {}),
    cas: r.cas, desc: r.descrizione, where: r.dove, note: r.note || undefined,
    sources: [
      ...(r.fda ? [{ id: 'fda', url: FDA_URL }] : []), // empty column: not on the FDA list
      ...(r.iarc !== '-' ? [{ id: 'iarc', url: IARC_URL }] : []),
      ...(r.carc !== '-' || r.repr !== '-' || +r.inal ? [{ id: 'clp', url: CLP_URL }] : []),
      ...(r.organi ? [{ id: 'oehha', url: OEHHA_URL }] : []),
      ...(r.potenza ? [{ id: r.pot_fonte, url: POT_URL[r.pot_fonte] }] : []),
    ],
    _force: r.rarita ? +r.rarita - 1 : null,
  };
});

// ---- score: value × the share of the set that value beats, the root of the sum of the squares ----
// A statistic that is rare in the set is worth more, and the strongest ones weigh more: in a battle a card wins
// above all with its best statistic.
const share = {};
for (const k of STATS) {
  share[k] = {};
  for (let v = 0; v <= 5; v++) share[k][v] = cards.filter(c => c.stats[k] < v).length / cards.length;
}
for (const c of cards) {
  c._raw = Math.sqrt(STATS.reduce((n, k) => n + (c.stats[k] * share[k][c.stats[k]]) ** 2, 0));
  c.score = +c._raw.toFixed(2);               // what the app shows; the ranking below uses the exact value
}

// ---- rarity by ranking, with manual overrides ----
// Ties are broken by the card's number alone, so that two identical cards stay next to each other.
const left = quotas(cards.length);
for (const c of cards) if (c._force !== null) { c.rarity = c._force; left[c._force]--; }
if (left.some(n => n < 0)) throw new Error('Troppe rarità forzate per una quota');
const free = cards.filter(c => c._force === null).sort((a, b) => b._raw - a._raw || a.id - b.id);
let i = 0;
for (let r = 4; r >= 0; r--) for (let k = 0; k < left[r]; k++) free[i++].rarity = r;
// 2D structures (tools/fetch-molecules.mjs), merged here so the app loads one file.
const MOL = JSON.parse(fs.readFileSync(new URL('../data/molecole.json', import.meta.url), 'utf8'));
const missing = cards.filter(c => !MOL[c.id]).map(c => c.id);
if (missing.length) console.warn('Senza struttura (npm run molecole):', missing.join(', '));
const PUBCHEM = cid => ({ id: 'pubchem', url: `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}` });
const out = cards.map(({ _raw, _force, ...c }) => ({
  ...c, mol: MOL[c.id],
  // One line per source, even when two rules point at the same document (the OEHHA tables).
  sources: [...new Map([...c.sources, ...(MOL[c.id]?.cid ? [PUBCHEM(MOL[c.id].cid)] : [])].map(s => [s.id, s])).values()],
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
const MAN_TEXT = 'motivo';   // the reason for a value set by hand, by statistic: it travels with the rule's value and the link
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
    // The reason for a value set by hand: the translated text, with the rule's value and the link of the Italian
    // sheet (the app lays the whole `man` over the card, so it must carry them all).
    const man = cards.find(c => c.id === +r.n)?.man, tr = parts(r, MAN_TEXT);
    const done = Object.entries(tr).filter(([k, v]) => man?.[k] && v && v !== parts(it, MAN_TEXT)[k]);
    if (done.length) {
      (texts[r.n] ||= {}).man = { ...man, ...Object.fromEntries(done.map(([k, v]) => [k, { ...man[k], why: v }])) };
      cells += done.length;
    }
    for (const k of Object.keys(man || {})) if (!tr[k]) console.warn(`${f}: riga ${r.n} ${it.nome}, manca il motivo tradotto di "${k}"`);
  }
  const outT = `data/sostanze.${m[1]}.json`;
  fs.writeFileSync(outT, '{\n' + Object.entries(texts).map(([id, v]) => JSON.stringify(id) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
  console.log(`Scritto ${outT}: ${cells} testi tradotti`);
}
