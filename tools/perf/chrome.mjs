// Chrome (or Edge) driven through the DevTools Protocol, with no dependency: Node's own WebSocket.
// Every launch() is a new browser with a new, empty profile: nothing drawn, compiled or cached by the run before.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLACES = [
  process.env.CHROME,
  ...[process.env.LOCALAPPDATA, process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)']].filter(Boolean)
    .flatMap(d => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];

/** The browser to use: the CHROME variable, else Chrome, else Edge, where they are usually installed. */
export function findChrome() {
  // Chrome in any place before Edge in any place: the two can give different numbers.
  const found = PLACES.filter(p => p && existsSync(p)).sort((a, b) => /msedge/.test(a) - /msedge/.test(b));
  if (!found.length) throw new Error('Non trovo Chrome: indica il percorso nella variabile CHROME.');
  return process.env.CHROME && existsSync(process.env.CHROME) ? process.env.CHROME : found[0];
}

const FLAGS = [
  '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--disable-component-update', '--disable-sync', '--mute-audio',
  // Nothing from the network: only the app, from its local server (a version from before 1/1/2027, with its font from Google,
  // is drawn with the system font).
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
  // A page in a window that is not looked at is drawn as one that is.
  '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling',
  // The programs the graphics card compiles are not kept on disk: every run pays for them, as the first time on a phone.
  '--disable-gpu-shader-disk-cache',
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

// The browsers open now, or whose files are still there ({ proc, dir }): if the tests are stopped halfway (Ctrl+C) none is left running, nor its files.
const running = new Set();
process.on('exit', () => {
  for (const b of running) b.proc.kill();
  for (const b of running) try { rmSync(b.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* still locked: it is in the temporary folder */ }
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(130));

/** Start a browser. show: with its window. Returns { page(), close(), born } (born: when it started, Date.now()). */
export async function launch({ show = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'qp-perf-'));
  const proc = spawn(findChrome(), [...(show ? [] : ['--headless=new']), ...FLAGS, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  const me = { proc, dir }, born = Date.now();
  let dead = false;
  running.add(me);
  proc.on('exit', () => { dead = true; });
  const cleanUp = async () => {
    // Its files stay locked for a moment after it has gone.
    // (on a busy computer a long one: then it is left to the end of the tests, above).
    for (let i = 0; i < 20; i++) { try { rmSync(dir, { recursive: true, force: true }); running.delete(me); return; } catch { await sleep(100); } }
  };
  try {
    const file = join(dir, 'DevToolsActivePort');
    for (let i = 0; ; i++) {
      if (existsSync(file) && readFileSync(file, 'utf8').includes('\n')) break;
      if (dead || i > 400) throw new Error('Chrome non è partito.');
      await sleep(25);
    }
    const [port, path] = readFileSync(file, 'utf8').trim().split('\n');
    const cdp = await connect(`ws://127.0.0.1:${port}${path}`);
    return {
      born,
      page: () => openPage(cdp),
      async close() {
        await Promise.race([cdp.send('Browser.close').catch(() => {}), sleep(1000)]);
        for (let i = 0; i < 80 && !dead; i++) await sleep(25);
        if (!dead) proc.kill();
        cdp.close();
        await cleanUp();
      },
    };
  } catch (e) { proc.kill(); await cleanUp(); throw e; }
}

/** The protocol: send(method, params, session) and on(method, fn, session). */
async function connect(url) {
  const ws = new WebSocket(url), waiting = new Map(), listeners = new Set();
  let id = 0;
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Chrome non risponde.')); });
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const w = waiting.get(d.id);
      waiting.delete(d.id);
      if (d.error) w?.no(new Error(`${w.method}: ${d.error.message}`)); else w?.ok(d.result);
    } else for (const l of listeners) if (l.method === d.method && l.session === d.sessionId) l.fn(d.params);
  };
  ws.onclose = () => { for (const w of waiting.values()) w.no(new Error('Chrome si è chiuso.')); waiting.clear(); };
  return {
    send: (method, params = {}, sessionId = undefined) => new Promise((ok, no) => {
      waiting.set(++id, { ok, no, method });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    }),
    on(method, fn, session) { const l = { method, fn, session }; listeners.add(l); return () => listeners.delete(l); },
    close: () => ws.close(),
  };
}

/** A page: send and on of its session. */
async function openPage(cdp) {
  const { targetInfos } = await cdp.send('Target.getTargets');
  const { targetId } = targetInfos.find(t => t.type === 'page');
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  return { send: (m, p) => cdp.send(m, p, sessionId), on: (m, f) => cdp.on(m, f, sessionId) };
}
