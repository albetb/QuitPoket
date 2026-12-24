// The app open in a browser as on a phone, and the finger that uses it: what the scenes (scenes.mjs) are written with.
import { launch } from './chrome.mjs';
import { world, prepare, DAY } from './world.mjs';

const PHONE = { width: 390, height: 844, deviceScaleFactor: 3, mobile: true };
export const SLOW = 4;       // the processor this many times slower than the computer's: about a mid-range phone
const FINGER = 1000 / 120;   // ms between two points of a moving finger: at least one for every frame
const SETTLE = 700;          // ms of quiet before the measure starts

// What the browser writes down while a scene is played (trace.mjs reads it): no more than what is read, as writing it
// down is work too.
const CATEGORIES = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'blink.user_timing', 'blink.animations', 'viz'];

const sleep = ms => new Promise(r => setTimeout(r, ms));
/** Wait until `t` (performance.now()), to a fraction of a ms: Node's timers on Windows can be 15 ms late. */
async function until(t) {
  if (t - performance.now() > 40) await sleep(t - performance.now() - 30);
  while (performance.now() < t) await new Promise(setImmediate);
}

/** Open the app served by `server` (server.mjs) in a new browser. hash: the tab. edit(state): changes the starting state. */
export async function openApp(server, { hash = '', edit = null, show = false } = {}) {
  const browser = await launch({ show });
  try {
    const page = await browser.page(), errors = [];
    page.on('Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.exception?.description || e.exceptionDetails.text));
    for (const d of ['Page', 'Runtime', 'HeapProfiler', 'Animation']) await page.send(d + '.enable');
    await page.send('Emulation.setDeviceMetricsOverride', PHONE);
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }, { name: 'prefers-color-scheme', value: 'light' }] });
    const version = Number(/GAME_VERSION\s*=\s*(\d+)/.exec(await server.read('js/packs.js'))?.[1]);
    const state = world(version);
    edit?.(state);
    const start = new Date(DAY.y, DAY.m - 1, DAY.d, DAY.h).getTime();
    const keys = { 'sig-tracker-v1': JSON.stringify(state), 'qp-lang': 'it', 'sig-theme': 'light' };
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `(${prepare})(${JSON.stringify(keys)},${start},7)` });
    const app = makeApp(page, errors, browser);
    await page.send('Page.navigate', { url: server.url + hash });
    // The tabs are unlocked once the catalogue has arrived and everything has been drawn.
    await app.until(() => document.readyState === 'complete' && document.getElementById('duelTab')?.getAttribute('aria-disabled') === 'false', 'l\'app non si è avviata');
    return app;
  } catch (e) { await browser.close(); throw e; }
}

function makeApp(page, errors, browser) {
  let quick = false;
  const app = {
    errors,
    born: browser.born,
    close: () => browser.close(),
    wait: sleep,
    /** Pauses and animations eight times faster (on) or as they are: to get through the turns before the one to
     *  measure. Never while measuring. */
    async fast(on) {
      quick = on;
      await app.run(n => __perf.speed(n), on ? 8 : 1);
      await page.send('Animation.setPlaybackRate', { playbackRate: on ? 8 : 1 });
    },
    /** Run fn(...args) in the page and return what it returns. While measuring only what is itself to be measured. */
    async run(fn, ...args) {
      const r = await page.send('Runtime.evaluate', { expression: `(${fn})(${args.map(a => JSON.stringify(a)).join()})`, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    /** Wait until fn(...args) is true in the page, or throw `why`. */
    async until(fn, why, ...args) {
      for (const end = Date.now() + 15000; Date.now() < end; await sleep(30)) {
        try { if (await app.run(fn, ...args)) return; } catch (e) { if (!/context|navigat/i.test(e.message)) throw e; }
      }
      throw new Error(`${why || fn}${errors.length ? ` (errore nella pagina: ${errors[0]})` : ''}`);
    },
    /** Where an element is on the screen: its point (fx, fy), as shares of its size. It must be there and not covered. */
    async at(sel, fx = .5, fy = .5) {
      const p = await app.run((sel, fx, fy) => {
        const el = document.querySelector(sel), r = el?.getBoundingClientRect();
        if (!r?.width) return 'non c\'è';
        const x = r.left + r.width * fx, y = r.top + r.height * fy, top = document.elementFromPoint(x, y);
        return top && (el.contains(top) || top.contains(el)) ? { x, y } : `è coperto${top ? ` da ${top.id || top.className || top.tagName}` : ' o fuori dallo schermo'}`;
      }, sel, fx, fy);
      if (typeof p === 'string') throw new Error(`${sel} ${p}`);
      return p;
    },
    /** A tap at a point, or on an element (then not while measuring: finding it is work for the page). */
    async tap(p) {
      if (typeof p === 'string') p = await app.at(p);
      await touch('touchStart', p);
      if (!quick) await sleep(30); // made fast, the app would take these ms for a finger held down
      await touch('touchEnd');
    },
    /** The finger goes down at the first point, through the others in `ms`, at an even speed, and lifts (hold: it stays
     *  still that long before). Straight lines between the points. */
    async drag(points, ms, { hold = 0 } = {}) {
      const len = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y)), all = len.reduce((a, b) => a + b, 0);
      const along = u => {
        let d = u * all;
        for (let i = 0; i < len.length; i++) {
          if (d <= len[i] || i === len.length - 1) { const k = len[i] ? Math.min(1, d / len[i]) : 1; return { x: points[i].x + (points[i + 1].x - points[i].x) * k, y: points[i].y + (points[i + 1].y - points[i].y) * k }; }
          d -= len[i];
        }
      };
      await touch('touchStart', points[0]);
      const t0 = performance.now(), sent = [];
      for (let t = FINGER; t <= ms; t += FINGER) { await until(t0 + t); sent.push(touch('touchMove', along(t / ms))); }
      if (hold) await sleep(hold);
      await Promise.all(sent);
      await touch('touchEnd');
    },
    /** The page's trace while play() runs, after a moment of quiet, on a slow processor. */
    async record(play) {
      await page.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
      await page.send('HeapProfiler.collectGarbage');
      const events = [], off = page.on('Tracing.dataCollected', e => { for (const x of e.value) events.push(x); });
      await page.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: CATEGORIES } });
      await sleep(SETTLE);
      await app.run(() => { performance.mark('perf:start'); });
      await play();
      await app.run(() => { performance.mark('perf:end'); });
      const done = new Promise(r => { const stop = page.on('Tracing.tracingComplete', () => { stop(); r(); }); });
      await page.send('Tracing.end');
      await done;
      off();
      await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      return events;
    },
    /** A picture of the page (PNG, base64), to see what a scene does. */
    shot: async () => (await page.send('Page.captureScreenshot', { format: 'png' })).data,
  };
  const touch = (type, p) => page.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  return app;
}
