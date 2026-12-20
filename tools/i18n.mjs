// Translations: check, count, start a new language.
//   node tools/i18n.mjs              (npm run i18n)   how much text there is, and a check of every language
//   node tools/i18n.mjs nuova en     (npm run i18n -- nuova en)   prepares locales/en.js and data/sostanze.en.tsv
//
// Checks: every key used in the code exists in locales/it.js; every other language has the same keys, the same
// {placeholders} and the same plural shape. Texts still equal to the Italian are reported, not errors.

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const rel = p => new URL(p, root);
const read = p => fs.readFileSync(rel(p), 'utf8');

export const loadLocale = async l => (await import(rel(`locales/${l}.js`).href)).default;
export const locales = () => fs.readdirSync(rel('locales')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));

const forms = v => typeof v === 'string' ? [v] : Object.values(v);
const holes = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
/** Words a translator has to write: no HTML tags, no placeholders, only tokens with a letter. */
const plain = s => s.replace(/<[^>]+>/g, ' ').replace(/\{\w+\}/g, ' ');
const words = s => plain(s).split(/\s+/).filter(w => /\p{L}/u.test(w)).length;
const chars = s => plain(s).replace(/\s+/g, ' ').trim().length;

/** Every key-like string literal in the code and every data-i18n key in index.html. */
function usedKeys(it) {
  const spaces = new Set(Object.keys(it).map(k => k.split('.')[0]));
  const used = new Set(), prefixes = new Set();
  const files = ['index.html', ...['js', 'js/ui'].flatMap(d => fs.readdirSync(rel(d)).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`))];
  for (const f of files) {
    const src = read(f);
    for (const m of src.matchAll(/['"`]([a-z]+(?:\.[\w]+)*\.?)['"`]/g)) {
      const k = m[1];
      if (!spaces.has(k.split('.')[0]) || !k.includes('.')) continue;
      (k.endsWith('.') ? prefixes : used).add(k);
    }
    if (f !== 'index.html') continue;
    for (const m of src.matchAll(/data-i18n(?:-html)?="([\w.]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const p of m[1].split(';')) used.add(p.split(':')[1].trim());
  }
  return { used, prefixes };
}

/** Problems with the texts: [{lang, msg}]. errors stop the tests, notes are only printed. */
export async function check() {
  const it = await loadLocale('it');
  const errors = [], notes = [];
  const { used, prefixes } = usedKeys(it);
  for (const k of used) if (!(k in it)) errors.push(`it: chiave usata nel codice ma assente: ${k}`);
  for (const k of Object.keys(it)) {
    if (!used.has(k) && ![...prefixes].some(p => k.startsWith(p))) notes.push(`it: chiave mai usata: ${k}`);
  }
  for (const l of locales().filter(l => l !== 'it')) {
    const d = await loadLocale(l);
    let same = 0;
    for (const [k, v] of Object.entries(it)) {
      if (!(k in d)) { errors.push(`${l}: manca ${k}`); continue; }
      const w = d[k];
      if ((typeof v === 'string') !== (typeof w === 'string')) { errors.push(`${l}: ${k} deve essere ${typeof v === 'string' ? 'un testo' : 'un plurale { one, other }'}`); continue; }
      if (typeof w === 'object' && !('other' in w)) errors.push(`${l}: ${k} senza la forma "other"`);
      const want = holes(forms(v).join(' '));
      for (const f of forms(w)) if (holes(f) && holes(f) !== want && !want.includes(holes(f))) errors.push(`${l}: ${k} ha segnaposti diversi: ${f}`);
      if (JSON.stringify(v) === JSON.stringify(w)) same++;
    }
    for (const k of Object.keys(d)) if (!(k in it)) notes.push(`${l}: chiave in più (non esiste in italiano): ${k}`);
    if (same) notes.push(`${l}: ${same} testi ancora uguali all'italiano`);
  }
  return { errors, notes };
}

/** How much text there is to translate: interface and cards. */
export async function count() {
  const it = await loadLocale('it');
  const ui = Object.values(it).flatMap(forms);
  const rows = readTSV('data/sostanze.tsv');
  const cols = { nome: 'nomi', nome_completo: 'nomi completi', descrizione: 'descrizioni', dove: '"dove si trova"', note: 'note' };
  const card = Object.fromEntries(Object.keys(cols).map(c => {
    // A full name equal to the short one needs no work of its own.
    const vals = rows.map(r => c === 'nome_completo' && r.nome_completo === r.nome ? '' : r[c]).filter(Boolean);
    return [c, { label: cols[c], n: vals.length, words: vals.reduce((s, v) => s + words(v), 0), chars: vals.reduce((s, v) => s + chars(v), 0) }];
  }));
  return {
    ui: { keys: Object.keys(it).length, strings: ui.length, words: ui.reduce((s, v) => s + words(v), 0), chars: ui.reduce((s, v) => s + chars(v), 0) },
    card,
  };
}

function readTSV(file) {
  const lines = read(file).replace(/^﻿/, '').trim().split(/\r?\n/);
  const head = lines.shift().split('\t').map(h => h.trim());
  return lines.map(l => Object.fromEntries(l.split('\t').map((v, i) => [head[i], v.trim()])));
}

function newLanguage(l) {
  if (!/^[a-z]{2,3}(-[A-Z]{2})?$/.test(l)) throw new Error(`Codice lingua non valido: "${l}" (es. en, de, pt-BR)`);
  const js = `locales/${l}.js`, tsv = `data/sostanze.${l}.tsv`;
  if (fs.existsSync(rel(js)) || fs.existsSync(rel(tsv))) throw new Error(`${js} o ${tsv} esiste già`);
  fs.writeFileSync(rel(js), read('locales/it.js').replace(/^\/\/ Testi dell'interfaccia in italiano.*$/m, `// Testi dell'interfaccia: lingua "${l}". Partito come copia dell'italiano: traduci i valori, non le chiavi.`));
  const cols = ['n', 'nome', 'nome_completo', 'descrizione', 'dove', 'note'];
  fs.writeFileSync(rel(tsv), [cols.join('\t'), ...readTSV('data/sostanze.tsv').map(r => cols.map(c => r[c] || '').join('\t'))].join('\n') + '\n');
  console.log(`Creati ${js} e ${tsv} (copie dell'italiano da tradurre).
Poi:
  1. js/i18n.js: aggiungi la lingua a LANGS, es. ${l}: 'English'
  2. npm run cards   (scrive data/sostanze.${l}.json dalle celle tradotte)
  3. sw.js: aggiungi '${js}' e 'data/sostanze.${l}.json' ad APP e cambia il nome di CACHE
  4. npm run i18n    (controlla chiavi e segnaposti) e npm test`);
}

async function main() {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'nuova') return newLanguage(arg || '');
  const c = await count();
  const n = v => v.toLocaleString('it-IT');
  const card = Object.values(c.card);
  const tot = { words: c.ui.words + card.reduce((s, x) => s + x.words, 0), chars: c.ui.chars + card.reduce((s, x) => s + x.chars, 0) };
  console.log('Testo da tradurre (sorgente italiana)\n');
  console.log(`Interfaccia  locales/it.js       ${n(c.ui.keys)} chiavi, ${n(c.ui.strings)} testi   ${n(c.ui.words).padStart(6)} parole  ${n(c.ui.chars).padStart(7)} caratteri`);
  for (const x of card) console.log(`Carte        ${x.label.padEnd(20)}${(n(x.n) + ' testi').padStart(18)}   ${n(x.words).padStart(6)} parole  ${n(x.chars).padStart(7)} caratteri`);
  console.log(`${'Totale'.padEnd(52)}${n(tot.words).padStart(6)} parole  ${n(tot.chars).padStart(7)} caratteri`);
  console.log(`\nLingue: ${locales().join(', ')}`);
  const { errors, notes } = await check();
  for (const m of notes) console.log('  nota: ' + m);
  for (const m of errors) console.log('  ERRORE: ' + m);
  if (errors.length) process.exitCode = 1;
  else console.log('Controllo superato.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e.message); process.exitCode = 1; });
