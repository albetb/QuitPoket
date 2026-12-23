// The timer jump shown after a change (actions.change): only the change counts, not the time it took.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

const { state } = await import('../js/store.js');
const { saveCfg, addSmoke, delSmoke, onTimerJump } = await import('../js/actions.js');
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
