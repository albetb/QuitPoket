// Plays the scenes, on one version of the app or on two in turn, and collects their numbers.
//
// Getting a scene ready (starting a browser, the app, reaching the point) is not measured: a few at a time. The measures
// are taken one by one, with nothing else going on: together they came out up to twice as long (measured).
import { cpus } from 'node:os';
import { openApp, SLOW } from './app.mjs';
import { measure } from './trace.mjs';
import { compare, unclear, newOnMain } from './compare.mjs';

const TOGETHER = 4;  // browsers open at once
const FIRST = 2;     // runs of each version for every scene
const MORE = 6;      // ...and in all for those whose numbers are not clear, or seem to have changed
// A few seconds after it starts, Chrome keeps every processor busy for about a second with chores of its own (measured:
// a scene played meanwhile took up to 2.8 times as long): no measure before this age.
const GROWN = 6000;
const CALM = .25;    // share of the processors in use under which the computer is quiet
const PATIENCE = 20000; // ms it is waited for: then the measure is taken anyway
const NOISY = .4;    // ...in use on average during a measure, over which something else was going on: played again
const AGAIN = 2;     // times at most, also for one that did not end as it should (on a busy computer a tap can come late)

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** The computer's processors, watched all along: busy(ms), the share of them in use in the last `ms`. */
function watchLoad() {
  const read = () => cpus().reduce((a, { times: t }) => ({ at: a.at, idle: a.idle + t.idle, all: a.all + t.idle + t.user + t.sys + t.irq + t.nice }), { at: Date.now(), idle: 0, all: 0 });
  const seen = [read()];
  const timer = setInterval(() => { seen.push(read()); if (seen.length > 400) seen.shift(); }, 100);
  return {
    busy(ms) {
      const z = seen.at(-1), a = seen.findLast(s => s.at <= z.at - ms) || seen[0];
      return z.all > a.all ? 1 - (z.idle - a.idle) / (z.all - a.all) : 1;
    },
    stop: () => clearInterval(timer),
  };
}

/** Open the app and bring it to where the scene starts. Returns { scene, app, at } or { scene, error }. */
async function prepare(scene, server) {
  let app;
  try {
    app = await openApp(server, scene);
    return { scene, app, at: await scene.ready?.(app) };
  } catch (e) { await app?.close(); return { scene, error: e.message }; }
}

/** Play it, once the computer is quiet. Returns { metrics, notes, busy } (and with keep the trace and a picture of the
 *  end) or { error }. */
async function play({ scene, app, at, error }, load, keep) {
  if (error) return { error };
  try {
    for (const end = Date.now() + PATIENCE; load.busy(500) > CALM && Date.now() < end;) await sleep(100);
    const t0 = Date.now(), trace = await app.record(() => scene.play(app, at)), busy = load.busy(Date.now() - t0);
    if (app.errors.length) throw new Error(`errore nella pagina: ${app.errors[0]}`);
    if (!await app.run(scene.after)) throw new Error('alla fine la schermata non è quella attesa');
    const { metrics, notes } = measure(trace, { slow: SLOW });
    metrics.nodes = await app.run(() => document.getElementsByTagName('*').length);
    return { metrics, notes, busy, ...(keep ? { trace, shot: await app.shot() } : {}) };
  } catch (e) { return { error: e.message }; }
}

/** jobs: [{ scene, server, done(result) }], in order. A run that was disturbed, or went wrong, is played again at the end. */
async function playAll(jobs, load, keep) {
  const queue = [...jobs];
  while (queue.length) {
    const group = queue.splice(0, TOGETHER), ready = await Promise.all(group.map(j => prepare(j.scene, j.server)));
    const young = Math.max(0, ...ready.map(r => r.app ? r.app.born + GROWN - Date.now() : 0));
    if (young) await sleep(young);
    for (const [k, r] of ready.entries()) {
      const job = group[k], res = await play(r, load, keep);
      if ((res.error || res.busy > NOISY) && (job.again ?? 0) < AGAIN) queue.push({ ...job, again: (job.again ?? 0) + 1 });
      else job.done(res);
    }
    // Closing them is work for the computer too: when nothing is being measured.
    await Promise.all(ready.map(r => r.app?.close()));
  }
}

/**
 * Play `scenes` on `now` and, if there is one, on `before` (two servers, server.mjs). Every scene FIRST times on each,
 * in turn; those with something not the same go on up to MORE. runs: a fixed number instead. progress(n, of): scenes
 * played. Returns [{ scene, now: [{ metrics, notes }], before, broken: { now, before } (why it could not be played) }].
 */
export async function runScenes(scenes, { now, before = null, runs = 0, keep = false, progress = () => {} }) {
  const all = scenes.map(scene => ({ scene, now: [], before: [], broken: {} })), load = watchLoad();
  let played = 0, total = 0;
  const round = async (list, from, to) => {
    const jobs = [];
    for (let i = from; i < to; i++) for (const r of list) {
      // Now one first, now the other: what changes with time (the computer getting hot) weighs on both.
      const both = before ? i % 2 ? [['now', now], ['before', before]] : [['before', before], ['now', now]] : [['now', now]];
      for (const [side, server] of both) jobs.push({
        scene: r.scene, server,
        done(res) { if (res.error) r.broken[side] ??= res.error; else r[side].push(res); progress(++played, total); },
      });
    }
    total += jobs.length;
    await playAll(jobs, load, keep);
  };
  // Something not the same (a number, an animation newly on the main thread): more runs tell a change from chance.
  const doubt = r => r.now.length && r.before.length && !r.broken.now && !r.broken.before
    && (unclear(compare(r.before.map(x => x.metrics), r.now.map(x => x.metrics))) || newOnMain(r.before.map(x => x.notes), r.now.map(x => x.notes)).length > 0);
  try {
    await round(all, 0, runs || FIRST);
    if (!runs && before) await round(all.filter(doubt), FIRST, MORE);
  } finally { load.stop(); }
  return all;
}
