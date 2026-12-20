// The Sunday choice: a pop-up that stays until the user picks one option (see weekly.js).
import { $, fmt1 } from '../util.js';
import { weekOffer, chooseWeek } from '../actions.js';
import { t } from '../i18n.js';

/** Show this Sunday's offer, if there is one still to choose and canShow() allows it now. */
export function maybeShow(canShow) {
  const o = weekOffer(), dlg = $('weekDlg');
  if (!o || dlg.open || !canShow()) return;
  $('weekTxt').textContent = t('week.text', { avg: fmt1(o.avg), base: o.base });
  $('weekNote').hidden = !!o.down || !o.base;
  $('weekNote').textContent = t('week.noDown', { lim: o.base + 1 });
  const opt = (c, cls, label, sub) => `<button class="btn ${cls} wk-opt" data-c="${c}"><span>${label}</span><small>${sub}</small></button>`;
  $('weekOpts').innerHTML = [
    o.down && opt('down', 'ok', t('week.down', { n: o.down.to }), t('week.packs', { n: o.down.packs })),
    opt('keep', o.down ? '' : 'pri', t('week.keep', { n: o.base }), t('week.packs', { n: o.keep })),
    opt('up', 'ghost', t('week.up', { n: o.up }), t('week.noPacks')),
  ].filter(Boolean).join('');
  dlg.showModal();
}

export function init({ onPacks }) {
  const dlg = $('weekDlg');
  dlg.dataset.locked = '1';                                   // no closing without a choice
  dlg.addEventListener('cancel', e => e.preventDefault());    // Esc
  $('weekOpts').addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    const packs = chooseWeek(b.dataset.c);
    dlg.close();
    if (packs) onPacks(packs);
  });
}
