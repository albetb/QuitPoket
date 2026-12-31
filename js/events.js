// Special events. Pure, like holidays.js. An event (EVENTS in appsettings.js) gives a gift to whoever opens the app
// between its days `from` and `to` (day keys, both included, local time: `to` lasts until its midnight), once per
// player (g.events[id] = the day it was taken), and only if its condition `need` (a name in NEEDS) holds.
// Its texts are `event.<id>.title` and `event.<id>.text` in the locales. The gift is given by the pop-up's button.
import { EVENTS, MAX_EXTRA } from './appsettings.js';
import { addDust } from './cards.js';

/**
 * What the player must have done for an event to show: name -> (g, today) => boolean. An event without `need`
 * shows to everyone. Its pop-up appears as soon as the condition holds, within the event's days.
 */
export const NEEDS = {};

/** How each kind of gift is given: kind -> (g, n, event) => what was actually given. A new kind of gift is added here. */
const GIVE = {
  packs: (g, n) => { const was = g.extra; g.extra = Math.min(MAX_EXTRA, g.extra + n); return g.extra - was; },
  dust: (g, n, e) => addDust(g, n, e.set), // of the collection `set`, else of the first
};
/** The kinds of gift, in the order they are shown. */
export const GIFTS = Object.keys(GIVE);

/** The gifts of event e: {kind: n}, only the kinds it gives. */
export const giftsOf = e => Object.fromEntries(GIFTS.filter(k => e[k] > 0).map(k => [k, e[k]]));

/** Local time of `now` as 'HH:MM', comparable as a string with an event's `until`. */
const hhmm = now => { const d = new Date(now); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

/** The first event still to take today, or null. An event with `until` ('HH:MM') ends at that time on its last day. */
export function eventToday(g, today, events = EVENTS, needs = NEEDS, now = Date.now()) {
  return events.find(e => today >= e.from && today <= (e.to || e.from) && !g.events?.[e.id]
    && !(e.until && today === (e.to || e.from) && hhmm(now) >= e.until)
    && (!e.need || !!needs[e.need]?.(g, today))) || null;
}

/** Take event e's gift on day `today`: once per event. Returns what was given ({kind: n}), or null. */
export function claimEvent(g, e, today) {
  if (g.events?.[e.id]) return null;
  (g.events ??= {})[e.id] = today;
  const got = {};
  for (const [k, n] of Object.entries(giftsOf(e))) got[k] = GIVE[k](g, n, e);
  return got;
}
