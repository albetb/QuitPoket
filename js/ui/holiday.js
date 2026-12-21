// The holiday gift: a pop-up with the season's greetings that stays until its button is pressed (see holidays.js).
import { $ } from '../util.js';
import { holidayToday, claimGift } from '../actions.js';
import { t } from '../i18n.js';
import { HOLIDAY_PACKS } from '../appsettings.js';

// Drawings; their gradients and shadow are defined once in index.html (.art-defs).
const ART = {
  christmas: '<svg viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#art-sh)"><rect x="28" y="49" width="8" height="9" rx="2" fill="#b27a4e"/><g fill="url(#art-green)" stroke="url(#art-green)" stroke-width="5" stroke-linejoin="round"><path d="M32 27 13 49h38z"/><path d="M32 17 17 37h30z"/><path d="M32 9 21 25h22z"/></g></g><path d="M19 45q13 3 26-6M22 33q10 2 19-5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 4"/><circle cx="24" cy="42" r="2.6" fill="url(#art-red)"/><circle cx="40" cy="45" r="2.6" fill="url(#art-gold)"/><circle cx="37" cy="31" r="2.4" fill="#fff"/><circle cx="27" cy="25" r="2.2" fill="url(#art-red)"/><path d="M32 1.5l2.3 4.7 5.2.7-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.6 5.2-.7z" fill="url(#art-gold)" stroke="#ffb21e" stroke-width="1" stroke-linejoin="round"/></svg>',
  easter: '<svg viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#art-sh)"><circle cx="32" cy="27" r="14" fill="url(#art-gold)"/><path d="M29 13.5q1-5 4-5.5M33 13.5q2-4 5-3.5" fill="none" stroke="#ffb21e" stroke-width="2.2" stroke-linecap="round"/><path d="M11 34l5.2 5 5.2-5 5.2 5 5.4-5 5.2 5 5.2-5 5.2 5 5.4-5C53 49 44 59 32 59S11 49 11 34z" fill="url(#art-egg)"/></g><circle cx="27" cy="25" r="2" fill="#3a4656"/><circle cx="37" cy="25" r="2" fill="#3a4656"/><circle cx="27.7" cy="24.3" r=".6" fill="#fff"/><circle cx="37.7" cy="24.3" r=".6" fill="#fff"/><path d="M29.5 29h5l-2.5 3.4z" fill="#ff8a3d" stroke="#ff8a3d" stroke-width="1.2" stroke-linejoin="round"/><circle cx="23" cy="30" r="2" fill="#ff9e8a" opacity=".6"/><circle cx="41" cy="30" r="2" fill="#ff9e8a" opacity=".6"/><g fill="#fff" opacity=".85"><circle cx="20" cy="47" r="2"/><circle cx="32" cy="50" r="2.4"/><circle cx="44" cy="47" r="2"/></g><use href="#art-spark" x="50" y="10" width="9" height="9"/><use href="#art-spark" x="5" y="20" width="7" height="7"/></svg>',
  ferragosto: '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#ffc233" stroke-width="3.6" stroke-linecap="round"><path d="M52.50 34.00L58.00 34.00M49.75 23.75L54.52 21.00M42.25 16.25L45.00 11.48M32.00 13.50L32.00 8.00M21.75 16.25L19.00 11.48M14.25 23.75L9.48 21.00M11.50 34.00L6.00 34.00"/></g><g filter="url(#art-sh)"><circle cx="32" cy="34" r="16" fill="url(#art-gold)"/><path d="M2 43q7.5-5 15 0t15 0 15 0 15 0V60a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" fill="url(#art-sea)"/></g><path d="M22.47 28.5A11 11 0 0 1 28.24 23.66" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/><path d="M9 51q4-3 8 0M30 55q4-3 8 0M47 50q4-3 8 0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/></svg>',
  halloween: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 21q-1-8 5-12" fill="none" stroke="#2f9e5a" stroke-width="5" stroke-linecap="round"/><path d="M36 14q8-6 13 0-7 4-13 0z" fill="#3ec27a"/><g filter="url(#art-sh)"><ellipse cx="20" cy="39" rx="13" ry="17" fill="url(#art-pumpd)"/><ellipse cx="44" cy="39" rx="13" ry="17" fill="url(#art-pumpd)"/><ellipse cx="32" cy="39" rx="13" ry="18.5" fill="url(#art-pump)"/></g><g fill="#5a2300"><path d="M21 35l4.5-7 4.5 7z" stroke="#5a2300" stroke-width="1.5" stroke-linejoin="round"/><path d="M34 35l4.5-7 4.5 7z" stroke="#5a2300" stroke-width="1.5" stroke-linejoin="round"/><path d="M19 41q13 12 26 0l-3.5 2-3-2.5-3.5 3.2-3-3.2-3.5 3.2-3-3.2-3 2.5z" stroke="#5a2300" stroke-width="1.5" stroke-linejoin="round"/></g><path d="M14 29.5Q10.5 35 11.5 43" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/></svg>',
};

/** Show today's holiday gift, if there is one still to take and canShow() allows it now. */
export function maybeShow(canShow) {
  const h = holidayToday(), dlg = $('holDlg');
  if (!h || dlg.open || !canShow()) return;
  $('holIcon').innerHTML = ART[h.id];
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
