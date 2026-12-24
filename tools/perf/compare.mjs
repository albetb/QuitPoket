// Are the numbers of a scene worse than before? Pure: tested in Node (tests/perf.test.js).
//
// The same scene never gives the same numbers twice. A number is called worse only if it grew by enough to matter (both
// `min` and `share`) and nearly every run of now is above nearly every run of before. What disturbs a run (another
// program, the browser's own chores) can only add time to it: of the times only the lower half of the runs is looked
// at, of the counts all of them. `min` and `share` come from playing two equal versions (docs/prestazioni.md).

// What is judged. id: the metric (trace.mjs). kind: 'time', what is felt; 'part', a piece of `work`, and 'count', why it
// may be: worse alone, they do not make a scene slower, but on a phone they may. min: the smallest difference that
// matters, in its unit; share: the same, as a share of before.
export const METRICS = [
  { id: 'work', kind: 'time', name: 'lavoro', unit: 'ms', min: 30, share: .1, what: 'tempo del thread principale (JS, stile, impaginazione, disegno)' },
  { id: 'longest', kind: 'time', name: 'blocco più lungo', unit: 'ms', min: 15, share: .25, what: 'il compito più lungo: finché dura l\'app non risponde al dito' },
  { id: 'gpu', kind: 'time', name: 'scheda grafica', unit: 'ms', min: 20, share: .15, what: 'tempo del processo che comanda la scheda grafica' },
  { id: 'lost', kind: 'time', name: 'fotogrammi persi', unit: '', min: 6, share: .4, what: 'fotogrammi che lo schermo aspettava e non sono arrivati' },
  { id: 'hole', kind: 'time', name: 'vuoto più lungo', unit: 'ms', min: 50, share: .5, what: 'fotogrammi persi di fila: lo scatto che si vede' },
  { id: 'js', kind: 'part', name: 'JS', unit: 'ms', min: 25, share: .25, what: 'tempo degli script' },
  { id: 'style', kind: 'part', name: 'stile', unit: 'ms', min: 25, share: .25, what: 'tempo del calcolo degli stili' },
  { id: 'layout', kind: 'part', name: 'impaginazione', unit: 'ms', min: 25, share: .25, what: 'tempo del calcolo delle posizioni' },
  { id: 'paint', kind: 'part', name: 'disegno', unit: 'ms', min: 40, share: .25, what: 'tempo della preparazione del disegno' },
  { id: 'nodes', kind: 'count', name: 'elementi nella pagina', unit: '', min: 100, share: .08, what: 'quanti elementi ci sono alla fine della scena' },
  { id: 'restyled', kind: 'count', name: 'elementi ristilizzati', unit: '', min: 120, share: .2, what: 'elementi di cui è stato ricalcolato lo stile' },
  { id: 'laid', kind: 'count', name: 'elementi reimpaginati', unit: '', min: 100, share: .25, what: 'elementi di cui è stata ricalcolata la posizione' },
  { id: 'forced', kind: 'count', name: 'ricalcoli forzati', unit: '', min: 4, share: .3, what: 'stile o impaginazione ricalcolati a metà di uno script (una misura letta dopo una scrittura)' },
  { id: 'tiles', kind: 'count', name: 'riquadri ridisegnati', unit: '', min: 40, share: .35, what: 'pezzi di schermo di cui sono stati ricalcolati i pixel' },
  { id: 'passes', kind: 'count', name: 'passaggi per fotogramma', unit: '', min: .7, share: .15, what: 'livelli che la scheda grafica disegna a parte (filtri, ritagli, fusioni)' },
  { id: 'quads', kind: 'count', name: 'pezzi per fotogramma', unit: '', min: 5, share: .1, what: 'livelli e riquadri composti a ogni fotogramma' },
];

const SURE = .9;    // of the pairs (a run of before, one of now), how many must go the same way
const MAYBE = .7;   // with this many the scene is worth more runs
const NEAR = .9;    // ...as with this share of the difference that matters

export const median = l => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : NaN; };
/** The runs looked at: the lower half (at least one) of the times, all of the counts. */
const kept = (metric, l) => metric.kind === 'count' ? l : [...l].sort((a, b) => a - b).slice(0, Math.ceil(l.length / 2));
/** The one value that stands for the runs. */
export const typical = (metric, runs) => median(kept(metric, runs.map(m => m[metric.id])));

/** Of the pairs (one of `a`, one of `b`), the share in which b's is higher (a tie counts half). */
export function above(a, b) {
  let n = 0;
  for (const x of a) for (const y of b) n += y > x ? 1 : y === x ? .5 : 0;
  return n / (a.length * b.length);
}

/**
 * The runs of a scene, before and now ([metrics, …] each). Returns [{ metric, before, now, verdict }] for every one
 * judged; verdict: 'worse' | 'better' | 'same', or 'maybe' when it is not clear yet and more runs would tell.
 */
export function compare(before, now) {
  return METRICS.map(metric => {
    const a = kept(metric, before.map(m => m[metric.id])), b = kept(metric, now.map(m => m[metric.id])), x = median(a), y = median(b);
    const need = Math.max(metric.min, metric.share * x), diff = Math.abs(y - x), p = y > x ? above(a, b) : above(b, a);
    const verdict = diff >= need && p >= SURE ? y > x ? 'worse' : 'better' : diff >= need * NEAR && p >= MAYBE ? 'maybe' : 'same';
    return { metric, before: x, now: y, verdict };
  });
}

/** Whether a scene needs more runs to be judged: a time that moved, or a cause that grew (one that shrank is good news
 *  that the times would show). */
export const unclear = list => list.some(c => c.verdict !== 'same' && (c.metric.kind === 'time' || c.now > c.before));

/** The animations on the main thread in every run of now and in none of before. */
export function newOnMain(before, now) {
  const had = new Set(before.flatMap(n => n.animations));
  return [...new Set(now.flatMap(n => n.animations))].filter(x => !had.has(x) && now.every(n => n.animations.includes(x)));
}
