// The reset of the collection (reset.js), with a save from before: what starts over, what stays, the packs given back.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

const { resetGame, resetDue, packsBack } = await import('../js/reset.js');
const { newGame, pending, hoursToNext, toOpen, GAME_VERSION } = await import('../js/packs.js');
const { state, exportJSON, importJSON, savePvp, loadPvp } = await import('../js/store.js');
const { update, resetToDo, resetPacks, resetCollection, openPack, winBattle } = await import('../js/actions.js');
const { dayOf, dateKey, HOUR } = await import('../js/util.js');
const { MAX_EXTRA } = await import('../js/appsettings.js');
const CAT = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/sostanze.json', import.meta.url)));

const now = Date.now(), start = now - 40 * 24 * HOUR;
/** A game as the last version saved it, 40 days in. */
const old = (more = {}) => ({
  v: GAME_VERSION, dayHour: 0, start, last: now, prog: 2.5, pen: 1, debt: 3, earned: 90, opened: 88, lastSeenEarned: 89,
  extra: 7, xOpened: 30, charged: { [dayOf(now)]: { n: 0, cig: [] } }, dust: { 1: 640 }, coll: { 1: 3, 80: 1, 21: 2 }, alt: { 1001: 1, 1080: 1, 2080: 1 },
  seen: { 80: now }, topGiven: true, dry: 12, week: dateKey(new Date(now)), minBase: 8, maxBase: 12,
  skip: { day: '2026-12-20', packs: 4 }, autoPacks: 2, holiday: '2026-12-25', events: { 'friend-duel': '2026-12-24' },
  duel: { decks: [[1, 80, 21, 1001, 5, 6, 7, 8]], names: ['Mio'], sel: 0, won: 4, daily: '', seen: { tab: true, deck: true, learn: true }, v: 3 },
  ...more,
});
const save = (game = old()) => ({
  format: 'quitpoket-backup', version: 1, smokes: [{ id: 'a', t: now - 60 * 24 * HOUR }], free: {}, game,
  cfg: { price: 6, perPack: 20, base: 10, base0: 12, start: dayOf(start), bases: [], prices: [] }, setup: { done: true, packsIntro: true },
});

test('reset: cards, dust, decks and battles from zero; the packs opened come back, but one for each battle won', () => {
  const g = old(), was = structuredClone(g);
  assert.equal(resetDue(g), true);
  assert.equal(packsBack(g), 88 + 30 - 4);
  assert.deepEqual(g, was);                                   // only asked
  assert.equal(resetGame(g), 114);
  assert.equal(g.extra, 88 + 30 + 7 - 4);
  assert.deepEqual([g.coll, g.alt, g.dust, g.seen, g.opened, g.xOpened, g.dry], [{}, {}, {}, {}, 0, 0, 90]);
  assert.deepEqual(g.duel, { decks: [], names: [], sel: 0, won: 0, daily: '', seen: { tab: true, learn: true }, v: 3 });
  // The timer and what was taken on a day do not change.
  assert.deepEqual([pending(g), hoursToNext(g)], [pending(was), hoursToNext(was)]);
  for (const k of ['v', 'dayHour', 'start', 'last', 'prog', 'pen', 'debt', 'charged', 'week', 'minBase', 'maxBase', 'skip', 'autoPacks', 'holiday', 'events']) assert.deepEqual(g[k], was[k], k);
  assert.equal(g.lastSeenEarned, g.earned);                   // or the next pack would never be told
  assert.equal(resetDue(g), false);
  assert.ok(!('topGiven' in g));
});

test('reset: the packs stay within their limit, and never go down', () => {
  const g = old({ opened: 1000, earned: 1001 });
  assert.equal(resetGame(g), MAX_EXTRA - 7);
  assert.equal(g.extra, MAX_EXTRA);
  assert.equal(packsBack(old({ opened: 1, earned: 1, xOpened: 0 })), 0);          // fewer than the battles won
  assert.equal(packsBack(old({ duel: undefined })), 118);     // the Sfida never opened
  assert.equal(packsBack(old({ duel: { won: 99 } })), 108);   // a backup can hold anything: the battles are 10
});

test('reset: only when asked, once; a backup from before starts over again, one from after does not', () => {
  mem.clear();
  importJSON(JSON.stringify(save()));
  savePvp({ proto: 11 });
  update();
  assert.equal(resetToDo(), true);
  assert.deepEqual(state.game.coll, { 1: 3, 80: 1, 21: 2 });  // nothing happens by itself
  const backup = exportJSON(), smokes = structuredClone(state.smokes), cfg = structuredClone(state.cfg), n = resetPacks(), open = toOpen(state.game);
  assert.equal(resetCollection(), n);
  assert.equal(toOpen(state.game), open + n);
  assert.deepEqual([state.smokes, state.cfg, loadPvp()], [smokes, cfg, null]);
  assert.equal(JSON.parse(mem.get('sig-tracker-v1')).game.reset, 1);  // saved at once
  assert.equal(resetToDo(), false);
  assert.equal(resetCollection(), 0);                         // a second press does nothing
  assert.equal(toOpen(state.game), open + n);
  // The guarantees of a new player: an Epic by the 5th pack, a Legendary by the 10th.
  for (let i = 1; i <= 10; i++) {
    openPack(CAT);
    const has = r => CAT.some(c => c.rarity >= r && (state.game.coll[c.id] || state.game.alt[c.id + 1000] || state.game.alt[c.id + 2000]));
    if (i === 5) assert.ok(has(3));
    if (i === 10) assert.ok(has(4));
  }
  assert.equal(winBattle(0), 1);                              // the pack of the first battle, once more
  const after = exportJSON();
  importJSON(backup);
  update();
  assert.equal(resetToDo(), true);
  assert.deepEqual(state.game.coll, { 1: 3, 80: 1, 21: 2 });  // the backup holds the game as it was
  importJSON(after);
  update();
  assert.equal(resetToDo(), false);
});

test('reset: nothing to start over for a new game, nor for who has not opened a pack yet', () => {
  assert.equal(resetDue(newGame(now, { charge: () => ({ n: 0 }), media: 10 })), false);
  importJSON(JSON.stringify(save(old({ earned: 0, opened: 0, xOpened: 0, extra: 5, coll: {}, alt: {}, duel: undefined, dry: undefined }))));
  update();
  assert.equal(resetToDo(), false);
  assert.deepEqual([state.game.reset, state.game.dry, state.game.extra], [1, 90, 5]);
});
