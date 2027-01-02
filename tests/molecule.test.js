// The drawing of the molecules (ui/molecule.js) and the one of the secret card, (R)-nicotine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { moleculeSVG } from '../js/ui/molecule.js';
import { SECRETS } from '../js/secret.js';

const CAT = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url)));
const NICOTINE = CAT.find(c => c.id === 80).mol, R = SECRETS[80].mol;

test('molecules: the secret card has the atoms and bonds of nicotine, and its drawing turned over', () => {
  assert.deepEqual(R.b, NICOTINE.b);
  const sum = R.a[0][1] + NICOTINE.a[0][1];
  R.a.forEach(([e, x, y], i) => { assert.deepEqual([e, y], [NICOTINE.a[i][0], NICOTINE.a[i][2]]); assert.ok(Math.abs(x + NICOTINE.a[i][1] - sum) < 1e-9); });
});

test('molecules: every drawing is lines and letters only, the same at every call', () => {
  for (const m of [...CAT.map(c => c.mol), R]) {
    const svg = moleculeSVG(m, '#000');
    assert.ok((svg.match(/<path/g) || []).length <= 1 && !svg.includes('NaN'));
    assert.equal(moleculeSVG(m, '#000'), svg);
  }
});

test('molecules: no bond is left out, also between two letters close together (the N=O of NNK)', () => {
  for (const { name, mol } of [...CAT, { name: 'R', mol: R }]) {
    if (mol.a.length === 1) continue;
    const lines = (moleculeSVG(mol, '#000').match(/ d="([^"]*)"/)?.[1].match(/M/g) || []).length;
    assert.ok(lines >= mol.b.reduce((s, b) => s + b[2], 0), name);
  }
});
