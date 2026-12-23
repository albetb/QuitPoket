// The holiday gift: a pop-up with the season's greetings that stays until its button is pressed (see holidays.js).
import { $ } from '../util.js';
import { holidayToday, claimGift } from '../actions.js';
import { t } from '../i18n.js';
import { HOLIDAY_PACKS } from '../appsettings.js';

// Drawings: a tile of the season with its picture; the tiles, gradients and shadows are defined once in index.html
// (.art-defs).
const ART = {
  christmas: '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#art-t-xmas"/><g filter="url(#art-gsh)"><g fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"><path d="M32 18.5 25.6 27H38.4Z"/><path d="M32 24 22.4 36H41.6Z"/><path d="M32 30.5 19 45.5H45Z"/></g><rect x="29" y="46.5" width="6" height="6" rx="1.4" fill="#fff" opacity=".72"/><g fill="#e5383b"><circle cx="28" cy="33" r="1.9"/><circle cx="37" cy="41" r="1.9"/><circle cx="25.6" cy="42.4" r="1.6"/><circle cx="34.6" cy="27.2" r="1.5"/></g><path d="M32 8L33.58 11.43L37.33 11.87L34.56 14.43L35.29 18.13L32 16.29L28.71 18.13L29.44 14.43L26.67 11.87L30.42 11.43Z" fill="url(#art-star)" stroke="url(#art-star)" stroke-width="1.6" stroke-linejoin="round"/></g><g fill="#fff" opacity=".5"><circle cx="14" cy="18" r="1.4"/><circle cx="50.5" cy="23" r="1.2"/><circle cx="49" cy="46" r="1.4"/><circle cx="13" cy="38" r="1.1"/></g></svg>',
  easter: '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#art-t-easter"/><g filter="url(#art-gsh)"><circle cx="32" cy="29" r="10.5" fill="url(#art-chick)"/><path d="M30.4 18.8q.4-3.6 3.2-4.4M33.4 18.9q1.6-2.6 4.2-2.4" fill="none" stroke="#ffb21e" stroke-width="2" stroke-linecap="round"/><path d="M15 37l4.25 4 4.25-4 4.25 4 4.25-4 4.25 4 4.25-4 4.25 4 4.25-4C49 47.4 41.6 54 32 54S15 47.4 15 37Z" fill="url(#art-shell)" stroke="url(#art-shell)" stroke-width="1.2" stroke-linejoin="round"/></g><circle cx="28" cy="27.6" r="1.8" fill="#3a3346"/><circle cx="36" cy="27.6" r="1.8" fill="#3a3346"/><circle cx="28.6" cy="27" r=".6" fill="#fff"/><circle cx="36.6" cy="27" r=".6" fill="#fff"/><path d="M29.8 31h4.4L32 34z" fill="#ff8a3d" stroke="#ff8a3d" stroke-width="1" stroke-linejoin="round"/><circle cx="24.6" cy="31.4" r="1.8" fill="#ff8fa8" opacity=".55"/><circle cx="39.4" cy="31.4" r="1.8" fill="#ff8fa8" opacity=".55"/><g fill="#ffa3bf"><circle cx="23" cy="47" r="1.8"/><circle cx="32" cy="49.4" r="2.2"/><circle cx="41" cy="47" r="1.8"/></g></svg>',
  ferragosto: '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#art-sq" fill="url(#art-bg-sky)" filter="url(#art-glow)" opacity=".5" transform="matrix(.84 0 0 .84 5.12 11)"/><use href="#art-sq" fill="url(#art-bg-sky)"/><g clip-path="url(#art-sqc)"><circle cx="38" cy="25" r="13" fill="#ffd84a" opacity=".55" filter="url(#art-glow)"/><circle cx="38" cy="25" r="9.5" fill="url(#art-sun)"/><path d="M27 21.4a9.5 9.5 0 0 1 4.6-4.4" transform="translate(4.6 1)" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/><path d="M-2 41q6-4 12 0t12 0 12 0 12 0 12 0 12 0V66H-2Z" fill="#7fd0f8"/><path d="M-2 47q6-4 12 0t12 0 12 0 12 0 12 0 12 0V66H-2Z" fill="url(#art-sea)"/><path d="M12 53.5q3-2 6 0M32 57q3-2 6 0M45 52q3-2 6 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/></g><use href="#art-shine"/></svg>',
  halloween: '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#art-t-night"/><path d="M46.12 10.06A6.5 6.5 0 1 0 53.13 18.68A5.6 5.6 0 0 1 46.12 10.06Z" fill="#fff4cf"/><g fill="#fff" opacity=".6"><circle cx="15" cy="15" r="1.2"/><circle cx="22" cy="9.5" r=".9"/><circle cx="36" cy="12" r="1"/></g><g filter="url(#art-gsh)"><path d="M32 30.5q-.6-5.4 3.8-8.2" fill="none" stroke="#45b35a" stroke-width="3.6" stroke-linecap="round"/><ellipse cx="23" cy="41" rx="9.6" ry="11.6" fill="url(#art-pumpd)"/><ellipse cx="41" cy="41" rx="9.6" ry="11.6" fill="url(#art-pumpd)"/><ellipse cx="32" cy="41" rx="10.4" ry="12.6" fill="url(#art-pump)"/></g><g fill="#ffe066" stroke="#ffe066" stroke-width="1.2" stroke-linejoin="round"><path d="M23.6 38.6 27 33.4 30.4 38.6Z"/><path d="M33.6 38.6 37 33.4 40.4 38.6Z"/><path d="M22.4 43.4Q32 51.6 41.6 43.4L38.8 44.8 36.4 43 33.6 45.4 31 43.2 28.2 45.4 25.6 43.2Z"/></g><path d="M16.4 34.5Q14.4 39 15.4 45" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/></svg>',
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
