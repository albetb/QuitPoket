// The holiday gift: a pop-up with the season's greetings that stays until its button is pressed (see holidays.js).
import { $ } from '../util.js';
import { holidayToday, claimGift } from '../actions.js';
import { t } from '../i18n.js';
import { HOLIDAY_PACKS } from '../appsettings.js';

const ICON = { christmas: '🎄', easter: '🐣', ferragosto: '☀️', halloween: '🎃' };

/** Show today's holiday gift, if there is one still to take and canShow() allows it now. */
export function maybeShow(canShow) {
  const h = holidayToday(), dlg = $('holDlg');
  if (!h || dlg.open || !canShow()) return;
  $('holIcon').textContent = ICON[h.id];
  $('holT').textContent = t(`holiday.${h.id}.title`);
  $('holTxt').textContent = t(`holiday.${h.id}.text`, { n: HOLIDAY_PACKS });
  dlg.showModal();
}

export function init({ onPacks }) {
  const dlg = $('holDlg');
  dlg.dataset.locked = '1';                                   // no closing without taking the gift
  dlg.addEventListener('cancel', e => e.preventDefault());    // Esc
  $('holOk').addEventListener('click', () => {
    const packs = claimGift();
    dlg.close();
    if (packs) onPacks(packs);
  });
}
