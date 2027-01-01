// Reads a trace of the browser (the events of a scene) into numbers. Pure: tested in Node (tests/perf.test.js).
//
// Times are the processor time of the thread, not the clock's: what else the computer is doing does not change them.
// They are multiplied by how much the processor is slowed down (`slow`), so they read as the ms on a phone.

// What the main thread does, by kind: the names Chrome gives in the trace.
const KIND = {
  FunctionCall: 'js', FireAnimationFrame: 'js', FireIdleCallback: 'js', TimerFire: 'js', EventDispatch: 'js', EvaluateScript: 'js', RunMicrotasks: 'js',
  UpdateLayoutTree: 'style', Layout: 'layout', HitTest: 'layout',
  PrePaint: 'paint', Paint: 'paint', Layerize: 'paint', Commit: 'paint',
  MajorGC: 'gc', MinorGC: 'gc',
};
const FRAME = 1000 / 60;
const IDLE = .15; // share of the time under which a thread is doing nothing to speak of

/**
 * The numbers of a scene: the part of the trace between the marks perf:start and perf:end. slow: how many times the
 * processor was slowed down. Returns { [metric]: number } (the metrics are described in compare.mjs) and `notes`:
 * { functions: [[name, ms], …] the costliest pieces of JS, animations: [names of those Chrome runs on the main thread] }.
 */
export function measure(events, { slow = 1 } = {}) {
  const a = events.find(e => e.name === 'perf:start'), b = events.find(e => e.name === 'perf:end');
  if (!a || !b) throw new Error('Nella traccia mancano i segni di inizio e fine.');
  const names = new Map();
  for (const e of events) if (e.name === 'thread_name' && e.ph === 'M') names.set(`${e.pid}:${e.tid}`, e.args.name);
  const thread = e => names.get(`${e.pid}:${e.tid}`);
  // SVG pictures are documents of their own, with their own layouts: only the page's count as layouts of the page.
  const page = events.find(e => e.name === 'TracingStartedInBrowser' || e.name === 'TracingStartedInPage')?.args.data?.frames?.[0]?.frame;
  const mine = e => !page || !e.args?.beginData?.frame || e.args.beginData.frame === page;
  const inside = events.filter(e => e.ts >= a.ts && e.ts < b.ts);
  const main = inside.filter(e => e.pid === a.pid && e.tid === a.tid && e.ph === 'X').sort((x, y) => x.ts - y.ts || (y.dur || 0) - (x.dur || 0));
  const ms = e => (e.tdur ?? e.dur ?? 0) / 1000 * slow;

  const m = { work: 0, longest: 0, js: 0, style: 0, layout: 0, paint: 0, gc: 0, restyled: 0, layouts: 0, laid: 0, forced: 0, paints: 0, tiles: 0, gpu: 0, passes: 0, quads: 0, frames: 0, lost: 0, hole: 0 };

  // The main thread: nested events, each one's own time given to its kind.
  const open = [], fns = new Map();
  for (const e of main) {
    while (open.length && open.at(-1).end <= e.ts) open.pop();
    const kind = KIND[e.name], t = ms(e);
    if (e.name === 'RunTask') { m.work += t; m.longest = Math.max(m.longest, t); }
    if (e.name === 'UpdateLayoutTree' && mine(e)) m.restyled += e.args?.elementCount || 0;
    if (e.name === 'Layout' && mine(e)) { m.layouts++; m.laid += e.args?.beginData?.dirtyObjects || 0; }
    if (e.name === 'Paint') m.paints++;
    if (kind) {
      const up = open.findLast(o => o.kind);
      // Style or layout in the middle of a script: something was measured just after something was written.
      if ((kind === 'style' || kind === 'layout') && mine(e) && open.some(o => o.kind === 'js') && !open.some(o => o.kind === kind)
        && (e.name !== 'UpdateLayoutTree' || e.args?.elementCount > 0) && e.name !== 'HitTest') m.forced++;
      m[kind] += t;
      if (up) m[up.kind] -= t;
      if (e.name === 'FunctionCall' && !open.some(o => o.fn)) {
        const d = e.args?.data || {}, name = `${d.functionName || '(anonima)'} ${String(d.url || '').replace(/^.*?:\d+\//, '')}${d.lineNumber ? ':' + d.lineNumber : ''}`.trim();
        fns.set(name, (fns.get(name) || 0) + t);
      }
    }
    open.push({ end: e.ts + (e.dur || 0), kind, fn: e.name === 'FunctionCall' });
  }

  // The other threads: tiles redrawn, the graphics card's process, what is put together for each frame.
  let drawn = 0;
  for (const e of inside) {
    if (e.name === 'RasterTask' && e.pid === a.pid) m.tiles++;
    else if (e.name === 'RunTask' && thread(e) === 'CrGpuMain') m.gpu += (e.tdur || 0) / 1000;
    else if (e.name === 'DirectRenderer::DrawRenderPass') { m.passes++; m.quads += e.args?.NumberOfQuads || 0; }
    else if (e.name === 'DirectRenderer::DrawFrame' && e.ph === 'X') drawn++;
  }
  m.passes /= drawn || 1; m.quads /= drawn || 1;

  // The frames: those the screen should have had while something moved, and those it did not get. A row of them with both
  // the main thread and the graphics card's process idle was not held up by anything: an animation was running where it
  // is not seen (off the screen), and there was nothing new to show.
  const seen = inside.filter(e => e.name === 'PipelineReporter' && e.ph === 'b' && e.pid === a.pid).map(e => ({ ts: e.ts, ...e.args?.frame_reporter })).sort((x, y) => x.ts - y.ts);
  const tasks = inside.filter(e => e.name === 'RunTask' && e.ph === 'X' && ((e.pid === a.pid && e.tid === a.tid) || thread(e) === 'CrGpuMain'));
  const idle = (from, to) => tasks.reduce((t, e) => t + Math.max(0, Math.min(to, e.ts + (e.dur || 0)) - Math.max(from, e.ts)), 0) < IDLE * (to - from);
  let row = [];
  const close = () => {
    if (row.length >= 3 && idle(row[0], row.at(-1) + FRAME * 1000)) m.frames -= row.length;
    else { m.lost += row.length; m.hole = Math.max(m.hole, row.length * FRAME); }
    row = [];
  };
  for (const f of seen) {
    if (f.state === 'STATE_NO_UPDATE_DESIRED') continue;
    const bad = f.affects_smoothness && f.state !== 'STATE_PRESENTED_ALL';
    if (!bad && !f.state?.startsWith('STATE_PRESENTED')) continue;
    m.frames++;
    if (bad) row.push(f.ts); else close();
  }
  close();

  // The animations the compositor could not take, by element and name (0: it could; those with nothing to show too).
  // In the order of time: Chrome gives the id of an animation that is over to another one.
  const label = new Map(), slowOnes = new Set();
  for (const e of events.filter(e => e.name === 'Animation' && e.ts < b.ts).sort((x, y) => x.ts - y.ts)) {
    const d = e.args?.data, id = e.id2?.local;
    if (e.ph === 'b' && d?.nodeName) label.set(id, `${d.displayName || d.name || 'animazione'} su ${d.nodeName}`);
    if (e.ts >= a.ts && d?.compositeFailed && !HARMLESS.has(d.compositeFailed)) slowOnes.add(`${label.get(id) || '?'}${d.unsupportedProperties?.length ? ` (${d.unsupportedProperties.join(', ')})` : ''}`);
  }
  m.onMain = slowOnes.size;
  return { metrics: m, notes: { functions: [...fns].sort((x, y) => y[1] - x[1]).slice(0, 6), animations: [...slowOnes].sort() } };
}
// compositeFailed: a set of reasons (Chromium's CompositorAnimations::FailureReason). Not a fault of how it is written:
// not visible or with no visible change (1 << 17 is "no visible change").
const HARMLESS = new Set([1 << 17]);
