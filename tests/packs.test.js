// The pack timer (packs.js): penalties, refunds, caps, welcome packs, and how its time is shown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, tick, pending, toOpen, packsOpened, hoursToNext, takePack, owed, progress, dayPenalty, cigPenalty } from '../js/packs.js';
import { BASE_H, MAX_PENDING, MAX_TIMER_H, MAX_CIG_H, WELCOME_PACKS } from '../js/appsettings.js';
import { HOUR, fmtDur } from '../js/util.js';
import { world, T0, at, fresh, close, cost } from './world.js';

test('one pending pack, then a pack every 6 hours', () => {
  const w = world(); const g = fresh(T0, w);
  assert.equal(pending(g), 1);
  tick(g, at(5.9), w.ctx); assert.equal(pending(g), 1);
  tick(g, at(6), w.ctx); assert.equal(pending(g), 2);
  tick(g, at(12.5), w.ctx); assert.equal(pending(g), 3);
  close(hoursToNext(g), 5.5);
});

test('each cigarette of the day costs more than the one before, up to 12h; the average costs 12h', () => {
  close(dayPenalty(10, 10), 12);
  close(dayPenalty(1, 10) * 60, 39.6);                       // the 1st: 40 min (72 flat)
  close((dayPenalty(10, 10) - dayPenalty(9, 10)) * 60, 104.4); // the 10th: 1h44
  close(dayPenalty(6, 6), 12);
  for (let i = 1; i < 30; i++) {
    const a = cost(i + 1) - cost(i), b = cost(i) - cost(i - 1);
    assert.ok(a > b || a === MAX_CIG_H); assert.ok(a <= MAX_CIG_H);
  }
  close(cigPenalty(7, 6), 2 * (1 / 2 + 6.5 / 6));             // 3h10 by the curve, not capped
  close(cigPenalty(34, 6), MAX_CIG_H);                       // 12h10 by the curve
  close(dayPenalty(1, 1), 12); close(dayPenalty(2, 2), 12);  // a low average: a day at it still costs 12h
  close(dayPenalty(2, 1), 24); close(dayPenalty(5, 5), 12);
  close(dayPenalty(3, 0), dayPenalty(3, 1));                 // no average: like 1
});

test('a deleted cigarette gives back what it cost when recorded, even after the average changed', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  w.smokes.push(at(1), at(1)); tick(g, at(1), w.ctx);
  close(owed(g), cost(2));
  w.ctx.media = 1;                                           // now each would cost MAX_CIG_H
  w.smokes.push(at(1)); tick(g, at(1), w.ctx);
  close(owed(g), cost(2) + MAX_CIG_H);
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), cost(2));
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), cost(1));   // its own price, not MAX_CIG_H
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 0);
  close(hoursToNext(g), BASE_H - 1);
});

test('days charged before the per-cigarette history: each cigarette gives back its share', () => {
  const w = world(1); const g = fresh(T0, w); g.opened = g.earned;
  w.smokes.push(at(1), at(1)); tick(g, at(1), w.ctx);
  // As the old curve charged them at average 1: 12h, then 24h of which only 12h fitted in the caps.
  g.charged['2026-12-20'] = { n: 2, s: [[12, 0], [12, 12]] };
  g.pen = 6; g.debt = 18; g.prog = -6 + 1;
  tick(g, at(1), w.ctx);
  assert.equal(g.charged['2026-12-20'].cig.length, 2);
  close(g.charged['2026-12-20'].cig[0], 12); close(g.charged['2026-12-20'].cig[1], 12);
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 12);
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 0);
  close(hoursToNext(g), BASE_H - 1);
  w.smokes.push(at(1)); tick(g, at(1), w.ctx); close(owed(g), MAX_CIG_H);    // a new one costs MAX_CIG_H
});

test('a cigarette pushes the timer back and can create debt', () => {
  const w = world(6); const g = fresh(T0, w);
  tick(g, at(5.5), w.ctx);               // 30 min to the next pack
  w.smokes.push(at(5.5)); tick(g, at(5.5), w.ctx);
  close(hoursToNext(g), 0.5 + cost(1));
  w.smokes.push(at(5.5), at(5.5), at(5.5)); tick(g, at(5.5), w.ctx);
  close(g.prog, 5.5 - 6);                // 4 cigarettes = 6.67h, 6h on this pack: debt
  close(hoursToNext(g), MAX_TIMER_H - 5.5);
  close(owed(g), cost(4));
});

test('smoking exactly the average yields 2 packs a day, a smoke-free day yields 4', () => {
  const d2 = new Date(2026, 11, 21, 4).getTime(), d3 = d2 + 24 * HOUR;
  const w = world(6); const g = newGame(d2, w.ctx); g.opened = g.earned;
  for (let i = 0; i < 6; i++) { const t = d2 + (i * 4 + 1) * HOUR; tick(g, t, w.ctx); w.smokes.push(t); tick(g, t, w.ctx); g.opened = g.earned; }
  tick(g, d3, w.ctx);
  assert.equal(g.earned, 2);
  const w2 = world(6);
  const g2 = newGame(d2, w2.ctx); g2.opened = g2.earned;
  tick(g2, d3, w2.ctx);
  assert.equal(pending(g2), 4);
});

test("time passed always counts: the user's example", () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  w.smokes.push(at(1)); tick(g, at(1), w.ctx);
  close(hoursToNext(g), 5 + cost(1));    // timer of 6h + penalty, 1h already passed
  close(progress(g), 1 / (6 + cost(1)));
});

test('one pack never takes more than 12h: the excess moves to the next packs', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  for (let i = 0; i < 5; i++) w.smokes.push(at(1));   // 9h10 of penalty
  tick(g, at(1), w.ctx);
  close(hoursToNext(g), MAX_TIMER_H - 1);
  close(owed(g), cost(5));
  tick(g, at(12), w.ctx); assert.equal(pending(g), 1);
  close(hoursToNext(g), BASE_H + cost(5) - 6);  // the next pack takes what is left
  close(owed(g), cost(5) - 6);
});

test('penalty beyond 4 packs is dropped', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  for (let i = 0; i < 18; i++) w.smokes.push(at(1));  // 72h of penalty
  tick(g, at(1), w.ctx);
  close(owed(g), MAX_PENDING * (MAX_TIMER_H - BASE_H));
  close(hoursToNext(g), MAX_TIMER_H - 1);
  tick(g, at(1 + 4 * MAX_TIMER_H), w.ctx);
  assert.equal(pending(g), 4); close(owed(g), 0);
});

test('a refund gives back what the day added, never more', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  for (let i = 0; i < 18; i++) w.smokes.push(at(1));  // 72h, only 24h counted
  tick(g, at(1), w.ctx);
  w.smokes.length = 0; tick(g, at(1), w.ctx);         // all deleted: 24h back, not 72h
  close(owed(g), 0); close(hoursToNext(g), BASE_H - 1);
  const w2 = world(6); const g2 = fresh(T0, w2); g2.opened = g2.earned;
  w2.smokes.push(at(1)); tick(g2, at(1), w2.ctx);
  tick(g2, at(9), w2.ctx); assert.equal(pending(g2), 1);  // the penalty was served with that pack
  w2.smokes.pop(); tick(g2, at(9), w2.ctx);
  close(hoursToNext(g2), 3);                               // served already: back as progress
});

test('adding many cigarettes and deleting them changes nothing, even with yesterday\'s penalty waiting', () => {
  // Yesterday heavy (penalty on this pack and the next ones), a few today, then +20 and -20 one at a time.
  const play = trick => {
    const w = world(6); const g = fresh(T0, w);
    for (const h of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) { w.smokes.push(at(h)); tick(g, at(h), w.ctx); }
    for (const h of [25, 26]) { w.smokes.push(at(h)); tick(g, at(h), w.ctx); }
    tick(g, at(27), w.ctx);
    if (trick) {
      for (let i = 0; i < 20; i++) { w.smokes.push(at(27)); tick(g, at(27), w.ctx); }
      for (let i = 0; i < 20; i++) { w.smokes.pop(); tick(g, at(27), w.ctx); }
    }
    const state = { prog: g.prog, pen: g.pen, debt: g.debt, pending: pending(g) };
    const arrivals = [];
    for (let h = 28; h <= 27 + 72; h++) { tick(g, at(h) + 1000, w.ctx); while (pending(g) > 0) { arrivals.push(h); takePack(g); } }
    return { state, arrivals };
  };
  const a = play(false), b = play(true);
  for (const f of ['prog', 'pen', 'debt']) close(a.state[f], b.state[f]);
  assert.equal(a.state.pending, b.state.pending);
  assert.deepEqual(b.arrivals, a.arrivals);
  assert.ok(a.state.pen > 0);                     // yesterday's penalty really was waiting
});

test('undoing cigarettes dropped by the caps gives nothing back', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  for (let i = 0; i < 10; i++) { w.smokes.push(at(1)); tick(g, at(1), w.ctx); }
  close(owed(g), 24);                                  // cost(9) = 22.5: the 10th adds only 1.5
  const before = owed(g);
  for (let i = 0; i < 3; i++) { w.smokes.push(at(1)); tick(g, at(1), w.ctx); }
  close(owed(g), before);                              // 3 more: dropped
  for (let i = 0; i < 3; i++) { w.smokes.pop(); tick(g, at(1), w.ctx); }
  close(owed(g), before);                              // undone: nothing back
  w.smokes.pop(); tick(g, at(1), w.ctx);
  close(owed(g), cost(9));                             // the 10th: only the 1.5 it added
  w.smokes.length = 0; tick(g, at(1), w.ctx);
  close(owed(g), 0);
  close(hoursToNext(g), BASE_H - 1);
});

test('a cigarette added then undone on the first day gives its penalty back', () => {
  const w = world(6); w.smokes.push(at(-1), at(-1)); const g = fresh(T0, w); // 2 before the game
  w.smokes.push(at(1)); tick(g, at(1), w.ctx);
  close(owed(g), cost(3) - cost(2));
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 0);
  w.smokes.pop(); tick(g, at(1), w.ctx); close(owed(g), 0);  // before the game: nothing back
  close(hoursToNext(g), BASE_H - 1);
});

test('a game saved before the caps keeps its debt within them', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  delete g.pen; delete g.debt; g.prog = -40;
  tick(g, T0, w.ctx);
  close(owed(g), 24); close(hoursToNext(g), MAX_TIMER_H);
});

test('clock stops at 4 pending, smoking still adds debt', () => {
  const w = world(6); const g = fresh(T0, w);
  tick(g, at(18), w.ctx); assert.equal(pending(g), MAX_PENDING);
  assert.equal(hoursToNext(g), null);
  tick(g, at(20), w.ctx); close(g.prog, 0);
  w.smokes.push(at(20)); tick(g, at(20), w.ctx); close(g.prog, -cost(1));
  takePack(g); tick(g, at(21), w.ctx);
  close(g.prog, 1 - cost(1));                      // the 2h paused were not counted
});

test('an unrecorded day counts as zero: nothing is charged when it ends', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, new Date(2026, 11, 21).getTime(), w.ctx);
  close(g.prog, 4); close(owed(g), 0);   // 16h -> 2 packs + 4h
});

test('a cigarette added to a past day is charged when added, and refunded when deleted', () => {
  const w = world(6); const g = fresh(T0, w);
  const mid = new Date(2026, 11, 21, 9).getTime();
  const total = () => g.earned * BASE_H + g.prog - g.debt; // progress including packs earned
  tick(g, mid, w.ctx); const p = total();
  w.smokes.push(at(2)); tick(g, mid, w.ctx);   // a smoke on Sunday, added on Monday
  close(total() - p, -cost(1));
  w.smokes.pop(); tick(g, mid, w.ctx);
  close(total() - p, 0);
});

test('a game saved before the extra packs: estimated days stay served, the bonus starts next Sunday', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  delete g.extra; delete g.xOpened; delete g.week; delete g.minBase;
  g.charged['2026-12-19'] = { n: 0, est: true, s: [[12, 0]] };
  const mon = new Date(2026, 11, 21, 9).getTime();
  tick(g, mon, w.ctx);
  assert.equal(g.extra, 0); assert.equal(g.week, '2026-12-20'); assert.equal(g.minBase, 6);
  assert.deepEqual(g.charged['2026-12-19'], { n: 0, cig: [] });
  close(owed(g), 0);                     // no refund for the estimate
});

test('days before the start date are neither charged nor refunded', () => {
  const w = world(6); const g = fresh(T0, w); g.opened = g.earned;
  tick(g, at(1), w.ctx);
  w.smokes.push(at(1)); tick(g, at(1), w.ctx); close(owed(g), cost(1));
  w.start = '2026-12-21';                        // start moved to Monday
  w.smokes.push(at(1), at(1)); tick(g, at(1), w.ctx);
  close(owed(g), cost(1));                       // added on Sunday: no penalty
  w.smokes.length = 0; tick(g, at(1), w.ctx);
  close(owed(g), cost(1));                             // and no refund either
  tick(g, at(17), w.ctx); close(owed(g), 0);     // Sunday is not estimated when it ends
});

test('packs already earned are never taken back', () => {
  const w = world(6); const g = fresh(T0, w);
  tick(g, at(12), w.ctx); const e = g.earned;
  for (let i = 0; i < 30; i++) w.smokes.push(at(12));
  tick(g, at(12), w.ctx);
  assert.equal(g.earned, e);
  assert.ok(g.prog < 0);
});

test('welcome: 5 extra packs, the clock runs; timer packs are opened first', () => {
  const w = world(); const g = newGame(T0, w.ctx);
  assert.equal(pending(g), 0); assert.equal(g.extra, WELCOME_PACKS); assert.equal(toOpen(g), WELCOME_PACKS);
  close(hoursToNext(g), BASE_H);
  tick(g, at(6), w.ctx); assert.equal(pending(g), 1); assert.equal(toOpen(g), 6);
  takePack(g); assert.equal(pending(g), 0); assert.equal(g.extra, 5);
  takePack(g); assert.equal(g.extra, 4); assert.equal(packsOpened(g), 2);
  for (let i = 0; i < 4; i++) assert.ok(takePack(g));
  assert.equal(takePack(g), false);
});

test('a cigarette shows the same minutes when added and when deleted', () => {
  // Timer sums leave tiny errors around whole minutes: they must not add a minute to one side only.
  assert.equal(fmtDur(320.00000000000006 / 60), fmtDur(320 / 60));
  assert.equal(fmtDur(70 / 60 + 1e-12), fmtDur(70 / 60));
  assert.notEqual(fmtDur(70.5 / 60), fmtDur(70 / 60));      // a real half minute still rounds up
  for (let m = 0; m <= 24; m++) for (let n = 0; n < 20; n++) {
    const w = world(m); const g = fresh(T0, w);
    tick(g, at(1), w.ctx);                          // time passing is not part of the jump
    for (let i = 0; i < n; i++) { w.smokes.push(at(1)); tick(g, at(1), w.ctx); }
    const total = () => g.earned * BASE_H + g.prog - g.debt;
    let b = total(); w.smokes.push(at(1)); tick(g, at(1), w.ctx); const up = b - total();
    b = total(); w.smokes.pop(); tick(g, at(1), w.ctx); const down = total() - b;
    assert.equal(fmtDur(up), fmtDur(down), `media ${m}, cigarette ${n + 1}`);
  }
});
