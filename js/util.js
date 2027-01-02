// Small helpers shared by every module.
import { t, lang } from './i18n.js';
import { DAY_START_HOUR } from './appsettings.js';

export const $ = id => document.getElementById(id);
export const pad = n => String(n).padStart(2, '0');

export const HOUR = 3600000;

/** Time left (ms) as its largest whole unit only: 5h40m -> { n: 5, u: 'h' }, 12m -> 'm', under a minute still 1 minute. */
export function leftUnit(ms) {
  if (ms >= HOUR) return { n: Math.floor(ms / HOUR), u: 'h' };
  return { n: Math.max(1, Math.floor(ms / 60000)), u: 'm' };
}

/* ---- Days. A day is a key 'YYYY-MM-DD' and goes from DAY_START_HOUR (midnight) to the same hour of the next
   date; what follows holds for another hour too, and dayOf reads the days of the saves made when it was 4. For a moment (ms) ask dayOf; dateKey only writes a calendar date as a key. ---- */

/** The key of a calendar date (a Date taken as year, month and day: parse(), a cell of the calendar). Not for a moment: see dayOf. */
export const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

/** The day a moment (ms) belongs to. hour: when days start (another one only for saves made before a change of it). */
export const dayOf = (ms, hour = DAY_START_HOUR) => {
  const d = new Date(ms), k = dateKey(d);
  // Past that hour there is nothing to compare (most moments: this runs on every cigarette). Else by instants, not by
  // the clock, which may go back at night.
  return d.getHours() <= hour && ms < dayStart(k, hour) ? prevKey(k) : k;
};

/** When day k starts (ms). */
export const dayStart = (k, hour = DAY_START_HOUR) => parse(k).setHours(hour, 0, 0, 0);

/** The start of the first day after the one ms is in: always after ms. Days are not all 24 hours long (summer time). */
export const nextDayStart = ms => dayStart(nextKey(dayOf(ms)));

/** The moment (ms) of day k at the clock time 'HH:MM': before DAY_START_HOUR it is in the night that ends the day. */
export const momentOf = (k, hm) => {
  const [h, m] = hm.split(':').map(Number);
  const ms = parse(h < DAY_START_HOUR ? nextKey(k) : k).setHours(h, m, 0, 0);
  // An hour that does not exist, skipped by summer time just before the day ends: the last moment of the day.
  return Math.min(ms, dayStart(nextKey(k)) - 1);
};

/**
 * The moment (ms) meant by 'HH:MM' typed in the sheet of day k, or null if it is still to come. (With days that start
 * later than midnight, an hour before that typed by day in today's sheet is the night just gone, the day before's.)
 */
export const typedMoment = (k, hm, now) => {
  const at = momentOf(k, hm);
  if (at <= now) return at;
  return dateKey(new Date(now)) === k && dateKey(new Date(at)) !== k && now >= dayStart(k) ? momentOf(prevKey(k), hm) : null;
};

/** 'YYYY-MM-DD' -> local Date at midnight: the calendar date, not when the day starts (see dayStart). */
export const parse = k => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Day after a 'YYYY-MM-DD' key. */
export const nextKey = k => {
  const d = parse(k);
  d.setDate(d.getDate() + 1);
  return dateKey(d);
};

/** Day before a 'YYYY-MM-DD' key. */
export const prevKey = k => {
  const d = parse(k);
  d.setDate(d.getDate() - 1);
  return dateKey(d);
};

/** The currencies of the settings (cfg.currency): id -> symbol, in the order of their card. Only the symbol changes, nothing
 *  is converted; 'dollar' is every currency written with $, the pesos too. Their names: settings.cur.<id>. */
export const CURRENCIES = { eur: '€', dollar: '$', gbp: '£', chf: 'CHF' };
const REGIONS = { GB: 'gbp', CH: 'chf', LI: 'chf' };
for (const r of 'US CA AU NZ MX AR CO CL UY DO CU EC SV PR'.split(' ')) REGIONS[r] = 'dollar';

/** The currency to propose at the first run, from the phone's language ('en-GB'); the euro when its region says nothing. */
export const guessCurrency = (l = globalThis.navigator?.language) => REGIONS[/-([A-Z]{2})\b/.exec(l || '')?.[1]] || 'eur';

/** Money in the current language. The euro's place comes from the 'fmt.money' text; the other symbols go before. */
export function fmtMoney(v, currency, dec = 2) {
  const n = v.toLocaleString(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const s = Object.hasOwn(CURRENCIES, currency) ? CURRENCIES[currency] : CURRENCIES.eur;
  if (s === CURRENCIES.eur) return t('fmt.money', { v: n });
  return s + (s.length > 1 ? '\u00a0' : '') + n;
}
export const fmt1 = v => v.toLocaleString(lang, { maximumFractionDigits: 1 });

/** Hours -> '3 h 05 min', '45 min', '2 h' (words from the texts 'fmt.*'). */
export function fmtDur(h) {
  // Rounded up, but a whole number of minutes stays itself: the timer's sums leave tiny errors (70 min can come
  // out as 70.0000001), which shown as 71 made a cigarette say "+71 min" when added and "−70 min" when deleted.
  const mins = Math.max(0, Math.ceil(h * 60 - 1e-6));
  const hh = Math.floor(mins / 60), mm = mins % 60;
  if (!hh) return t('fmt.min', { m: mm });
  if (!mm) return t('fmt.h', { h: hh });
  return t('fmt.hmin', { h: hh, m: pad(mm) });
}

export const nowHM = () => {
  const d = new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
};

export const buzz = (ms = 30) => { try { navigator.vibrate?.(ms); } catch (e) { /* not supported */ } };

/** Escape text for use inside innerHTML templates. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
