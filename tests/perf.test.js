// The pure parts of the performance tests (tools/perf/): reading a trace, comparing, the report, the list of scenes.
// The scenes themselves need Chrome: npm run perf.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { measure } from '../tools/perf/trace.mjs';
import { METRICS, median, above, compare, unclear, newOnMain } from '../tools/perf/compare.mjs';
import { report } from '../tools/perf/report.mjs';
import { SCENES, ALWAYS, UNMEASURED } from '../tools/perf/scenes.mjs';

/* ---- a small trace: ms in, the browser's µs out ---- */
const MAIN = { pid: 1, tid: 1 }, GPU = { pid: 2, tid: 2 };
const ev = (name, ts, dur, args = {}, on = MAIN) => ({ name, ph: 'X', ts: ts * 1000, dur: dur * 1000, tdur: dur * 1000, args, ...on });
const mark = (name, ts) => ({ name, ph: 'I', ts: ts * 1000, ...MAIN });
const thread = (name, on) => ({ name: 'thread_name', ph: 'M', ts: 0, args: { name }, ...on });
const frame = (ts, state, matters = true) => ({ name: 'PipelineReporter', ph: 'b', ts: ts * 1000, args: { frame_reporter: { state, affects_smoothness: matters } }, ...MAIN });
const trace = (...events) => [
  thread('CrRendererMain', MAIN), thread('CrGpuMain', GPU),
  { name: 'TracingStartedInBrowser', ph: 'I', ts: 0, args: { data: { frames: [{ frame: 'PAGE' }] } }, ...GPU },
  mark('perf:start', 10), ...events, mark('perf:end', 1000),
];
const page = (more = {}) => ({ beginData: { frame: 'PAGE', ...more } });

test('perf trace: only what is between the two marks counts, slowed down as the processor was', () => {
  const m = measure(trace(ev('RunTask', 1, 5), ev('RunTask', 20, 10), ev('RunTask', 40, 30), ev('RunTask', 1200, 50)), { slow: 4 }).metrics;
  assert.equal(m.work, 160);
  assert.equal(m.longest, 120);
});

test('perf trace: each kind of work has its own time, without what is nested in it', () => {
  const m = measure(trace(
    ev('RunTask', 20, 20),
    ev('FunctionCall', 20, 15, { data: { functionName: 'draw', url: 'http://127.0.0.1:1/js/ui/x.js', lineNumber: 3 } }),
    ev('Layout', 22, 6, page({ dirtyObjects: 9 })),
    ev('Paint', 36, 3),
  ));
  assert.equal(m.metrics.js, 9);
  assert.equal(m.metrics.layout, 6);
  assert.equal(m.metrics.paint, 3);
  assert.equal(m.metrics.laid, 9);
  assert.deepEqual(m.notes.functions, [['draw js/ui/x.js:3', 15]]);
});

test('perf trace: a layout in the middle of a script is forced, one after it is not, nor that of an SVG picture', () => {
  const m = measure(trace(
    ev('FunctionCall', 20, 10), ev('Layout', 22, 2, page()), ev('UpdateLayoutTree', 25, 1, { ...page(), elementCount: 4 }),
    ev('UpdateLayoutTree', 27, 1, { ...page(), elementCount: 0 }), ev('Layout', 28, 1, { beginData: { frame: 'SVG' } }),
    ev('UpdateLayoutTree', 40, 1, { ...page(), elementCount: 6 }), ev('Layout', 42, 1, page()),
  )).metrics;
  assert.equal(m.forced, 2);
  assert.equal(m.layouts, 2);
  assert.equal(m.restyled, 10);
});

test('perf trace: frames lost, and the longest run of them', () => {
  const ok = 'STATE_PRESENTED_ALL', lost = 'STATE_DROPPED';
  const m = measure(trace(
    ev('RunTask', 30, 50), // what held them up
    frame(20, ok), frame(36, lost), frame(53, lost), frame(70, lost), frame(86, ok), frame(103, 'STATE_PRESENTED_PARTIAL'), frame(120, ok),
    frame(136, 'STATE_NO_UPDATE_DESIRED', false), frame(153, lost, false), // nothing was moving: nobody saw them
  )).metrics;
  assert.equal(m.frames, 7);
  assert.equal(m.lost, 4);
  assert.equal(Math.round(m.hole), 50);
});

test('perf trace: frames missing in a row with nothing at work were not lost: there was nothing new to show', () => {
  const quiet = [100, 117, 133, 150, 167, 183].map(ts => frame(ts, 'STATE_DROPPED'));
  const m = measure(trace(frame(83, 'STATE_PRESENTED_ALL'), ...quiet)).metrics;
  assert.equal(m.lost, 0);
  assert.equal(m.hole, 0);
  assert.equal(m.frames, 1);
  assert.equal(measure(trace(...quiet, ev('RunTask', 100, 60, {}, GPU))).metrics.lost, 6, 'the graphics card was busy');
});

test('perf trace: the graphics card, tiles and passes for each frame', () => {
  const draw = ts => [ev('DirectRenderer::DrawFrame', ts, 1, {}, GPU), ...[2, 20].map(q => ev('DirectRenderer::DrawRenderPass', ts, 1, { NumberOfQuads: q }, GPU))];
  const m = measure(trace(ev('RunTask', 20, 7, {}, GPU), ev('RasterTask', 30, 1, {}, { pid: 1, tid: 9 }), ...draw(40), ...draw(60)), { slow: 4 }).metrics;
  assert.equal(m.gpu, 7, 'the graphics card is not slowed down');
  assert.equal(m.tiles, 1);
  assert.equal(m.passes, 2);
  assert.equal(m.quads, 22);
});

test('perf trace: an animation the compositor refused is named', () => {
  const a = { name: 'Animation', id2: { local: '0x1' }, ...MAIN };
  const m = measure(trace(
    { ...a, ph: 'b', ts: 20000, args: { data: { displayName: 'glow', nodeName: "DIV class='x'" } } },
    { ...a, ph: 'n', ts: 21000, args: { data: { compositeFailed: 8192, unsupportedProperties: ['box-shadow'] } } },
  ));
  assert.deepEqual(m.notes.animations, ["glow su DIV class='x' (box-shadow)"]);
});

test('perf trace: an animation is named as it was then, not as the one that took its id later', () => {
  const a = { name: 'Animation', id2: { local: '0x1' }, ...MAIN };
  const m = measure(trace(
    { ...a, ph: 'b', ts: 20000, args: { data: { displayName: 'glow', nodeName: 'DIV' } } },
    { ...a, ph: 'n', ts: 21000, args: { data: { compositeFailed: 8192, unsupportedProperties: ['box-shadow'] } } },
    { ...a, ph: 'b', ts: 30000, args: { data: { displayName: 'sheen', nodeName: '::after' } } },
  ));
  assert.deepEqual(m.notes.animations, ['glow su DIV (box-shadow)']);
});

test('perf trace: without the marks there is nothing to measure', () => {
  assert.throws(() => measure([thread('CrRendererMain', MAIN)]));
});

/* ---- the comparison ---- */
const base = { work: 500, longest: 40, js: 100, style: 100, layout: 100, paint: 200, gc: 0, restyled: 1000, laid: 200, forced: 3, tiles: 100, gpu: 200, passes: 5, quads: 40, lost: 2, hole: 16.7, nodes: 2000 };
const runs = (l, more = {}) => l.map(work => ({ ...base, work, ...more }));
const of = (list, id) => list.find(c => c.metric.id === id).verdict;

test('perf compare: median and share of pairs', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
  assert.equal(above([1, 2], [3, 4]), 1);
  assert.equal(above([1, 3], [2, 4]), .75);
  assert.equal(above([1], [1]), .5);
});

test('perf compare: a clear and large difference is worse, or better the other way', () => {
  const a = runs([500, 510, 490, 505, 495, 500]), b = runs([700, 690, 710, 705, 695, 700]);
  assert.equal(of(compare(a, b), 'work'), 'worse');
  assert.equal(of(compare(b, a), 'work'), 'better');
  assert.equal(of(compare(a, b), 'gpu'), 'same');
});

test('perf compare: a clear but small difference is not worse', () => {
  assert.equal(of(compare(runs([500, 500, 500]), runs([505, 505, 505])), 'work'), 'same');
});

test('perf compare: runs disturbed by something else only add time, and do not count; the counts are taken whole', () => {
  assert.equal(of(compare(runs([500, 505, 495, 510, 500, 505]), runs([900, 505, 1400, 500, 510, 880])), 'work'), 'same');
  const tiles = l => l.map(t => ({ ...base, tiles: t }));
  assert.equal(of(compare(tiles([100, 100, 100, 100]), tiles([100, 300, 300, 300])), 'tiles'), 'maybe');
  assert.equal(of(compare(tiles([100, 100, 100, 100]), tiles([300, 300, 300, 300])), 'tiles'), 'worse');
});

test('perf compare: more runs when a time moved either way or a cause grew, not when a cause shrank', () => {
  const more = m => unclear(compare(runs([500, 500]), runs([500, 500], m)));
  assert.equal(more({}), false);
  assert.equal(more({ gpu: 100 }), true);
  assert.equal(more({ forced: 60 }), true);
  assert.equal(more({ restyled: 100 }), false);
});

test('perf compare: an animation is new on the main thread only if it always is, and never was', () => {
  const n = (...animations) => ({ animations });
  assert.deepEqual(newOnMain([n('a'), n('a', 'b')], [n('b', 'c', 'd'), n('c')]), ['c']);
});

/* ---- the report ---- */
const played = (work, more, notes = {}) => ({ metrics: { ...base, work, ...more }, notes: { functions: [], animations: [], ...notes } });
const scene = { id: 'prova', what: 'Una prova' };

test('perf report: a slower scene says what grew and where', () => {
  const r = report([{ scene, broken: {}, before: [500, 500, 505].map(w => played(w)), now: [700, 700, 705].map(w => played(w, { style: 300 }, { functions: [['draw x.js', 90]] })) }], { compared: true });
  assert.equal(r.worse, 1);
  assert.match(r.text, /PIÙ LENTA {2}prova: Una prova/);
  assert.match(r.text, /lavoro: 500 → 700 ms \(\+40%\)/);
  assert.match(r.text, /stile: 100 → 300 ms/);
  assert.match(r.text, /draw x\.js 0 → 90 ms/);
});

test('perf report: only a cause grew: to look at, not slower', () => {
  const r = report([{ scene, broken: {}, before: [500, 505].map(w => played(w)), now: [500, 505].map(w => played(w, { forced: 90 })) }], { compared: true });
  assert.equal(r.worse, 1);
  assert.match(r.text, /DA GUARDARE {2}prova/);
  assert.match(r.text, /Nessuna scena è più lenta di prima\. Una scena è da guardare/);
});

test('perf report: equal scenes are only a line, and a broken one is said', () => {
  const same = [500, 505].map(w => played(w));
  const r = report([{ scene, broken: {}, before: same, now: same }, { scene: { id: 'rotta', what: '' }, broken: { now: 'manca il pulsante' }, before: same, now: [] }], { compared: true });
  assert.equal(r.worse, 0);
  assert.equal(r.broken, 1);
  assert.match(r.text, /Nessuna scena è più lenta/);
  assert.match(r.text, /rotta: non si riesce a provarla\. manca il pulsante/);
});

test('perf report: a busy computer is said', () => {
  const l = busy => [500, 505].map(w => ({ ...played(w), busy })), of = busy => report([{ scene, broken: {}, before: l(busy), now: l(busy) }], { compared: true }).text;
  assert.match(of(.3), /era occupato da altro \(30%/);
  assert.doesNotMatch(of(.12), /occupato/);
});

/* ---- one at a time ---- */
test('perf alone: the others wait for the first to end, also when it is killed', async () => {
  const free = createServer();
  const port = await new Promise(ok => free.listen(0, '127.0.0.1', () => { const p = free.address().port; free.close(() => ok(p)); }));
  // Each writes when it has the turn and just before it ends, with the clock of the computer.
  const code = `import { alone } from ${JSON.stringify(new URL('../tools/perf/alone.mjs', import.meta.url).href)};
    await alone(() => {}, { port: ${port}, every: 10 });
    const from = Date.now(); process.stdout.write('in ' + from + '\\n');
    await new Promise(r => setTimeout(r, 150)); process.stdout.write('out ' + Date.now() + '\\n');`;
  const play = kill => new Promise(done => {
    const p = spawn(process.execPath, ['--input-type=module', '-e', code]);
    let said = '';
    p.stdout.on('data', d => { said += d; if (kill) p.kill('SIGKILL'); });
    p.on('exit', () => done(Object.fromEntries(said.trim().split('\n').map(l => l.split(' ')).map(([k, t]) => [k, Number(t)]))));
  });
  await play(true); // killed with the turn in its hands
  const turns = (await Promise.all([play(), play(), play()])).sort((a, b) => a.in - b.in);
  for (let i = 1; i < turns.length; i++) assert.ok(turns[i].in >= turns[i - 1].out, JSON.stringify(turns));
});

/* ---- the scenes ---- */
const root = new URL('../', import.meta.url), there = f => existsSync(new URL(f, root));

test('perf scenes: every one is complete, and its files are there', () => {
  assert.equal(new Set(SCENES.map(s => s.id)).size, SCENES.length);
  for (const s of SCENES) {
    assert.match(s.id, /^[a-z]+(-[a-z]+)+$/, s.id);
    for (const k of ['play', 'after']) assert.equal(typeof s[k], 'function', `${s.id}: ${k}`);
    assert.ok(s.what && s.files.length, s.id);
    for (const f of s.files) assert.ok(there(f), `${s.id}: ${f} non c'è più`);
  }
  for (const f of ALWAYS) assert.ok(there(f), `${f} non c'è più`);
  for (const m of METRICS) assert.ok(m.min > 0 && m.share > 0, m.id);
});

test('perf scenes: every module and style of the interface is measured by a scene, or said not to be', () => {
  const all = [...readdirSync(new URL('js/ui/', root)).map(f => 'js/ui/' + f), ...readdirSync(new URL('css/', root)).map(f => 'css/' + f)];
  const known = new Set([...ALWAYS, ...UNMEASURED, ...SCENES.flatMap(s => s.files)]);
  assert.deepEqual(all.filter(f => !known.has(f)), [], 'aggiungilo ai file di una scena, o a UNMEASURED (tools/perf/scenes.mjs)');
});

test('perf css: no :has() looks at [hidden]: every hidden set or taken off, anywhere, would restyle the page', () => {
  const css = new URL('../css/', import.meta.url);
  for (const f of readdirSync(css).filter(f => f.endsWith('.css'))) {
    assert.doesNotMatch(readFileSync(new URL(f, css), 'utf8').replace(/\/\*[^]*?\*\//g, ''), /:has\([^{]*\[hidden\]/, f);
  }
});
