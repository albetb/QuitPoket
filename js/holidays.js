// Holiday gift. Pure, like packs.js. On Christmas, Easter, Ferragosto (15 August) and Halloween, whoever
// opens the app that day or in the HOLIDAY_LATE days after it gets a pop-up with the season's greetings and extra
// packs, once per holiday (g.holiday = the day of the last holiday taken). The gift is given when the pop-up's button
// is pressed; missed in those days, it is not given later.
import { pad, prevKey } from './util.js';
import { HOLIDAY_PACKS, HOLIDAY_LATE, MAX_EXTRA } from './appsettings.js';

/** Easter Sunday of year y (Gregorian calendar), as a day key. */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return `${y}-${pad(Math.floor(n / 31))}-${pad(n % 31 + 1)}`;
}

const FIXED = { '12-25': 'christmas', '08-15': 'ferragosto', '10-31': 'halloween' };

/** The holiday on day key k ('christmas' | 'easter' | 'ferragosto' | 'halloween'), or null. */
export function holidayOn(k) {
  if (easter(+k.slice(0, 4)) === k) return 'easter';
  return FIXED[k.slice(5)] || null;
}

/** The gift still to take today ({id, day: the holiday's day}): a holiday today or in the last HOLIDAY_LATE days. */
export function holidayGift(g, today) {
  for (let k = today, i = 0; i <= HOLIDAY_LATE; i++, k = prevKey(k)) {
    const id = holidayOn(k);
    if (id) return g.holiday !== k ? { id, day: k } : null;
  }
  return null;
}

/** Take the gift: once per holiday. Returns the extra packs given. */
export function claimHoliday(g, gift) {
  if (g.holiday === gift.day) return 0;
  g.holiday = gift.day;
  g.extra = Math.min(MAX_EXTRA, g.extra + HOLIDAY_PACKS);
  return HOLIDAY_PACKS;
}
