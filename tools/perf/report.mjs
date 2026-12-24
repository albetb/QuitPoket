// What the tests found, in words. Pure: tested in Node (tests/perf.test.js).
import { METRICS, median, typical, compare, newOnMain } from './compare.mjs';

// The share of the computer's processors in use during a run: with nothing else going on 10-16% (measured), over this
// something was.
const BUSY = .18;

const n = v => v >= 9.95 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, '').replace('.', ',');
const change = (a, b) => a ? ` (${b > a ? '+' : '−'}${Math.round(Math.abs(b - a) / a * 100)}%)` : '';
const metric = id => METRICS.find(m => m.id === id);
const mid = (runs, id) => typical(metric(id), runs.map(r => r.metrics));
// slow: a time grew. watch: only a cause did.
const VERDICT = { slow: 'PIÙ LENTA', watch: 'DA GUARDARE', fast: 'più veloce', same: 'uguale', none: '' };

/** results: run.mjs runScenes(). Returns { text, worse, broken } (how many scenes got worse, how many cannot be played). */
export function report(results, { compared }) {
  const rows = [], details = [], problems = [], count = { slow: 0, watch: 0 };
  let broken = 0;
  for (const { scene, now, before, broken: why } of results) {
    if (why.now) { broken++; problems.push(`${scene.id}: non si riesce a provarla. ${why.now}`); }
    else if (compared && why.before) problems.push(`${scene.id}: nella versione di prima non si riesce a provarla (${why.before}): solo misurata, non confrontata.`);
    if (!now.length) continue;
    const both = compared && before.length > 0 && !why.now && !why.before;
    const found = both ? compare(before.map(r => r.metrics), now.map(r => r.metrics)) : [];
    const is = (verdict, time) => found.filter(c => c.verdict === verdict && (c.metric.kind === 'time') === time);
    const slow = is('worse', true), causes = is('worse', false), fast = is('better', true);
    const moved = both ? newOnMain(before.map(r => r.notes), now.map(r => r.notes)) : [];
    const verdict = !both ? 'none' : slow.length ? 'slow' : causes.length || moved.length ? 'watch' : fast.length ? 'fast' : 'same';
    if (verdict in count) count[verdict]++;
    rows.push([scene.id, ...['work', 'longest', 'lost', 'gpu'].map(id => n(mid(now, id))), VERDICT[verdict]]);
    if (!['same', 'none'].includes(verdict)) details.push(detail({ scene, now, before, verdict, slow, causes, moved, fast, light: is('better', false) }));
  }
  const head = ['scena', 'lavoro', 'blocco', 'persi', 'grafica', ''], w = head.map((h, i) => Math.max(h.length, ...rows.map(r => r[i].length)));
  const line = r => r.map((x, i) => i && i < 5 ? x.padStart(w[i]) : x.padEnd(w[i])).join('  ').trimEnd();
  const scenes = (k, one, many) => k === 1 ? `Una scena è ${one}` : `${k} scene sono ${many}`;
  const end = [
    ...(count.slow ? [`${scenes(count.slow, 'più lenta', 'più lente')} di prima.`] : ['Nessuna scena è più lenta di prima.']),
    ...(count.watch ? [`${scenes(count.watch, 'da guardare', 'da guardare')}: i tempi qui sono gli stessi, ma il browser fa qualcosa in più, che su un telefono può pesare.`] : []),
  ].join(' ');
  const load = median(results.flatMap(r => [...r.now, ...r.before]).map(r => r.busy ?? 0));
  const text = [
    ...(rows.length ? [line(head), ...rows.map(line), '', 'lavoro, blocco più lungo e grafica in ms (processore rallentato 4 volte); persi: fotogrammi.'] : []),
    ...details.flatMap(d => ['', d]),
    ...(problems.length ? ['', ...problems] : []),
    ...(load > BUSY ? ['', `Il computer era occupato da altro (${Math.round(load * 100)}% del processore, a riposo 10–16%): i numeri sono più alti e ballano di più. Prima di credere a una scena peggiorata, riprovala da sola a computer libero.`] : []),
    ...(compared && rows.length ? ['', end] : []),
  ].join('\n').trim();
  return { text, worse: count.slow + count.watch, broken };
}

/** A scene that changed: every number that did, and the functions whose time did. */
function detail({ scene, now, before, verdict, slow, causes, moved, fast, light }) {
  const row = c => `  ${c.metric.name}: ${n(c.before)} → ${n(c.now)}${c.metric.unit ? ' ' + c.metric.unit : ''}${change(c.before, c.now)}`;
  const out = [`${VERDICT[verdict].toUpperCase()}  ${scene.id}: ${scene.what}`, ...[...slow, ...causes].map(c => `${row(c)}  [${c.metric.what}]`)];
  if (moved.length) out.push(`  animazioni passate sul thread principale: ${moved.join('; ')}`);
  if (fast.length || light.length) out.push(...(verdict === 'fast' ? [] : ['  invece è migliorato:']), ...[...fast, ...light].map(row));
  const f = scripts(before, now);
  if (f.length) out.push(`  funzioni: ${f.map(([name, a, b]) => `${name} ${n(a)} → ${n(b)} ms`).join(', ')}`);
  return out.join('\n');
}

/** The functions called by the browser whose time changed most: [[name, before, now], …], at most 3. */
function scripts(before, now) {
  const names = new Set([...before, ...now].flatMap(r => r.notes.functions.map(([f]) => f)));
  const of = (runs, f) => typical(metric('js'), runs.map(r => ({ js: r.notes.functions.find(([g]) => g === f)?.[1] ?? 0 })));
  return [...names].map(f => [f, of(before, f), of(now, f)]).filter(([, a, b]) => Math.abs(b - a) >= Math.max(10, .25 * a)).sort((x, y) => Math.abs(y[2] - y[1]) - Math.abs(x[2] - x[1])).slice(0, 3);
}
