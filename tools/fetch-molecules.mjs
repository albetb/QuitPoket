// Downloads the 2D structure of every substance from PubChem (by CAS number) and writes data/molecole.json.
// Run rarely (network): node tools/fetch-molecules.mjs. Pure elements (As, Cd, 210Po…) are written as a single atom.
import { readFileSync, writeFileSync } from 'node:fs';

const SYM = { 1: 'H', 5: 'B', 6: 'C', 7: 'N', 8: 'O', 9: 'F', 15: 'P', 16: 'S', 17: 'Cl', 35: 'Br', 53: 'I' };
const API = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const [head, ...rows] = readFileSync(new URL('../data/sostanze.tsv', import.meta.url), 'utf8')
  .replace(/^﻿/, '').trim().split(/\r?\n/).map(l => l.split('\t'));
const col = k => head.indexOf(k);

async function json(url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url);
    if (r.ok) return r.json();
    if (r.status === 404) return null;
    await sleep(1500);
  }
  throw new Error(url);
}

/** Hill formula without hydrogens' position subtleties: C first, H second, then alphabetical. */
function hill(atoms) {
  const c = {};
  for (const e of atoms) c[e] = (c[e] || 0) + 1;
  const keys = Object.keys(c).sort((a, b) => (a === 'C' ? -1 : b === 'C' ? 1 : a === 'H' && c.C ? -1 : b === 'H' && c.C ? 1 : a < b ? -1 : 1));
  return keys.map(k => k + (c[k] > 1 ? c[k] : '')).join('');
}

/** Same element counts, whatever the order (NH3 = H3N). */
const counts = f => [...f.matchAll(/([A-Z][a-z]?)(\d*)/g)].map(m => m[1] + (m[2] || 1)).sort().join();
const same = (a, b) => counts(a) === counts(b);

async function structure(cid) {
  const d = await json(`${API}/compound/cid/${cid}/record/JSON?record_type=2d`);
  const p = d?.PC_Compounds?.[0];
  if (!p) return null;
  const el = p.atoms.element.map(z => SYM[z] || `#${z}`);
  const conf = p.coords[0].conformers[0];
  const charge = {};
  for (const ch of p.atoms.charge || []) charge[ch.aid] = ch.value;
  const B = p.bonds ? p.bonds.aid1.map((a, i) => [a, p.bonds.aid2[i], p.bonds.order[i]]) : [];
  return { el, x: conf.x, y: conf.y, charge, B };
}

/** Keeps heavy atoms (and H only in molecules with at most 2 heavy atoms, e.g. NH3, CH2O). */
function compact({ el, x, y, charge, B }) {
  const heavy = el.filter(e => e !== 'H').length;
  const keep = el.map(e => e !== 'H' || heavy <= 2);
  const idx = [], a = [];
  el.forEach((e, i) => {
    if (!keep[i]) return;
    idx[i + 1] = a.length;
    a.push([e, +x[i].toFixed(3), +(-y[i]).toFixed(3), ...(charge[i + 1] ? [charge[i + 1]] : [])]);
  });
  const b = B.filter(([p, q]) => keep[p - 1] && keep[q - 1]).map(([p, q, o]) => [idx[p], idx[q], o]);
  return { a, b };
}

const out = {};
for (const r of rows) {
  const n = +r[col('n')], cas = r[col('cas')], formula = r[col('formula')];
  const atom = formula.match(/^(\d*)([A-Z][a-z]?)$/);
  if (atom) { out[n] = { a: [[atom[2], 0, 0]], b: [], iso: atom[1] || undefined }; console.log(n, formula, 'atomo'); continue; }
  const cids = (await json(`${API}/compound/xref/RN/${cas}/cids/JSON`))?.IdentifierList?.CID || [];
  let best = null;
  for (const cid of cids.slice(0, 6)) {
    await sleep(250);
    const s = await structure(cid);
    if (s && same(hill(s.el), formula)) { best = { cid, s }; break; }
  }
  if (!best) { console.log(n, formula, 'NON TROVATA', cids.join(',')); continue; }
  out[n] = { cid: best.cid, ...compact(best.s) };
  console.log(n, formula, 'cid', best.cid, out[n].a.length, 'atomi');
  await sleep(250);
}
writeFileSync(new URL('../data/molecole.json', import.meta.url), JSON.stringify(out));
console.log(Object.keys(out).length, '/', rows.length);
