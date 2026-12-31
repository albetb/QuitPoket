// The day ends at DAY_START_HOUR (4 at night), and the saves from before, when it ended at midnight (packs.moveDays).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, dayOf, dayStart, nextDayStart, momentOf, typedMoment, nextKey, prevKey, HOUR } from '../js/util.js';
import { DAY_START_HOUR } from '../js/appsettings.js';
import { newGame, tick, moveDays, takePack, pending, GAME_VERSION } from '../js/packs.js';
import { rewardState } from '../js/duel.js';
import { BOSS } from '../js/enemies.js';
import { eventToday } from '../js/events.js';
import { settleWeeks } from '../js/weekly.js';
import { world, close } from './world.js';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { state, importJSON, exportJSON } = await import('../js/store.js');
const { update, addSmoke, delSmoke, weekOffer, holidayToday, onTimerJump, ctx } = await import('../js/actions.js');
const { countOn, savings } = await import('../js/stats.js');

const ms = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
/** Run fn with the clock stopped at `at` (changed with the function it receives). */
const realNow = Date.now;
function clock(at, fn) {
  let now = at;
  Date.now = () => now;
  try { fn(t => { now = t; }); } finally { Date.now = realNow; }
}

test('day of a moment: until 03:59 it is the day before; the key of a date does not move', () => {
  assert.equal(DAY_START_HOUR, 4);
  assert.equal(dayOf(ms(2027, 1, 1, 0, 0)), '2026-12-31');
  assert.equal(dayOf(ms(2027, 1, 1, 3, 59)), '2026-12-31');
  assert.equal(dayOf(ms(2027, 1, 1, 4, 0)), '2027-01-01');
  assert.equal(dayOf(ms(2027, 1, 1, 23, 59)), '2027-01-01');
  assert.equal(dateKey(new Date(2027, 0, 1)), '2027-01-01');
  assert.equal(nextKey('2026-12-31'), '2027-01-01'); assert.equal(prevKey('2027-01-01'), '2026-12-31');
  assert.equal(nextDayStart(ms(2027, 1, 1, 3, 59)), ms(2027, 1, 1, 4));
  assert.equal(nextDayStart(ms(2027, 1, 1, 4)), ms(2027, 1, 2, 4));
});

test('a year of days, also when the clocks change: each starts where the one before ends, and holds its own moments', () => {
  const lengths = new Set();
  for (let k = '2026-01-01'; k < '2027-01-01'; k = nextKey(k)) {
    const a = dayStart(k), b = dayStart(nextKey(k));
    assert.equal(nextDayStart(a), b); assert.equal(nextDayStart(b - 1), b);
    assert.equal(dayOf(a), k); assert.equal(dayOf(b - 1), k); assert.equal(dayOf(b), nextKey(k));
    for (const hm of ['00:00', '00:30', '01:30', '02:00', '02:30', '03:30', '03:59', '04:00', '12:00', '23:59']) assert.equal(dayOf(momentOf(k, hm)), k, `${k} ${hm}`);
    lengths.add((b - a) / HOUR);
  }
  if (Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Rome') assert.deepEqual([...lengths].sort(), [23, 24, 25]);
});

test('an hour of a day: after midnight it is the night that ends it', () => {
  assert.equal(momentOf('2026-12-10', '02:00'), ms(2026, 12, 11, 2));
  assert.equal(momentOf('2026-12-10', '04:00'), ms(2026, 12, 10, 4));
  assert.equal(momentOf('2026-12-31', '00:05'), ms(2027, 1, 1, 0, 5));
});

test('timer: at 2 at night the cigarettes go on from the evening before; at 4 they start over', () => {
  const w = world(6), g = newGame(ms(2026, 12, 14, 9), w.ctx);
  const smoke = t => { tick(g, t, w.ctx); w.smokes.push(t); tick(g, t, w.ctx); };
  smoke(ms(2026, 12, 14, 23)); smoke(ms(2026, 12, 15, 2)); smoke(ms(2026, 12, 15, 4, 1));
  assert.equal(g.charged['2026-12-14'].n, 2); assert.equal(g.charged['2026-12-15'].n, 1);
  assert.ok(g.charged['2026-12-14'].cig[1] > g.charged['2026-12-14'].cig[0]);
  close(g.charged['2026-12-15'].cig[0], g.charged['2026-12-14'].cig[0]);
});

test('Sunday goes from 4 on Sunday to 4 on Monday', () => {
  const w = world(10), g = newGame(ms(2026, 12, 22, 9), w.ctx), asked = [];
  const wk = { base: 10, startK: '2026-12-22', countIn: (from, to) => { asked.push([from, to]); return 0; } };
  assert.equal(settleWeeks(g, ms(2026, 12, 27, 3, 59), wk), null);
  assert.equal(settleWeeks(g, ms(2026, 12, 27, 4), wk).day, '2026-12-27');
  assert.equal(settleWeeks(g, ms(2026, 12, 28, 3, 59), wk).day, '2026-12-27');
  const extra = g.extra;
  assert.equal(settleWeeks(g, ms(2026, 12, 28, 4), wk), null);
  assert.ok(g.extra > extra);
  assert.deepEqual(asked.at(-1), [ms(2026, 12, 22, 4), ms(2026, 12, 28, 4)]);
});

test('events: the last day lasts until 4 at night; `until` stays a real hour and does not come back after midnight', () => {
  const g = {}, ev = [{ id: 'x', from: '2027-01-10', packs: 1 }], un = [{ ...ev[0], until: '17:00' }], late = [{ ...ev[0], until: '02:00' }];
  const on = (list, t) => !!eventToday(g, dayOf(t), list, {}, t);
  assert.equal(on(ev, ms(2027, 1, 10, 3, 59)), false); assert.equal(on(ev, ms(2027, 1, 10, 4)), true);
  assert.equal(on(ev, ms(2027, 1, 11, 3, 59)), true); assert.equal(on(ev, ms(2027, 1, 11, 4)), false);
  assert.equal(on(un, ms(2027, 1, 10, 16, 59)), true); assert.equal(on(un, ms(2027, 1, 10, 17)), false);
  assert.equal(on(un, ms(2027, 1, 11, 1)), false);
  assert.equal(on(late, ms(2027, 1, 10, 23)), true); assert.equal(on(late, ms(2027, 1, 11, 2)), false);
});

test('boss: a pack taken after midnight, before the day ended at 4, counts for the day about to start', () => {
  const d = { won: BOSS + 1, daily: '2026-12-15' };
  assert.equal(rewardState(d, BOSS, '2026-12-14'), 'done');
  assert.equal(rewardState(d, BOSS, '2026-12-15'), 'done');
  assert.equal(rewardState(d, BOSS, '2026-12-16'), 'daily');
  assert.equal(rewardState({ ...d, daily: '2027-06-01' }, BOSS, '2026-12-15'), 'daily');   // a clock once wrong does not lock it
});

/* ---- saves from before ---- */

const NIGHT = DAY_START_HOUR * HOUR;
/**
 * A game played with the days ending at midnight: it is played 4 hours later, where these days end at 4, and then
 * taken back. acts: [{t, add | del | open}] in order; at: when it is saved. No clock changes in the months used.
 */
function oldGame(start, acts, at, media, startK) {
  const w = world(media), late = [];
  w.start = startK;
  const days = [];                                   // of `late`, one by one: counted at every tick
  w.count = k => days.filter(d => d === k).length;
  const g = newGame(start + NIGHT, w.ctx);
  g.extra = 7;
  for (const a of acts) {
    const t = a.t + NIGHT;
    tick(g, t, w.ctx);
    if (a.add) { late.push(a.add + NIGHT); days.push(dayOf(late.at(-1))); }
    else if (a.del) { const i = a.del % (late.length || 1); late.splice(i, 1); days.splice(i, 1); } else if (a.open) takePack(g);
    tick(g, t, w.ctx);
  }
  tick(g, at + NIGHT, w.ctx);
  g.start -= NIGHT; g.last -= NIGHT;
  delete g.dayHour;
  // The same game going on with the old rules, to compare.
  const saved = structuredClone(g);
  const goOn = t => { const o = structuredClone(saved); o.start += NIGHT; o.last += NIGHT; o.dayHour = DAY_START_HOUR; return tick(o, t + NIGHT, w.ctx); };
  return { g, smokes: late.map(t => t - NIGHT).sort((a, b) => a - b), goOn };
}
const newWorld = (media, smokes, cfg) => { const w = world(media); const days = smokes.map(t => dayOf(t)); w.count = k => days.filter(d => d === k).length; w.start = cfg.start; return w; };
const NUMS = ['prog', 'pen', 'debt', 'earned', 'opened', 'extra', 'xOpened'];
const nums = g => Object.fromEntries(NUMS.map(k => [k, g[k]]));
const same = (a, b, msg) => { for (const k of NUMS) assert.ok(Math.abs(a[k] - b[k]) < 1e-6, `${msg}: ${k} ${a[k]} != ${b[k]}`); };
const paid = g => Object.values(g.charged).flatMap(c => c.cig).reduce((s, h) => s + h, 0);

test('old saves, at random: the change of day moves nothing on the timer, then the game goes on as before', () => {
  let seed = 7;
  const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
  let nights = 0;
  for (let i = 0; i < 200; i++) {
    const start = ms(2026, 12, 1) + rnd() * 72 * HOUR, days = rnd() * 12, media = Math.floor(rnd() * 25), many = 2 + rnd() * 25;
    const calm = i % 3 === 0;                       // nothing smoked between midnight and 4
    const acts = [];
    for (let t = start; (t += rnd() * 48 / many * HOUR) < start + days * 24 * HOUR;) {
      const r = rnd(), add = r < .1 ? t - rnd() * Math.min(40 * HOUR, t - start + 12 * HOUR) : t;   // some added late, also before the start
      if (r > .92) acts.push({ t, del: 1 + Math.floor(rnd() * 50) });
      else if (r > .8) acts.push({ t, open: true });
      else if (!calm || new Date(add).getHours() >= DAY_START_HOUR) acts.push({ t, add });
    }
    const at = Math.max(start, acts.at(-1)?.t || 0) + rnd() * 30 * HOUR;
    const startK = [undefined, dateKey(new Date(start)), dateKey(new Date(start + 30 * HOUR))][i % 4 % 3];
    if (startK && ms(...startK.split('-').map(Number)) > at) continue;
    const { g, smokes, goOn } = oldGame(start, acts, at, media, startK);
    nights += smokes.filter(t => new Date(t).getHours() < DAY_START_HOUR).length;
    const later = at + rnd() * 20 * HOUR, was = nums(g), sum = paid(g), cfg = { start: startK }, before = structuredClone(g);
    const w = newWorld(media, smokes, cfg);
    moveDays(g, smokes.map(t => ({ t })), later, w.ctx, cfg);
    w.start = cfg.start;
    assert.deepEqual(nums(g), was, `game ${i}`);
    close(paid(g), sum);
    if (calm) for (const k of Object.keys(before.charged)) assert.deepEqual(g.charged[k], before.charged[k], `game ${i}, ${k}`);
    // Every day of the game is settled: nothing left to charge or give back.
    for (let k = dayOf(g.start); k <= dayOf(later); k = nextKey(k)) { const c = w.ctx.charge(k); if (c) assert.equal(g.charged[k]?.n || 0, c.n, `game ${i}, ${k}`); }
    const once = structuredClone(g);
    moveDays(g, smokes.map(t => ({ t })), later, w.ctx, cfg);
    assert.deepEqual(g, once);
    same(tick(structuredClone(g), later, w.ctx), goOn(later), `game ${i}`);
    same(tick(structuredClone(g), later + 50 * HOUR, w.ctx), goOn(later + 50 * HOUR), `game ${i}, two days on`);
  }
  assert.ok(nights > 500, `${nights} night cigarettes`);
});

/** A save of the app from before, as in a backup. */
const backup = (g, smokes, more = {}) => JSON.stringify({ format: 'quitpoket-backup', smokes: smokes.map((t, i) => ({ id: 's' + i, t })),
  cfg: { price: 6, perPack: 20, base: 10, base0: 10, start: '2026-12-14', bases: [], prices: [], ...more }, setup: { done: true, packsIntro: true }, game: g });

test('a save from before opened on a Sunday: timer, packs and choice as they were; deleting gives back what was added', () => {
  const start = ms(2026, 12, 14, 9), acts = [];
  for (let d = 14; d <= 27; d++) for (const [h, m] of [[0, 30], [2, 0], [3, 50], [9, 0], [12, 0], [20, 0], [23, 30]]) {
    const t = ms(2026, 12, d, h, m); if (t > start && t < ms(2026, 12, 27, 10)) acts.push({ t, add: t });
  }
  const at = ms(2026, 12, 27, 10), { g, smokes, goOn } = oldGame(start, acts, at, 10, '2026-12-14');
  Object.assign(g, { extra: 7, holiday: '2026-12-25', events: { 'friend-duel': '2026-12-24' }, week: '2026-12-20' });
  const json = backup(g, smokes), later = at + 2 * HOUR, jumps = [];
  onTimerJump(d => jumps.push(d));
  clock(later, set => {
    for (let i = 0; i < 2; i++) {                                  // the same old backup, imported twice
      importJSON(json); update();
      const s = state.game;
      assert.equal(s.v, GAME_VERSION);
      same(s, goOn(later), 'opened'); assert.ok(s.pen > 0); assert.equal(s.extra, 7); assert.equal(s.autoPacks, undefined);
      assert.equal(weekOffer().day, '2026-12-27'); assert.equal(holidayToday(), null);
      assert.equal(countOn('2026-12-26'), 7); assert.equal(countOn('2026-12-27'), 1);
    }
    const n = jumps.length, id = state.smokes.find(s => s.t === ms(2026, 12, 27, 3, 50)).id;
    const want = state.game.charged['2026-12-26'].cig.at(-1);
    delSmoke(id);
    assert.equal(jumps.length, n + (want ? 1 : 0)); if (want) close(jumps.at(-1), want);
    // A backup made now comes back as it is.
    const now = nums(state.game), charged = structuredClone(state.game.charged);
    importJSON(exportJSON()); update();
    same(state.game, now, 'new backup'); assert.deepEqual(state.game.charged, charged);
  });
});

test('a save from before opened between midnight and 4: nothing given twice, nothing lost', () => {
  const start = ms(2026, 12, 14, 9), acts = [ms(2026, 12, 26, 22), ms(2026, 12, 27, 0, 20)].map(t => ({ t, add: t }));
  const at = ms(2026, 12, 27, 1), { g, smokes, goOn } = oldGame(start, acts, at, 10, '2026-12-14');
  // Sunday just begun: its choice already made, and the boss of the 27th beaten.
  Object.assign(g, { extra: 7, week: '2026-12-27', holiday: '2026-12-25', duel: { decks: [], names: [], sel: 0, won: BOSS + 1, daily: '2026-12-27', seen: {}, v: 2 } });
  clock(ms(2026, 12, 27, 1, 30), set => {
    importJSON(backup(g, smokes)); update();
    same(state.game, goOn(ms(2026, 12, 27, 1, 30)), 'at night');
    assert.equal(countOn('2026-12-26'), 2); assert.equal(weekOffer(), null); assert.equal(holidayToday(), null);
    for (const t of [ms(2026, 12, 27, 1, 30), ms(2026, 12, 27, 4, 1), ms(2026, 12, 28, 3)]) {
      set(t); update();
      assert.equal(rewardState(state.game.duel, BOSS, dayOf(t)), 'done'); assert.equal(weekOffer(), null); assert.equal(state.game.extra, 7);
    }
    set(ms(2026, 12, 28, 4)); update();
    assert.equal(rewardState(state.game.duel, BOSS, dayOf(Date.now())), 'daily'); assert.equal(state.game.extra, 7);
  });
  // Monday at 1, the Sunday not chosen: already paid by the old rule it is not asked again, else it can still be chosen.
  clock(ms(2026, 12, 28, 1), () => {
    importJSON(backup({ ...g, week: '2026-12-27', skip: { day: '2026-12-27', packs: 3 } }, smokes)); update();
    assert.equal(weekOffer(), null); assert.equal(state.game.extra, 7);
    importJSON(backup({ ...g, week: '2026-12-20' }, smokes)); update();
    assert.equal(weekOffer().day, '2026-12-27'); assert.equal(state.game.extra, 7);
  });
});

test('a game begun tonight, before the change: today is counted, what was smoked before the game stays free', () => {
  const start = ms(2026, 12, 15, 0, 30), { g, smokes, goOn } = oldGame(start, [{ t: start + HOUR / 2, add: start + HOUR / 2 }], start + HOUR, 10, '2026-12-15');
  clock(ms(2026, 12, 15, 2), set => {
    importJSON(backup(g, [ms(2026, 12, 14, 18), ...smokes], { start: '2026-12-15' })); update();
    same(state.game, goOn(Date.now()), 'tonight');
    assert.equal(state.cfg.start, '2026-12-14'); assert.equal(savings().days, 1);
    const pen = state.game.pen;
    addSmoke(Date.now());
    assert.ok(state.game.pen > pen);                            // it counts, with the evening's
    assert.equal(ctx.charge('2026-12-14').n, 3);
    assert.ok(pending(state.game) >= 0);
  });
});

test('a time typed in the day sheet: by day, the hours before 4 in today are the night just gone', () => {
  const day = '2026-12-10', at15 = ms(2026, 12, 10, 15);
  assert.equal(typedMoment(day, '02:00', at15), ms(2026, 12, 10, 2));       // the day before's
  assert.equal(dayOf(typedMoment(day, '02:00', at15)), '2026-12-09');
  assert.equal(typedMoment(day, '14:00', at15), ms(2026, 12, 10, 14));
  assert.equal(typedMoment(day, '16:00', at15), null);                      // still to come
  assert.equal(typedMoment('2026-12-08', '02:00', at15), ms(2026, 12, 9, 2)); // a past day: the night that ends it
  assert.equal(typedMoment(day, '02:00', ms(2026, 12, 11, 1, 30)), null);   // at 1:30 at night, 2:00 is to come
  assert.equal(typedMoment(day, '01:00', ms(2026, 12, 11, 1, 30)), ms(2026, 12, 11, 1));
});
