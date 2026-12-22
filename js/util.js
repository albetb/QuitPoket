// Small helpers shared by every module.
import { t, lang } from './i18n.js';

export const $ = id => document.getElementById(id);
export const pad = n => String(n).padStart(2, '0');

export const HOUR = 3600000;

/** Time left (ms) as its largest whole unit only: 5h40m -> { n: 5, u: 'h' }, 12m -> 'm', under a minute 's'. */
export function leftUnit(ms) {
  ms = Math.max(0, ms);
  if (ms >= HOUR) return { n: Math.floor(ms / HOUR), u: 'h' };
  if (ms >= 60000) return { n: Math.floor(ms / 60000), u: 'm' };
  return { n: Math.floor(ms / 1000), u: 's' };
}

/** Local calendar day of a Date or a timestamp, as 'YYYY-MM-DD'. */
export const key = d => {
  d = d instanceof Date ? d : new Date(d);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};

/** 'YYYY-MM-DD' -> local Date at midnight. */
export const parse = k => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Day after a 'YYYY-MM-DD' key. */
export const nextKey = k => {
  const d = parse(k);
  d.setDate(d.getDate() + 1);
  return key(d);
};

/** Day before a 'YYYY-MM-DD' key. */
export const prevKey = k => {
  const d = parse(k);
  d.setDate(d.getDate() - 1);
  return key(d);
};

/** Timestamp of the midnight that starts the day of ms. */
export const startOfDay = ms => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Timestamp of the first midnight strictly after ms. */
export const nextMidnight = ms => {
  const d = new Date(ms);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
};

/** Money in the current language; the currency symbol and its place come from the 'fmt.money' text. */
export const eur = (v, dec = 2) => t('fmt.money', { v: v.toLocaleString(lang, { minimumFractionDigits: dec, maximumFractionDigits: dec }) });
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
