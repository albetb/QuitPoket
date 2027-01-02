import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packText } from '../js/ui/card.js';

test('pack: the collection\'s name on two lines, the short words before the last one small', () => {
  const big = name => packText(`5 carte\n${name}`).lines;
  assert.deepEqual(big('Ombre di Cenere'), [{ small: '', big: 'Ombre' }, { small: 'di', big: 'Cenere' }]);
  assert.deepEqual(big('Ashen Shadows'), [{ small: '', big: 'Ashen' }, { small: '', big: 'Shadows' }]);
  assert.deepEqual(big('Brace'), [{ small: '', big: 'Brace' }]);
  assert.deepEqual(packText('5 carte'), { band: '5 carte', lines: [], size: 0 });
});

test('pack: a long name gets smaller letters, to stay on the pack', () => {
  assert.equal(packText('x\nOmbre di Cenere').size, 16.6);
  assert.ok(packText('x\nCondensazione Notturna').size < 12);
});
