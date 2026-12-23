// The special event: a pop-up with its own title and text and a drawing for each gift, that stays until its button
// is pressed (see events.js). With packs among the gifts, the button leads to the packs tab.
import { $ } from '../util.js';
import { eventNow, claimEventGift } from '../actions.js';
import { giftsOf } from '../events.js';
import { t } from '../i18n.js';

// Drawing of each kind of gift, the object as in the app; the pack, gradients and shadows are defined once in
// index.html (.art-defs).
const ART = {
  // Up to 3 packs fanned from below; the front one (the last) with its symbol, the ones behind without it, darker.
  packs: n => {
    const fan = n === 1 ? [0] : n === 2 ? [-9, 9] : [-15, 15, 0];
    const [x, y, w, h] = n === 1 ? [17, 11, 30, 42] : [18.5, 13, 27, 37.8], at = `x="${x}" y="${y}" width="${w}" height="${h}"`;
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + fan.map((r, i) => {
      const front = i === fan.length - 1, pk = front ? 'art-pack' : 'art-pk0';
      return `<g transform="rotate(${r} 32 64)"><use href="#${pk}" ${at} filter="url(#art-glow)" opacity=".4" transform="translate(0 3)"/><use href="#${pk}" ${at}/>`
        + (front ? '' : `<rect ${at} rx="${+(w * .12).toFixed(2)}" fill="#000" opacity=".08"/>`) + '</g>';
    }).join('') + '</svg>';
  },
  // The dust's two sparkles (ICONS.dust in card.js), with a light facet.
  dust: () => '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(32 32) scale(2.5) translate(-12.6 -12)"><g fill="url(#art-dust)" stroke="url(#art-dust)" stroke-width=".7" stroke-linejoin="round"><path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z" filter="url(#art-glow)" opacity=".55" transform="translate(0 1.6)"/><path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></g><path d="M12 9.5 12 2.5 10.2 7.7 5 9.5Z" fill="#fff" opacity=".4"/><path d="M18.5 18 18.5 15 17.7 17.2 15.5 18Z" fill="#fff" opacity=".4"/></g></svg>',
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

export function init({ onPacks }) {
  const dlg = $('evDlg');
  dlg.dataset.locked = '1';                                   // no closing without taking the gift
  dlg.addEventListener('cancel', e => e.preventDefault());    // Esc
  $('evOk').addEventListener('click', () => {
    const got = claimEventGift();
    dlg.close();
    if (got?.packs) onPacks(got.packs);
  });
}
