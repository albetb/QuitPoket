// The player the tests are run with, the same at every run and for every version of the app: the whole collection but a
// few cards, three decks, every battle won, packs to open. In the page the clock starts from a fixed Wednesday (no
// Sunday choice, holiday or event on the way) and the random numbers from a fixed seed.

export const DAY = { y: 2026, m: 3, d: 11, h: 15 };           // Wednesday 11 March 2026, three in the afternoon
const HOUR = 3600000;
const key = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

// Cards by number (data/sostanze.json): a deck as heavy to draw as they come (three Legendaries: relief, sheen, large
// molecules) and worth exactly the 20 points of R6, used in the battles. The second deck of the player below is left
// over the points on purpose, as a deck saved before them.
export const DECK = [31, 80, 7, 57, 34, 82, 69, 101];
// Not in the collection: one Epic to craft (the last of the catalogue's), and a few more.
export const CRAFT = 109;
const MISSING = [2, 12, 45, 60, 88, CRAFT];

/** The app's saved state (store.js). gameVersion: packs.js GAME_VERSION of the version served (another starts over). */
export function world(gameVersion) {
  const now = new Date(DAY.y, DAY.m - 1, DAY.d, DAY.h).getTime(), smokes = [], charged = {};
  // 30 days of ten cigarettes, today's three.
  for (let d = 30; d >= 0; d--) {
    const day = new Date(DAY.y, DAY.m - 1, DAY.d - d, 8).getTime(), n = d ? 10 : 3;
    for (let i = 0; i < n; i++) smokes.push({ id: `s${d}-${i}`, t: day + i * 1.3 * HOUR });
    charged[key(day)] = { n, cig: Array(n).fill(0) };
  }
  const start = new Date(DAY.y, DAY.m - 1, DAY.d - 30, 8).getTime();
  const coll = {};
  for (let id = 1; id <= 111; id++) if (!MISSING.includes(id)) coll[id] = 2;
  return {
    smokes, free: {}, setup: { done: true, packsIntro: true },
    cfg: { price: 6, perPack: 20, base: 10, base0: 10, start: key(start), prices: [] },
    game: {
      v: gameVersion, start, last: now, prog: 2, pen: 1, debt: 0, earned: 40, opened: 38, lastSeenEarned: 40,
      extra: 30, xOpened: 20, charged, dust: 9000, coll, seen: {}, topGiven: true, dry: 0, reset: 1,
      week: '2026-03-08', minBase: 10, maxBase: 10,
      duel: {
        v: 2, sel: 0, won: 9, daily: '', names: ['Prova', '', ''],
        decks: [DECK, [9, 17, 25, 28, 33, 36, 38, 55], [34, 3, 4, 5, 6, 15, 16, 27]],
        seen: { tab: true, deck: true, learn: true, redo: true, tie: true, pvp: true },
      },
    },
  };
}

/** Runs in the page before the app: the state, the clock, the random numbers. `keys`: { localStorage key: value }. */
export function prepare(keys, start, seed) {
  if (!location.protocol.startsWith('http')) return;
  if (!sessionStorage.perf) { sessionStorage.perf = 1; for (const [k, v] of Object.entries(keys)) localStorage.setItem(k, v); }
  const Real = Date, t0 = performance.now();
  let stop = null;
  const now = () => stop ?? Math.floor(start + performance.now() - t0);
  class Fixed extends Real {
    constructor(...a) { if (a.length) super(...a); else super(now()); }
    static now() { return now(); }
  }
  globalThis.Date = Fixed;
  // mulberry32
  let s = seed;
  Math.random = () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  // The app redraws everything every 30 s: not in the middle of a measure, only when a scene asks for it (tick).
  const every = globalThis.setInterval, later = globalThis.setTimeout, slow = [];
  let speed = 1;
  globalThis.setInterval = (fn, ms, ...a) => ms >= 30000 ? (slow.push(fn), 0) : every(fn, ms, ...a);
  globalThis.setTimeout = (fn, ms = 0, ...a) => later(fn, ms / speed, ...a);
  globalThis.__perf = {
    /** The random numbers start over from here: what comes next is the same however many were drawn before. */
    seed(n) { s = n; },
    /** The clock stands still (a battle takes its seed from it too) or goes on. */
    freeze(on) { stop = on ? start : null; },
    /** What the app does every 30 s, now. */
    tick() { for (const fn of slow) fn(); },
    /** The app's pauses this many times shorter (app.mjs fast: the animations too). */
    speed(n) { speed = n; },
  };
}
