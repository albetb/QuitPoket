// Performance tests of the animations and the heavy screens (docs/prestazioni.md): is the app as it is now slower than
// before? Every scene (tools/perf/scenes.mjs) is played in Chrome, on a slowed down processor, on the working folder
// and on a git commit in turn, and the numbers of the two are compared.
//   npm run perf                          the scenes whose files changed since the last commit
//   npm run perf -- battaglia carosello   the scenes whose name starts like this
//   npm run perf -- tutte                 every scene
//   ... --contro <commit>                 against another version, not the last commit
//   ... --solo                            only the app as it is now, without comparing
//   ... --prove <n>                       exactly n runs of each version (else 2, up to 6 where they are needed)
//   ... --salva <folder>                  keep the traces (they open in Chrome DevTools, Performance) and a picture
//                                         of how every scene ends
//   npm run perf -- lista                 the scenes there are, by group, and how long they take
// Ends with 1 if something got worse, 2 if a scene could not be played.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SCENES, ALWAYS } from './perf/scenes.mjs';
import { serve, commit, changedSince } from './perf/server.mjs';
import { runScenes } from './perf/run.mjs';
import { report } from './perf/report.mjs';
import { alone } from './perf/alone.mjs';

const args = process.argv.slice(2), names = [], opt = {};
const VALUE = ['contro', 'prove', 'salva'], FLAG = ['solo'];
for (let i = 0; i < args.length; i++) {
  const k = args[i].replace(/^--/, '');
  if (!args[i].startsWith('--')) names.push(args[i]);
  else if (FLAG.includes(k)) opt[k] = true;
  else if (VALUE.includes(k) && args[i + 1]) opt[k] = args[++i];
  else fail(`Opzione non valida: ${args[i]}`);
}
function fail(why) { console.error(why); process.exit(2); }

// How long n scenes take: about 5 s a run (measured), 4 runs a scene when nothing changed, 12 when it is not clear.
const minutes = s => s < 60 ? `${s} s` : `${Math.round(s / 60)} min`;
const lasts = n => `${minutes(n * 4 * 5)} – ${minutes(n * 12 * 5)}`;

if (names[0] === 'lista') {
  const groups = Map.groupBy(SCENES, s => s.id.split('-')[0]);
  for (const [g, l] of groups) {
    console.log(`${g}  (${l.length} scene, ${lasts(l.length)})`);
    for (const s of l) console.log(`  ${s.id.padEnd(28)}${s.what}`);
  }
  console.log(`\ntutte: ${SCENES.length} scene, ${lasts(SCENES.length)}. Un gruppo da solo: npm run perf -- ${[...groups.keys()][0]}. Una scena da sola: npm run perf -- ${SCENES[0].id}`);
  process.exit(0);
}
const runs = opt.prove ? Number(opt.prove) : 0;
if (opt.prove && !(Number.isInteger(runs) && runs > 0)) fail('--prove vuole un numero intero.');

const old = opt.solo ? null : await commit(opt.contro || 'HEAD').catch(e => fail(`Versione non trovata: ${opt.contro || 'HEAD'} (${e.message})`));
let scenes = SCENES;
if (names.length && !names.includes('tutte')) {
  const unknown = names.find(n => !SCENES.some(s => s.id.startsWith(n)));
  if (unknown) fail(`Nessuna scena inizia per "${unknown}". Le scene: npm run perf -- lista`);
  scenes = SCENES.filter(s => names.some(n => s.id.startsWith(n)));
} else if (!names.length && old) {
  const changed = await changedSince(old.id);
  if (!changed.some(f => ALWAYS.includes(f))) scenes = SCENES.filter(s => s.files.some(f => changed.includes(f)));
  if (!scenes.length) {
    console.log(`Dall'ultimo commit (${old.id}) non è cambiato niente che tocchi le scene. Per provarle lo stesso: npm run perf -- tutte`);
    process.exit(0);
  }
}

console.log(old ? `Confronto l'app com'è adesso con ${old.id} "${old.title}", ${scenes.length} scene.` : `Misuro l'app com'è adesso, ${scenes.length} scene.`);
console.log(`${old && !runs ? `Ci vogliono ${lasts(scenes.length)}. ` : ''}Meglio non usare il computer intanto, e tenerlo in carica.\n`);
await alone(() => console.log('C\'è già un\'altra prova in corso: insieme si disturberebbero, aspetto che finisca.\n'));
const now = await serve(), before = old ? await serve(old.id) : null, t0 = Date.now(), live = process.stdout.isTTY;
const results = await runScenes(scenes, {
  now, before, runs, keep: !!opt.salva,
  progress: (n, of) => { if (live) process.stdout.write(`\r${n}/${of} prove, ${Math.round((Date.now() - t0) / 1000)} s `); },
});
if (live) process.stdout.write('\r' + ' '.repeat(40) + '\r');
now.close(); before?.close();

if (opt.salva) {
  const dir = resolve(opt.salva);
  mkdirSync(dir, { recursive: true });
  for (const r of results) for (const [side, l] of [['adesso', r.now], ['prima', r.before]]) {
    // The run in the middle, by its work: not the luckiest nor the unluckiest.
    const x = [...l].sort((a, b) => a.metrics.work - b.metrics.work)[l.length >> 1];
    if (!x) continue;
    writeFileSync(join(dir, `${r.scene.id}-${side}.json`), JSON.stringify({ traceEvents: x.trace }));
    writeFileSync(join(dir, `${r.scene.id}-${side}.png`), Buffer.from(x.shot, 'base64'));
  }
  console.log(`Tracce e immagini in ${dir}\n`);
}

const { text, worse, broken } = report(results, { compared: !!old });
console.log(text);
console.log(`\n${Math.round((Date.now() - t0) / 1000)} secondi.`);
process.exitCode = broken ? 2 : worse ? 1 : 0;
