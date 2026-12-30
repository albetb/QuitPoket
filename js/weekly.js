// Sunday bonus. Pure, like packs.js. The daily average is fixed at the start and changes only here:
// every Sunday the user chooses between
//  - keep:  the average stays, a small bonus of extra packs (always offered);
//  - down:  the average goes down by 1 and a big bonus (offered only if the week, the 7 days
//           before the choice appears, averaged less than the average + 1, and the average is not 0 yet);
//  - down2: the average goes down by 2, the bonuses of both steps but one week's packs only, since it takes one Sunday
//           and not two (offered only if the week averaged less than the average - DOWN2_GAP, so from 3 on);
//  - up:    the average goes up by 1, no bonus (offered unless the average is MAX_BASE, or down2 is, or the
//           average is 0 and the week too: nobody is offered to start smoking after a week without).
// The lower the average, the bigger the bonus. The big bonus is paid only for an average never
// reached before: going up and down again gives the small one. A Sunday that passes without a
// choice gives the keep bonus, which follows the week actually smoked when that is higher; Sundays passed in a
// row without a choice give only the biggest of their bonuses (g.skip). A week counts only if the game started before its Sunday.
// The packs received without choosing add up in g.autoPacks until the user is told (ui/weekly.js).
// g.maxBase = highest average ever had: going up from 0 is "starting" only if it was never above 0.
import { HOUR, key, parse, nextKey } from './util.js';
import { WEEK_BONUS, BIG, DOWN2_GAP, MAX_EXTRA, MAX_BASE } from './appsettings.js';

/** Extra packs for a week at average m (see WEEK_BONUS). */
export const bonus = m => WEEK_BONUS.find(([top]) => top === null || m <= top)[1];
/**
 * The keep bonus: that of the average or of the week actually smoked (rounded down: 0.9 counts as 0),
 * whichever is smaller. Declaring 0 and smoking 3 a day gives the bonus of 3.
 */
export const keepBonus = (base, avg) => Math.min(bonus(base), bonus(Math.floor(avg)));
/** The table as rows to show: { from, to, packs }, to = null for the last one (21 and more). */
export const bonusRows = () => WEEK_BONUS.map(([top, packs], i, a) =>
  ({ from: i ? a[i - 1][0] + 1 : 0, to: top, packs }));

const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const prevKey = k => addDays(k, -1);
/** The Sunday on or before day k. */
export const sundayOf = k => addDays(k, -parse(k).getDay());

/**
 * Cigarettes per day in the 7 days up to the moment `at` (ms), or since the start date when it is later (at least
 * one day). Days with nothing recorded count as zero. null when the counting starts on `sunday` itself or after.
 */
export function weekAvg(sunday, at, startK, countIn) {
  if (startK >= sunday) return null;
  const d = new Date(at); d.setDate(d.getDate() - 7);   // same time of day, also when the clocks change
  const from = d.getTime(), start = parse(startK).getTime();
  if (start <= from) return countIn(from, at) / 7;
  return countIn(start, at) / Math.max(1, (at - start) / (24 * HOUR));
}

/** The choices offered on `sunday`. smoked = the average was ever above 0 (see g.maxBase). */
export function offer(sunday, base, minBase, avg, smoked = base > 0) {
  // Going down to m: the big bonus only for an average never reached before.
  // It is the week's packs plus BIG - 1 times as many for the step.
  const extra = m => m < minBase ? bonus(m) * (BIG - 1) : 0;
  const step = m => bonus(m) + extra(m);
  const down = base > 0 && avg < base + 1 ? { to: base - 1, packs: step(base - 1) } : null;
  // Both steps at once: the extra of each, but the week's packs only once (5 times the bonus, not 6).
  const down2 = base >= DOWN2_GAP && avg < base - DOWN2_GAP ? { to: base - 2, packs: extra(base - 1) + step(base - 2) } : null;
  const up = base < MAX_BASE && !down2 && (base > 0 || avg > 0) ? base + 1 : null;
  return { day: sunday, avg, base, keep: keepBonus(base, avg), down, down2, up, smoked: smoked || base > 0 };
}

/**
 * Handle every Sunday since the last one handled, up to the moment `now` (ms). Past Sundays left without a choice
 * give the keep bonus, for the 7 days up to their midnight. Returns today's offer, for the 7 days up to now, if
 * today is a Sunday still to choose, else null.
 * w = { base, startK: first counted day, countIn(from, to) -> cigarettes recorded from `from` (ms) to before `to` }
 */
export function settleWeeks(g, now, w) {
  const today = key(now);
  for (let s = addDays(g.week, 7); s <= today; s = addDays(s, 7)) {
    const at = s === today ? now : parse(nextKey(s)).getTime();
    const avg = key(g.start) < s ? weekAvg(s, at, w.startK, w.countIn) : null;
    if (avg === null) { g.week = s; continue; }   // the game had not started that week
    if (s === today) return offer(s, w.base, g.minBase, avg, g.maxBase > 0);
    // Missed right after another missed Sunday: the run gives only its biggest bonus, so pay just what this one
    // adds to what the run already gave (also when the app was opened in between).
    const k = keepBonus(w.base, avg), ran = g.skip && g.skip.day === addDays(s, -7) ? g.skip.packs : 0;
    unasked(g, () => { g.extra = Math.min(MAX_EXTRA, g.extra + Math.max(0, k - ran)); });
    g.skip = { day: s, packs: Math.max(k, ran) };
    g.week = s;
  }
  return null;
}

/** Extra packs given without a choice by `give`: what really arrived (MAX_EXTRA) is still to tell. */
function unasked(g, give) {
  const before = g.extra;
  give();
  if (g.extra > before) g.autoPacks = (g.autoPacks || 0) + g.extra - before;
}

/** The offer left on screen when its Sunday ended: "keep", to tell like a Sunday gone by. */
export const autoKeep = (g, o) => unasked(g, () => { choose(g, o, 'keep'); });

/** Apply a choice ('keep' | 'down' | 'down2' | 'up') to an offer. Returns the new average and the packs given. */
export function choose(g, o, c) {
  let base = o.base, packs = 0;
  const d = c === 'down' ? o.down : c === 'down2' ? o.down2 : null;
  if (d) { base = d.to; packs = d.packs; g.minBase = Math.min(g.minBase, base); }
  else if (c === 'up' && o.up !== null) { base = o.up; g.maxBase = Math.max(g.maxBase || 0, base); }
  else packs = o.keep;
  g.extra = Math.min(MAX_EXTRA, g.extra + packs);
  g.week = o.day;
  return { base, packs };
}
