// The "i" sheet (ui/cardinfo.js): a value set by hand says it is ours, with the reason and the link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { infoSheetHTML } from '../js/ui/cardinfo.js';
import { setupI18n, t } from '../js/i18n.js';
import { esc } from '../js/util.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));

test('info sheet: every value set by hand says it is ours, with reason and link, in every language', async () => {
  const cat = read('sostanze.json');
  let saved;
  globalThis.localStorage = { getItem: () => saved };
  globalThis.document = { documentElement: {}, querySelectorAll: () => [] };
  // Italian first: it is the language before any is loaded.
  for (const l of ['it', 'en', 'es']) {
    saved = l;
    await setupI18n();
    const texts = l === 'it' ? {} : read(`sostanze.${l}.json`);
    for (const c of cat.map(c => ({ ...c, ...texts[c.id] })).filter(c => c.man)) {
      const html = infoSheetHTML(c);
      for (const [k, m] of Object.entries(c.man)) {
        const at = `${l} ${c.id} ${k}`;
        assert.ok(html.includes(esc(m.why)), at + ': reason');
        assert.ok(html.includes(`href="${esc(m.url)}" target="_blank" rel="noopener"`), at + ': source');
        if (k === 'potenza') assert.ok(html.includes(t('why.potencyEstLabel', { v: c.pot })), at);
        else assert.ok(html.includes(t('info.byHand')), at + ': changed by us');
      }
    }
  }
});
