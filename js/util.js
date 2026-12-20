// Small helpers shared by every module.

export const $ = id => document.getElementById(id);
export const pad = n => String(n).padStart(2, '0');

export const HOUR = 3600000;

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

/** Timestamp of the first midnight strictly after ms. */
export const nextMidnight = ms => {
  const d = new Date(ms);
  d.setHours(24, 0, 0, 0);
  return d.getTime();
};

export const eur = v => '€' + v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt1 = v => v.toLocaleString('it-IT', { maximumFractionDigits: 1 });

/** Hours -> '3 h 05 min', '45 min', '2 h'. */
export function fmtDur(h) {
  const mins = Math.max(0, Math.ceil(h * 60));
  const hh = Math.floor(mins / 60), mm = mins % 60;
  if (!hh) return mm + ' min';
  if (!mm) return hh + ' h';
  return hh + ' h ' + pad(mm) + ' min';
}

export const nowHM = () => {
  const d = new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
};

export const buzz = (ms = 30) => { try { navigator.vibrate?.(ms); } catch (e) { /* not supported */ } };

/** Escape text for use inside innerHTML templates. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
