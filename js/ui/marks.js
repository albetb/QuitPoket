// Between two phones, what is drawn for the two players to be in step: the marks of the cards in hand (circle, triangle,
// square), the other's hand face down with its marks to tap, and the check code. What they mean is in js/pvp.js, when
// they are on the screen in fight.js; their style is in fight.css (.mk, .fh, .ft-check).
import { esc } from '../util.js';
import { MARKS, SHAPES, COLORS } from '../pvp.js';
import { t } from '../i18n.js';
import { UNDO } from './icons.js';

// Outlined, not filled: the check code's symbols are filled, and none of its shapes.
const MARK_D = {
  circle: '<circle cx="12" cy="12" r="7.5"/>',
  triangle: '<path d="M12 4.5 20 18.5H4z"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>',
};
export const markName = k => t('pvp.mark.' + MARKS[k]);
export const markHTML = k => `<i class="mk" role="img" aria-label="${markName(k)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true">${MARK_D[MARKS[k]]}</svg></i>`;

/** The other's hand (`name`), face down, in the order of its marks `ks`: tap the one the other says. */
export function foeHandHTML(ks, name, caption = '') {
  return `<div class="fh" role="group" aria-label="${esc(t('pvp.foeHand', { name }))}">${caption ? `<p class="fh-t">${esc(caption)}</p>` : ''}<div class="fh-row">${[...ks].sort().map(k =>
    `<button class="fh-c" data-mark="${k}" aria-pressed="false"><i class="fl-back"></i>${markHTML(k)}</button>`).join('')}</div></div>`;
}

/* ---- the check code: three coloured shapes, the same on both phones when they are in step ---- */
// None of them is a mark of the cards in hand (circle, triangle, square: MARK_D above, outlined).
const SHAPE_D = {
  heart: '<path d="M12 20.5C6.5 16.6 3.2 13.4 3.2 9.4A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8.8 2.1c0 4-3.3 7.2-8.8 11.1Z"/>',
  moon: '<path d="M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2Z"/>',
  drop: '<path d="M12 2.8C8.2 8 5.5 11.4 5.5 14.6a6.5 6.5 0 0 0 13 0c0-3.2-2.7-6.6-6.5-11.8Z"/>',
  star: '<path d="M12 2.8 14.6 8.7 21 9.4 16.2 13.7 17.6 20 12 16.8 6.4 20 7.8 13.7 3 9.4 9.4 8.7Z"/>',
  diamond: '<path d="M12 2.5 21 12 12 21.5 3 12z"/>',
  cross: '<path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
};
/** One pill under the result: the code (pvp.js checkCode), then "Cambia statistica" as a back arrow. */
export function codeHTML(code) {
  const names = code.map(([s, c]) => t('pvp.sym', { shape: t('pvp.shape.' + SHAPES[s]), color: t('pvp.color.' + COLORS[c]) }));
  const syms = code.map(([s, c]) => `<svg class="sym ${COLORS[c]}" viewBox="0 0 24 24" aria-hidden="true">${SHAPE_D[SHAPES[s]]}</svg>`).join('');
  return `<div class="ft-check"><span class="ft-code" role="img" aria-label="${esc(t('pvp.codeLabel', { code: names.join(', ') }))}"><span>${t('pvp.code')}</span>${syms}</span><button class="ft-change" data-act="change" aria-label="${t('pvp.change')}" title="${t('pvp.change')}">${UNDO}</button></div>`;
}
