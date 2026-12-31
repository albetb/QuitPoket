// The timer jump shown after a change (actions.change): only the change counts, not the time it took.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

const { state } = await import('../js/store.js');
const { saveCfg, addSmoke, delSmoke, onTimerJump, update, weekOffer, weekShown, chooseWeek } = await import('../js/actions.js');
const { cigPenalty } = await import('../js/packs.js');

// A slow phone: every read of the clock is 10 ms later than the one before.
const realNow = Date.now;
let clock = new Date(2026, 11, 20, 8, 0).getTime();
Date.now = () => (clock += 10);

const jumps = [];
onTimerJump(d => jumps.push(d));

test('timer jump: saving unchanged settings moves nothing, a cigarette added and deleted gives back exactly its cost', () => {
  try {
    saveCfg({ ...state.cfg, base: 6 });            // first save: creates the game, no jump
    assert.deepEqual(jumps, []);

    saveCfg({ ...state.cfg });                     // nothing changed: no "−1 min"
    assert.deepEqual(jumps, []);

    addSmoke(Date.now());
    const id = state.smokes.at(-1).id;
    delSmoke(id);
    const pen = cigPenalty(1, 6);
    assert.equal(jumps.length, 2);
    assert.ok(Math.abs(jumps[0] + pen) < 1e-9, `added ${jumps[0]} != -${pen}`);
    assert.ok(Math.abs(jumps[1] - pen) < 1e-9, `deleted ${jumps[1]} != ${pen}`);
  } finally {
    Date.now = realNow;
  }
});

test('sunday choice: on screen it does not change, and left there past its end it is taken as "keep"', () => {
  let now = new Date(2026, 11, 26, 8, 0).getTime();   // Saturday
  Date.now = () => now;
  try {
    Object.assign(state, { smokes: [], free: {}, game: null, setup: { done: false, packsIntro: false } });
    saveCfg({ ...state.cfg, base: 6, start: '2026-12-26' });
    now = new Date(2026, 11, 27, 9, 0).getTime();
    addSmoke(now - 1000);
    const o = weekOffer();
    assert.ok(o.avg > 0);
    weekShown();
    now += 3 * 3600000; update();
    assert.equal(weekOffer(), o);
    const extra = state.game.extra;
    now = new Date(2026, 11, 28, 3, 59, 50).getTime(); update();
    assert.equal(weekOffer(), o);                      // still Sunday
    now = new Date(2026, 11, 28, 4, 0, 10).getTime();
    assert.equal(chooseWeek('down'), null);            // pressed just too late
    assert.equal(weekOffer(), null);
    assert.equal(state.game.extra, extra + o.keep);
    assert.equal(state.cfg.base, 6);
    update();
    assert.equal(state.game.extra, extra + o.keep);    // once only
  } finally {
    Date.now = realNow;
  }
});

test('average history and automatic notice: kept by the settings and by a backup, the notice told once', async () => {
  const { exportJSON, importJSON } = await import('../js/store.js');
  const { weekNews, weekNewsSeen } = await import('../js/actions.js');
  let now = new Date(2026, 11, 22, 8, 0).getTime();
  Date.now = () => now;
  try {
    Object.assign(state, { smokes: [], free: {}, game: null, setup: { done: false, packsIntro: false }, cfg: { price: 6, perPack: 20, base: 6, start: '' } });
    saveCfg({ ...state.cfg, start: '2026-12-22' });
    assert.deepEqual(state.cfg.bases, []);
    now = new Date(2026, 11, 27, 9, 0).getTime();
    update();
    chooseWeek('down');
    assert.deepEqual(state.cfg.bases, [{ to: '2026-12-27', base: 6 }]);
    saveCfg({ price: 7, perPack: 20, base: 99, start: '2026-12-22' });
    assert.deepEqual(state.cfg.bases, [{ to: '2026-12-27', base: 6 }]);
    assert.equal(weekNews(), 0);
    now = new Date(2027, 0, 4, 9, 0).getTime();        // the Sunday of 3 January gone by
    update();
    const n = weekNews();
    assert.ok(n > 0);
    const before = exportJSON();
    importJSON(before);
    update();
    assert.equal(weekNews(), n);
    assert.deepEqual(state.cfg.bases, [{ to: '2026-12-27', base: 6 }]);
    weekNewsSeen();
    importJSON(exportJSON());
    update();
    assert.equal(weekNews(), 0);
  } finally {
    Date.now = realNow;
  }
});

test('packs: an alternative Epic counts for the welcome one, an alternative Legendary is kept and resets the wait', async () => {
  const { openPack } = await import('../js/actions.js');
  const cat = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/sostanze.json', import.meta.url)));
  const rnd = Math.random, base = () => {
    Object.assign(state, { smokes: [], free: {}, game: null, setup: { done: false, packsIntro: false }, cfg: { price: 6, perPack: 20, base: 6, start: '' } });
    saveCfg({ ...state.cfg });
    state.game.extra = 10;
  };
  // The next pack: its slots drawn as said, then the first card of each pool.
  const open = (r4 = .9999, r5 = .9999) => { const q = [.5, .5, .5, r4, r5]; Math.random = () => q.shift() ?? 0; return openPack(cat).map(r => [r.card.rarity, r.card.ver || 0]); };
  const ALT_EPIC = .55, ALT_LEG = .52, SECRET = .5755; // slot 5: Legendary 1.5%, Epic 10%, Rare 40%, then the alternatives 1% and 5%, the secret .16%
  try {
    base();
    for (let i = 0; i < 4; i++) assert.deepEqual(open().at(-1), [1, 0]);
    assert.deepEqual(open().at(-1), [3, 0]);           // the fifth pack: a normal Epic
    for (let i = 0; i < 4; i++) assert.deepEqual(open().at(-1), [1, 0]);
    assert.equal(state.game.dry, 99);                  // the wait started from 90
    assert.deepEqual(open().at(-1), [4, 0]);           // the tenth: a normal Legendary
    assert.equal(state.game.dry, 0);
    base();
    const epic = 1000 + cat.find(c => c.rarity === 3).id;   // with these draws, the first alternative Epic of the catalogue
    assert.deepEqual(open(.9999, ALT_EPIC).at(-1), [3, 1]);
    assert.deepEqual(state.game.alt, { [epic]: 1 });
    assert.ok(epic in state.game.seen);
    open(); open(); open();
    assert.deepEqual(open().at(-1), [1, 0]);           // the fifth: an Epic has come already
    assert.deepEqual(open(.9999, ALT_LEG).at(-1), [4, 1]);
    assert.equal(state.game.dry, 0);
    base();
    open(); open(); open(); open();
    assert.deepEqual(open(.9999, .001).at(-1), [4, 0]); // better than the Epic of the fifth: it stays
    // The secret card stays in the pack that had to hold a Legendary, and starts the wait over.
    base();
    state.game.dry = 99;
    assert.deepEqual(open(.9999, SECRET).at(-1), [4, 2]);
    assert.equal(state.game.dry, 0);
    assert.deepEqual(state.game.alt, { 2080: 1 });
    assert.ok(2080 in state.game.seen);
  } finally { Math.random = rnd; }
});
