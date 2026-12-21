// Sunday bonus. Pure, like packs.js. The daily average is fixed at the start and changes only here:
// every Sunday the user chooses between
//  - keep:  the average stays, a small bonus of extra packs (always offered);
//  - down:  the average goes down by 1 and a big bonus (offered only if the week, Monday to
//           Saturday, averaged less than the average + 1, and the average is not 0 yet);
//  - up:    the average goes up by 1, no bonus (always offered).
// The lower the average, the bigger the bonus. The big bonus is paid only for an average never
// reached before: going up and down again gives the small one. A Sunday that passes without a
// choice gives the keep bonus. A week counts only if the game started before its Sunday.
// g.maxBase = highest average ever had: going up from 0 is "starting" only if it was never above 0.
import { key, parse, nextKey } from './util.js';
import { WEEK_BONUS, BIG } from './appsettings.js';

/** Extra packs for a week at average m (see WEEK_BONUS). */
export const bonus = m => WEEK_BONUS.find(([top]) => top === null || m <= top)[1];
/** The table as rows to show: { from, to, packs }, to = null for the last one (21 and more). */
export const bonusRows = () => WEEK_BONUS.map(([top, packs], i, a) =>
  ({ from: i ? a[i - 1][0] + 1 : 0, to: top, packs }));

const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const prevKey = k => addDays(k, -1);
/** The Sunday on or before day k. */
export const sundayOf = k => addDays(k, -parse(k).getDay());

/**
 * Cigarettes per day from Monday (or the start date, if later) to the Saturday before `sunday`.
 * Days with nothing recorded count as zero. null when the start date is after that Saturday.
 */
export function weekAvg(sunday, startK, countOn) {
  const sat = addDays(sunday, -1);
  let k = addDays(sunday, -6);
  if (startK > k) k = startK;
  if (k > sat) return null;
  let n = 0, d = 0;
  for (; k <= sat; k = nextKey(k)) { n += countOn(k); d++; }
  return n / d;
}

/** The choices offered on `sunday`. smoked = the average was ever above 0 (see g.maxBase). */
export function offer(sunday, base, minBase, avg, smoked = base > 0) {
  const to = base - 1;
  const down = base > 0 && avg < base + 1 ? { to, packs: bonus(to) * (to < minBase ? BIG : 1) } : null;
  return { day: sunday, avg, base, keep: bonus(base), down, up: base + 1, smoked: smoked || base > 0 };
}

/**
 * Handle every Sunday since the last one handled, up to `today`. Past Sundays left without a choice
 * give the keep bonus. Returns today's offer, if today is a Sunday still to choose, else null.
 * w = { base, startK: first counted day, countOn(dayKey) -> cigarettes recorded }
 */
export function settleWeeks(g, today, w) {
  for (let s = addDays(g.week, 7); s <= today; s = addDays(s, 7)) {
    const avg = key(g.start) < s ? weekAvg(s, w.startK, w.countOn) : null;
    if (avg === null) { g.week = s; continue; }   // the game had not started that week
    if (s === today) return offer(s, w.base, g.minBase, avg, g.maxBase > 0);
    g.extra += bonus(w.base);
    g.week = s;
  }
  return null;
}

/** Apply a choice ('keep' | 'down' | 'up') to an offer. Returns the new average and the packs given. */
export function choose(g, o, c) {
  let base = o.base, packs = 0;
  if (c === 'down' && o.down) { base = o.down.to; packs = o.down.packs; g.minBase = Math.min(g.minBase, base); }
  else if (c === 'up') { base = o.up; g.maxBase = Math.max(g.maxBase || 0, base); }
  else packs = o.keep;
  g.extra += packs;
  g.week = o.day;
  return { base, packs };
}
