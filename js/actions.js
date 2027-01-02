// Everything that changes the data goes through here, so the pack timer is always charged.
import { state, commit, save, newId, savePvp } from './store.js';
import { recount, dayCharge, countIn, startKey, priceHistory, baseHistory } from './stats.js';
import { tick, newGame, moveDays, takePack, toOpen, packsOpened, GAME_VERSION } from './packs.js';
import { BASE_H, WELCOME_EPIC_AT } from './appsettings.js';
import { resetDue, packsBack, nothingToReset, skipReset, resetGame } from './reset.js';
import { settleWeeks, choose, autoKeep } from './weekly.js';
import { holidayGift, claimHoliday } from './holidays.js';
import { eventToday, claimEvent } from './events.js';
import { rollPack, addToCollection, craft as craftCard, pityDue, countDry, expireNew, copies, withVersions, setOf, EPIC, LEGEND } from './cards.js';
import { saleLevel, markSale } from './sale.js';
import { duelOf, fitDecks as cutDecks, saveDeck as storeDeck, deleteDeck as dropDeck, buyCatalyst as payCatalyst, winBattle as recordWin } from './duel.js';
import { runOf, newRun, record, countBoss } from './run.js';
import { dayOf } from './util.js';

export const ctx = { charge: dayCharge, get media() { return state.cfg.base; } };

const listeners = [];
/** fn(deltaHours): called when a change moved the timer (negative = further away). */
export const onTimerJump = fn => listeners.push(fn);

// Progress including packs earned and penalty waiting for the next packs.
const total = g => g.earned * BASE_H + g.prog - g.debt;

let offer = null;   // this Sunday's choice, while it is still to make
let asked = null;   // the offer on screen: it stays as it was when it appeared
let gift = null;    // today's holiday gift, while it is still to take
let event = null;   // today's special event, while it is still to take

/** Recount, bring the timer and the Sunday bonus up to now, no save. The game exists only once settings were saved. */
function sync(now = Date.now()) {
  recount();
  if (!state.setup.done) return;
  // Version 1 had placeholder cards: start the collection over with the real ones.
  if (!state.game || state.game.v !== GAME_VERSION) state.game = newGame(now, ctx);
  moveDays(state.game, state.smokes, now, ctx, state.cfg);   // saves from when the day ended at 4 at night
  state.cfg.base0 ??= state.cfg.base;   // the average declared at the start, for the savings
  state.game.maxBase ??= Math.max(state.cfg.base0, state.cfg.base);
  tick(state.game, now, ctx);
  if (resetDue(state.game) && nothingToReset(state.game)) skipReset(state.game);
  // The choice was still on screen when its Sunday ended: it is taken as "keep".
  if (asked && asked.day < dayOf(now)) { autoKeep(state.game, asked); asked = null; }
  offer = asked ?? settleWeeks(state.game, now, { base: state.cfg.base, startK: startKey(), countIn });
  gift = holidayGift(state.game, dayOf(now));
  // Special events only after the packs tab has been explained (the end of the first run).
  event = state.setup.packsIntro ? eventToday(state.game, dayOf(now), undefined, undefined, now) : null;
}

/** The collection still has to start over (reset.js): its pop-up comes before anything else. */
export const resetToDo = () => !!state.game && resetDue(state.game);
/** The packs that starting over gives back. */
export const resetPacks = () => packsBack(state.game);

/** Start the collection over, once. Returns the packs given back. */
export function resetCollection() {
  sync();
  if (!resetToDo()) return 0;
  const packs = resetGame(state.game);
  savePvp(null);   // a game between two phones, left halfway with the old cards
  update();
  return packs;
}

/** Today's holiday gift ({id, day}, see holidays.js), or null. */
export const holidayToday = () => gift;

/** Take today's holiday gift. Returns the extra packs given, or null. */
export function claimGift() {
  sync();
  if (!gift) return null;
  const h = gift;
  let packs = 0;
  change(() => { packs = claimHoliday(state.game, h); });
  return packs;
}

/** Today's special event (an entry of EVENTS, see events.js), or null. */
export const eventNow = () => event;

/** Take today's special event. Returns what was given ({packs, dust}), or null. */
export function claimEventGift() {
  sync();
  if (!event) return null;
  const e = event;
  let got = null;
  change(() => { got = claimEvent(state.game, e, dayOf(Date.now())); });
  return got;
}

/** This Sunday's offer ({day, avg, base, keep, down, down2, up, smoked}, see weekly.js), or null. */
export const weekOffer = () => offer;

/** This Sunday's offer has just appeared: its week ends now, and it no longer changes until the choice. */
export const weekShown = () => { asked = offer; };

/**
 * Make this Sunday's choice ('keep' | 'down' | 'down2' | 'up'). Returns the extra packs given, or null when the
 * Sunday is over (the keep bonus has then been given by sync).
 */
export function chooseWeek(c) {
  sync();
  if (!offer) { update(); return null; }
  const o = offer;
  asked = null;
  let packs = 0;
  change(() => {
    const r = choose(state.game, o, c);
    // The days before this Sunday keep the colour of the average they had (stats.color).
    state.cfg.bases = baseHistory(state.cfg, r.base, o.day);
    state.cfg.base = r.base;
    packs = r.packs;
  });
  return packs;
}

/** Extra packs given by Sundays gone by without a choice and not yet told to the user (see weekly.js). */
export const weekNews = () => state.game?.autoPacks || 0;

/** The user has been told. */
export function weekNewsSeen() {
  if (!state.game?.autoPacks) return;
  delete state.game.autoPacks;
  update();
}

/** Bring everything up to date, save and re-render. */
export function update() {
  sync();
  if (state.game) expireNew(state.game);
  commit();
}

/** Apply a change to the data and report how much it moved the timer. */
function change(fn) {
  // Both sides are measured at the same instant: time passing alone is not a "jump" (the few ms
  // between two clocks came out as a gain, shown rounded up as "−1 min" after saving the settings).
  const now = Date.now();
  sync(now);
  const before = state.game ? total(state.game) : null;
  fn();
  sync(now);
  const jump = before === null || !state.game ? 0 : total(state.game) - before;
  update();
  if (Math.abs(jump) > 1e-6) for (const f of listeners) f(jump);
}

export function addSmoke(t) {
  change(() => { state.smokes.push({ id: newId(), t }); });
}

export function delSmoke(id) {
  change(() => { state.smokes = state.smokes.filter(s => s.id !== id); });
}

/**
 * Save the settings. The first save completes the setup and creates the game (welcome packs).
 * The average is set only then: later it changes only with the Sunday bonus.
 */
export function saveCfg(cfg) {
  const first = !state.setup.done;
  change(() => {
    // The old price keeps applying to the days before the change (see stats.perCig).
    state.cfg = first ? { ...cfg, base0: cfg.base, bases: [], prices: [], sim: state.cfg.sim }
      : { ...cfg, base: state.cfg.base, base0: state.cfg.base0, bases: state.cfg.bases, sim: state.cfg.sim, prices: priceHistory(state.cfg, cfg, dayOf(Date.now())) };
    state.setup.done = true;
  });
  return first;
}

/** Cigarettes a day of the simulated smoker the savings compare with, when the starting average is 0. */
export function setSim(n) {
  state.cfg.sim = n;
  update();
}

export function packsIntroSeen() {
  if (!state.setup.packsIntro) { state.setup.packsIntro = true; update(); } // update: the events may show now
}

/** Open one pending pack. Returns [{card, isNew, dust}] or null. */
export function openPack(catalog) { return openPacks(catalog, 1)[0] ?? null; }

/**
 * Open up to `count` packs, each by itself, with its own guarantees. Returns the cards of each. The app is saved and
 * drawn again once, at the end: at every pack, ten in a row held the phone up for half a second.
 */
export function openPacks(catalog, count) {
  const out = [];
  for (sync(); out.length < count; sync()) {
    const r = openOne(catalog);
    if (!r) break;
    out.push(r);
  }
  update();
  return out;
}

function openOne(catalog) {
  const g = state.game;
  if (!takePack(g)) return null;
  // The WELCOME_EPIC_AT-th pack opened (the last welcome pack) holds an Epic card if none has come yet, in any version.
  const welcomeEpic = packsOpened(g) === WELCOME_EPIC_AT && !withVersions(catalog).some(c => c.rarity === EPIC && copies(g, c.id));
  // So does the PITY-th pack in a row without a Legendary card, with a Legendary (cards.js): a new player waits less
  // (WELCOME_DRY). What is drawn comes first.
  const ensure = pityDue(g) ? LEGEND : welcomeEpic ? EPIC : null;
  const cards = rollPack(catalog, Math.random, { ensure });
  countDry(g, cards);
  const res = addToCollection(g, cards);
  for (const r of res) if (r.isNew) g.seen[r.card.id] = Date.now(); // new, not yet looked at in the album (see expireNew)
  return res;
}

/** Make a card with dust: a missing one, or another version once its collection allows it (sale.js). */
export function craft(card, catalog) {
  const ok = craftCard(state.game, card, card.ver ? saleLevel(state.game, catalog, setOf(card)) : 0);
  if (ok) update();
  return ok;
}

/** The pop-up of the alternative cards of collection `set` has been shown. */
export function saleSeen(set) { markSale(state.game, set); commit(); }

/** The packs tab has been looked at: no automatic jump to it until a new pack arrives. */
export function packsSeen() {
  const g = state.game;
  if (g && g.lastSeenEarned !== g.earned) { g.lastSeenEarned = g.earned; commit(); }
}

/** A pack arrived since the packs tab was last looked at, and some are waiting. */
export const newPackArrived = () => {
  const g = state.game;
  return !!g && g.earned > (g.lastSeenEarned || 0) && toOpen(g) > 0;
};

export function markSeen(id) {
  if (state.game?.seen && id in state.game.seen) { delete state.game.seen[id]; commit(); }
}

/* ---- Sfida (duel.js) ---- */

/** The Sfida tab's data (decks, battles won), created on first use; null before the game exists. */
export const duel = () => state.game ? duelOf(state.game) : null;

/** Decks saved before the points: cut down to size once, at the start, as soon as the catalogue is there (duel.js). */
export function fitDecks(byId) {
  if (state.game && cutDecks(state.game, byId)) commit();
}

/** Save a deck, named `name`, at index i (null = new), with its catalysts (null: those it had). byId: the catalogue (the
 *  deck's points). Returns its index, or -1. */
export function saveDeck(i, ids, byId, name, cats = null) {
  const r = storeDeck(state.game, i, ids, byId, name, cats);
  if (r >= 0) update();
  return r;
}

/** Buy a catalyst (catalysts.js), saved at once: cancelling the deck's changes does not give it back. */
export function buyCatalyst(id) {
  const ok = !!state.game && payCatalyst(state.game, id);
  if (ok) update();
  return ok;
}

export function deleteDeck(i) { dropDeck(state.game, i); update(); }

export function selectDeck(i) { duelOf(state.game).sel = i; update(); }

/** An explanation of the Sfida tab ('tab' | 'deck' | 'tutorial' | 'pvp' | 'tie') has been shown. */
export function duelSeen(k) {
  const d = duelOf(state.game);
  if (!d.seen[k]) { d.seen[k] = true; commit(); }
}

/** Battle i won today. Returns the extra packs given. */
export function winBattle(i) {
  sync();
  const n = recordWin(state.game, i, dayOf(Date.now()));
  update();
  return n;
}

/* ---- the run (run.js) ---- */

/** What is kept of the runs (the one being played is .now), created on first use; null before the game exists. */
export const runs = () => state.game ? runOf(state.game) : null;

/** A new run at ascension `asc`, in the place of the one there was. */
export function startRun(asc, catalog) {
  const r = runOf(state.game);
  r.tries++;
  r.now = newRun(asc, Math.floor(Math.random() * 2 ** 32), catalog);
  save();
  return r.now;
}

/** Something was done in the run: saved at once. No view of the page shows it, so nothing is drawn again. */
export const saveRun = () => save();

/** A boss of the run beaten. */
export function bossBeaten(id) { countBoss(state.game, id); save(); }

/** The run is over, or given up. Returns the extra packs given. */
export function closeRun(run) {
  sync();
  const packs = record(state.game, run);
  update();
  return packs;
}
