// The special event: a pop-up with its own title and text and a drawing for each gift, that stays until its button
// is pressed (see events.js). With packs among the gifts, the button leads to the packs tab.
import { $ } from '../util.js';
import { eventNow, claimEventGift } from '../actions.js';
import { giftsOf } from '../events.js';
import { t } from '../i18n.js';

// Drawing of each kind of gift; gradients and shadow are defined once in index.html (.art-defs).
const ART = {
  // A fan of up to 3 packs, the middle one on top.
  packs: n => (n === 1 ? [0] : n === 2 ? [-0.5, 0.5] : [-1, 1, 0])
    .map(i => `<span class="pack" style="--i:${i}"></span>`).join(''),
  dust: () => '<svg viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#art-sh)"><path d="M0-5C.6-1.2 1.2-.6 5 0 1.2.6.6 1.2 0 5-.6 1.2-1.2.6-5 0-1.2-.6-.6-1.2 0-5z" transform="translate(27 31) scale(4.6)" fill="url(#art-dust)"/><path d="M0-5C.6-1.2 1.2-.6 5 0 1.2.6.6 1.2 0 5-.6 1.2-1.2.6-5 0-1.2-.6-.6-1.2 0-5z" transform="translate(50 49) scale(2)" fill="url(#art-dust)"/></g><path d="M20.6 28.6C23 27.4 24.4 25.6 25.4 22.6" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/><use href="#art-spark" x="44" y="8" width="11" height="11"/><use href="#art-spark" x="6" y="49" width="7" height="7"/></svg>',
};

/** Show today's special event, if there is one still to take and canShow() allows it now. */
export function maybeShow(canShow) {
  const e = eventNow(), dlg = $('evDlg');
  if (!e || dlg.open || !canShow()) return;
  const gifts = giftsOf(e);
  $('evGifts').innerHTML = Object.entries(gifts).map(([k, n]) =>
    `<div class="ev-gift ev-${k}"><div class="ev-art">${ART[k](n)}</div><b>${n}</b><small>${t(`event.gift.${k}`, { n })}</small></div>`).join('');
  $('evT').textContent = t(`event.${e.id}.title`);
  $('evTxt').textContent = t(`event.${e.id}.text`, gifts);
  dlg.showModal();
}

export function init({ onPacks, toast }) {
  const dlg = $('evDlg');
  dlg.dataset.locked = '1';                                   // no closing without taking the gift
  dlg.addEventListener('cancel', e => e.preventDefault());    // Esc
  $('evOk').addEventListener('click', () => {
    const got = claimEventGift();
    dlg.close();
    if (got?.packs) onPacks(got.packs);
    else if (got?.dust) toast(t('event.gotDust', { n: got.dust }));
  });
}
