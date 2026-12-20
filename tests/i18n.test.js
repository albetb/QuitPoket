import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check } from '../tools/i18n.mjs';
import { t } from '../js/i18n.js';
import { localizeCatalog } from '../js/cards.js';

test('i18n: every key used exists, every language matches the Italian', async () => {
  const { errors } = await check();
  assert.deepEqual(errors, []);
});

test('i18n: placeholders, plurals, missing keys', () => {
  assert.equal(t('packs.step', { i: 2, n: 5 }), 'Carta 2 di 5');
  assert.equal(t('tracker.agoDays', { n: 1 }), '1 giorno fa');
  assert.equal(t('tracker.agoDays', { n: 3 }), '3 giorni fa');
  assert.equal(t('day.count', { n: 1, money: '€0,30' }), '1 sigaretta · €0,30');
  assert.equal(t('nessuna.chiave'), 'nessuna.chiave');
});

test('i18n: translated card texts lay over the catalogue, the rest stays', () => {
  const cat = [{ id: 1, name: 'Acetone', desc: 'it', stats: {} }, { id: 2, name: 'Benzene', desc: 'it' }];
  const out = localizeCatalog(cat, { 1: { desc: 'en' } });
  assert.deepEqual(out.map(c => [c.name, c.desc]), [['Acetone', 'en'], ['Benzene', 'it']]);
  assert.equal(cat[0].desc, 'it');
});
