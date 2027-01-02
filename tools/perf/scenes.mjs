// The scenes measured: each one a gesture and what it sets off, on a real page. To add one, add it here.
//
//   id      its name on the command line (the first word is its group: `npm run perf -- battaglia` plays them all)
//   what    what it measures, as shown in the report
//   files   where its code is: `npm run perf` alone plays only the scenes with one of these changed (the files of
//           ALWAYS count for every scene)
//   hash    the tab the app opens on ('' the tracker); edit(state): changes to the starting state (world.mjs)
//   ready   gets the app to the point where the measure starts (not measured, on a fast processor), and returns what
//           play needs: above all the points to touch, as finding them later would be measured
//   play    what is measured, on a slow processor. It lasts always the same: waits of fixed length, never "until…"
//   after   run in the page once it is over: true if the scene did what it should. Without this check a scene broken by
//           a change in the interface would measure an empty screen, and look very fast
import { CRAFT } from './world.mjs';

// Touched by every scene: the page, what draws the cards, the base styles, the way in and out of dialogs, the shadows.
export const ALWAYS = ['index.html', 'css/base.css', 'css/card.css', 'js/main.js', 'js/store.js', 'js/actions.js', 'js/cards.js', 'js/secret.js', 'js/util.js', 'js/i18n.js',
  'js/ui/card.js', 'js/ui/icons.js', 'js/ui/molecule.js', 'js/ui/sheet.js', 'js/ui/press.js', 'js/ui/sun.js', 'data/sostanze.json'];

// Parts of the interface no scene plays: small pop-ups and forms (the day sheet's swipe too), and the game between two phones.
export const UNMEASURED = ['js/ui/weekly.js', 'js/ui/holiday.js', 'js/ui/event.js', 'js/ui/reset.js', 'js/ui/sale.js', 'js/ui/odds.js', 'js/ui/cardinfo.js', 'js/ui/days.js', 'js/ui/pvp.js', 'js/ui/marks.js',
  // the run, a prototype behind a deck's name
  'js/ui/run.js', 'js/ui/runart.js', 'css/run.css'];

const ALBUM = ['css/album.css', 'js/ui/album.js', 'js/ui/filters.js'];
const RAIL = [...ALBUM, 'js/ui/rail.js', 'js/ui/drag.js', 'js/ui/flight.js'];
const DUEL = ['css/duel.css', 'js/ui/duel.js', 'js/ui/deck.js', 'js/ui/catalysts.js', 'js/duel.js', 'js/enemies.js'];
const EDITOR = [...DUEL, 'css/album.css', 'css/packs.css', 'js/ui/filters.js'];
const FIGHT = [...DUEL, 'css/fight.css', 'css/packs.css', 'js/ui/fight.js', 'js/ui/fightend.js', 'js/ui/foes.js', 'js/ui/flight.js', 'js/ui/drag.js', 'js/ui/hand.js', 'js/ui/pile.js', 'js/hand.js', 'js/battle.js', 'js/ui/reveal.js'];
const PACKS = ['css/packs.css', 'js/ui/packs.js', 'js/ui/drag.js', 'js/ui/burst.js', 'js/ui/volley.js', 'js/ui/paint.js', 'js/ui/reveal.js', 'js/ui/flight.js', 'js/ui/roll.js', 'js/ui/zoom.js', 'js/packs.js'];

const by = (p, dx, dy) => ({ x: p.x + dx, y: p.y + dy });
const MID = { x: 195, y: 520 };
// Catalysts for the player too: some bought, three in the deck used.
const CATS = ['filtro', 'latenza', 'soglia', 'inalazione'];
const withCats = s => Object.assign(s.game.duel, { cats: CATS, deckCats: [CATS.slice(0, 3), [], []] });

/* ---- the collection's detail ---- */
/** Open the detail of card `id` and wait until the sheet is up and the cards near it are drawn. */
async function detail(app, id) {
  await app.run(id => document.querySelector(`#agrid [data-id="${id}"]`).scrollIntoView({ block: 'center' }), id);
  await app.wait(300);
  await app.tap(`#agrid [data-id="${id}"]`);
  // The card and its two neighbours first, the others near it once the sheet is up (album.js).
  await app.until(() => document.querySelectorAll('#cvBody .cv-slide:not(:empty)').length > 3, 'il dettaglio non si è aperto');
  await app.wait(500);
  return app.at('.cv-slide.cur', .5, .35);
}

/* ---- a battle ---- */
/** The sheet of a battle, by default the 9th (many Epics; its computer beats a low statistic whenever it can), with the deck of world.mjs.
 *  The clock stands still while it starts: the battle takes its seed from it, so the cards and the computer's moves are
 *  always the same. */
async function battle(app, { battle = 8, seed = 1 } = {}) {
  const row = `[data-b="${battle}"]`;
  await app.run(row => document.querySelector(row).scrollIntoView({ block: 'center' }), row);
  await app.fast(true);
  await app.wait(100);
  await app.tap(row);
  await app.until(() => document.querySelector('#preDlg[open] [data-act="go"]') && !document.getElementById('preDlg').getAnimations().length, 'il foglio della battaglia non si è aperto');
  await app.fast(false);
  await app.run(seed => { __perf.seed(seed); __perf.freeze(true); }, seed);
  return app.at('#preBody [data-act="go"]');
}
/** Until the pile of the attack is up and still. */
const pileUp = app => app.until(() => { const c = [...document.querySelectorAll('#ftPile .pl-c')]; return c.length && !document.querySelector('#ftPile.mv') && !c.some(x => x.getAnimations().length); }, 'la pila non è salita');
/** Until the hand of the defence is up, with its values, and still. */
const handUp = app => app.until(() => document.querySelector('.hd-val:not([hidden])') && !document.querySelector('.hd.mv') && document.querySelector('.hd-c').getBoundingClientRect().bottom < innerHeight, 'la mano non è salita');
const nextTap = app => app.until(() => document.querySelector('.ft-tap'), 'il turno non è finito');

/** From the sheet to the first attack. */
async function attack(app, which) {
  const go = await battle(app, which);
  await app.fast(true);
  await app.tap(go);
  await app.until(() => document.getElementById('ftPile'), 'la battaglia non è iniziata');
  await app.run(() => __perf.freeze(false));
  await pileUp(app);
  await app.fast(false);
}
/** ...and through it, won: its result on the screen, waiting for the tap. */
async function won(app) {
  await attack(app);
  const p = await pileStat(app, 'high');
  await app.fast(true);
  await app.tap(p);
  await nextTap(app);
  await app.wait(300);
  await app.fast(false);
  await app.wait(300);
}
/** Where the highest statistic of the pile's front card is (to win), or the lowest of all its cards (to lose). */
const pileStat = (app, which) => app.run(which => {
  const cards = [...document.querySelectorAll('#ftPile .pl-c')], value = b => Number(b.getAttribute('aria-label').split(' ').at(-1));
  const from = which === 'high' ? cards.slice(0, 1) : cards;
  const all = from.flatMap(c => [...c.querySelectorAll('.pl-s:not([disabled])')]).sort((a, b) => value(a) - value(b));
  const r = (which === 'high' ? all.at(-1) : all[0]).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, which);
/** Attack low until the computer wins or ties a turn: its result is on the screen, and at the next tap it attacks. */
async function lose(app) {
  await attack(app);
  await app.fast(true);
  for (let turn = 0; turn < 6; turn++) {
    await app.tap(await pileStat(app, 'low'));
    await nextTap(app);
    await app.wait(600);
    if (await app.run(() => !document.querySelector('#ftMe.win'))) return app.fast(false);
    await app.tap(MID);
    await app.until(() => document.getElementById('ftPile'), 'la pila non è tornata');
    await pileUp(app);
  }
  throw new Error('il computer non ha mai vinto un turno');
}
/** To the defence, with the hand up. */
async function defence(app) { await lose(app); await app.tap(MID); await handUp(app); }

/* ---- the packs ---- */
const packReady = app => app.until(() => document.getElementById('bigPack'), 'non c\'è il pacchetto').then(() => app.wait(1500)); // its pictures are painted while it waits
const cardIn = app => app.until(() => { const s = document.querySelector('#stage>.rv-spot:not(.rv-gone)'); return s && !document.querySelector('.rv-gone') && !s.querySelector('.rv-lift').getAnimations().length; }, 'la carta non è entrata');
/** Open a pack (or many, with the button `sel`: `n` cards) and turn the cards until the last, face down. */
async function lastCard(app, sel = '#bigPack', n = 5) {
  await packReady(app);
  await app.tap(sel);
  await app.until(() => document.querySelector('[data-deal]'), 'il pacchetto non si è aperto');
  await cardIn(app);
  const c = await app.at('[data-deal]');
  await app.fast(true);
  for (let i = 1; i < n; i++) {
    await app.tap(c); await app.wait(150);
    await app.tap(c); await cardIn(app);
  }
  return app.fast(false).then(() => c);
}

export const SCENES = [
  /* ---- the collection ---- */
  {
    id: 'collezione-apri', what: 'Aprire la tab Collezione', files: [...ALBUM, 'js/ui/tabs.js'],
    ready: app => app.at('#albumTab'),
    play: async (app, p) => { await app.tap(p); await app.wait(1200); },
    after: () => document.querySelectorAll('#agrid .tcard').length > 100,
  },
  {
    id: 'collezione-scorri', what: 'Scorrere la griglia della collezione', hash: '#collezione', files: ALBUM,
    play: async app => { for (let i = 0; i < 4; i++) { await app.drag([{ x: 195, y: 700 }, { x: 195, y: 180 }], 260); await app.wait(300); } },
    after: () => scrollY > 1000,
  },
  {
    id: 'collezione-filtri', what: 'Filtrare la collezione (rarità, poi tutte)', hash: '#collezione', files: ALBUM,
    ready: async app => {
      await app.tap('#fBar [data-f="rar"]');
      await app.until(() => document.querySelector('.fmenu'), 'il menu non si è aperto');
      await app.wait(400);
      return app.at('.fmenu .fmi:nth-child(2)');
    },
    play: async (app, p) => { await app.tap(p); await app.wait(700); await app.tap(p); await app.wait(900); },
    after: () => document.querySelectorAll('#agrid .tile:not([hidden])').length === 111,
  },
  {
    id: 'collezione-ferma', what: 'Collezione aperta, senza toccare niente', hash: '#collezione', files: ALBUM,
    ready: app => app.wait(1000),
    play: app => app.wait(1500),
    after: () => document.querySelectorAll('#agrid .tcard').length > 100,
  },
  {
    id: 'collezione-ridisegno', what: 'Il ridisegno ogni 30 secondi, con la collezione aperta', hash: '#collezione', files: [...ALBUM, ...DUEL, 'js/ui/tracker.js', 'js/ui/packs.js', 'js/stats.js', 'js/packs.js'],
    ready: app => app.wait(600),
    play: async app => { for (let i = 0; i < 3; i++) { await app.run(() => __perf.tick()); await app.wait(300); } },
    after: () => document.querySelectorAll('#agrid .tcard').length > 100,
  },
  /* ---- the carousel ---- */
  {
    id: 'carosello-apri', what: 'Aprire il dettaglio di una carta', hash: '#collezione', files: RAIL,
    ready: async app => { await app.wait(600); return app.at('#agrid [data-id="7"]'); },
    play: async (app, p) => { await app.tap(p); await app.wait(1100); },
    after: () => document.getElementById('cardDlg').open && !!document.querySelector('.cv-slide.cur .tcard'),
  },
  {
    id: 'carosello-scorri', what: 'Scorrere il carosello, quattro carte di fila', hash: '#collezione', files: RAIL,
    ready: app => detail(app, 28),
    play: async (app, p) => { for (let i = 0; i < 4; i++) { await app.drag([by(p, 90, 0), by(p, -110, 12)], 160); await app.wait(280); } await app.wait(500); },
    after: () => document.querySelector('.cv-slide.cur').dataset.i === '31',
  },
  {
    id: 'carosello-trascina', what: 'Tenere in mano una Leggendaria nel carosello e lasciarla', hash: '#collezione', files: RAIL,
    ready: app => detail(app, 29),
    play: async (app, p) => { await app.drag([p, by(p, 50, -90), by(p, -50, -40), by(p, 40, 60), by(p, -30, -70), by(p, 0, 0)], 1400); await app.wait(900); },
    after: () => document.querySelector('.cv-slide.cur').dataset.i === '28' && !document.querySelector('.cv-slide.held'),
  },
  {
    id: 'carosello-gira', what: 'Girare una carta nel carosello, avanti e indietro', hash: '#collezione', files: RAIL,
    ready: app => detail(app, 29),
    play: async (app, p) => { await app.tap(p); await app.wait(800); await app.tap(p); await app.wait(800); },
    after: () => !!document.querySelector('.cv-slide.cur .tcard:not(.flipped)'),
  },
  {
    id: 'carosello-crea', what: 'Creare un\'Epica con la polvere e girarla', hash: '#collezione', files: [...RAIL, 'css/packs.css', 'js/ui/forge.js', 'js/ui/reveal.js'],
    ready: async app => {
      await detail(app, CRAFT);
      await app.tap('#cvCraft');
      await app.until(() => document.querySelector('#forgeDlg[open] [data-act="craft"]'), 'la creazione non si è aperta');
      await app.wait(700);
      return { make: await app.at('#forgeStage [data-act="craft"]'), card: await app.at('#forgeStage .tcard') };
    },
    play: async (app, p) => { await app.tap(p.make); await app.wait(700); await app.tap(p.card); await app.wait(1200); },
    after: () => !!document.querySelector('#forgeStage .tcard.flipped'),
  },
  /* ---- the decks ---- */
  {
    id: 'mazzo-apri', what: 'Aprire l\'editor del mazzo', hash: '#sfida', files: EDITOR,
    ready: app => app.at('[data-edit="0"]'),
    play: async (app, p) => { await app.tap(p); await app.wait(2200); },
    after: () => document.getElementById('deckDlg').open && document.querySelectorAll('#dkGrid .tcard').length > 100 && !document.querySelector('#dkGrid .wait'),
  },
  {
    id: 'mazzo-scorri', what: 'Scorrere le carte nell\'editor del mazzo', hash: '#sfida', files: EDITOR,
    ready: async app => { await editor(app); },
    play: async app => { for (let i = 0; i < 4; i++) { await app.drag([{ x: 195, y: 700 }, { x: 195, y: 300 }], 240); await app.wait(300); } },
    after: () => document.getElementById('dkGrid').scrollTop > 800,
  },
  {
    id: 'mazzo-scegli', what: 'Togliere e mettere una carta nel mazzo pieno', hash: '#sfida', files: EDITOR,
    ready: async app => { await editor(app); return app.at('#dkGrid .tile[aria-pressed="true"]'); },
    play: async (app, p) => { for (let i = 0; i < 4; i++) { await app.tap(p); await app.wait(350); } },
    after: () => document.querySelectorAll('#dkGrid .tile[aria-pressed="true"]').length === 8,
  },
  {
    id: 'mazzo-filtri', what: 'Filtrare le carte nell\'editor del mazzo', hash: '#sfida', files: EDITOR,
    ready: async app => { await editor(app); return app.at('#dkBar [data-f="on"]'); },
    play: async (app, p) => { await app.tap(p); await app.wait(600); await app.tap(p); await app.wait(900); },
    after: () => document.querySelectorAll('#dkGrid .tile:not([hidden])').length > 100,
  },
  {
    id: 'mazzo-catalizzatori', what: 'Aprire l\'elenco dei catalizzatori dall\'editor e scorrerlo', hash: '#sfida', files: EDITOR,
    edit: s => { withCats(s); s.game.duel.seen.cats = true; },
    ready: async app => { await editor(app); return app.at('#deckDlg .ct-slot'); },
    play: async (app, p) => { await app.tap(p); await app.wait(900); await app.drag([{ x: 195, y: 650 }, { x: 195, y: 300 }], 240); await app.wait(500); },
    after: () => document.getElementById('catDlg').open && document.getElementById('catSheet').scrollTop > 50,
  },
  {
    id: 'mazzo-gioca', what: 'Nel riquadro del mazzo: girare una carta piccola e trascinarla lungo la fila', hash: '#sfida', files: [...DUEL, 'js/ui/minis.js', 'js/ui/drag.js'],
    ready: app => app.at('.dx-box .mc>i:nth-child(2)'),
    play: async (app, p) => { await app.tap(p); await app.wait(700); await app.drag([p, by(p, 160, -12), by(p, 60, 10), by(p, 200, 0)], 1200); await app.wait(700); },
    after: () => document.querySelector('.dx-box .mc>.open') === document.querySelector('.dx-box .mc').children[6] && !document.querySelector('.mc.mv'),
  },
  /* ---- a battle ---- */
  {
    id: 'battaglia-foglio', what: 'Aprire il foglio prima di una battaglia, con i catalizzatori', hash: '#sfida', files: DUEL,
    edit: withCats,
    ready: async app => { await app.run(() => document.querySelector('[data-b="8"]').scrollIntoView({ block: 'center' })); await app.wait(600); return app.at('[data-b="8"]'); },
    play: async (app, p) => { await app.tap(p); await app.wait(1100); },
    after: () => !!document.querySelector('#preDlg[open] [data-act="go"]') && document.querySelectorAll('#preBody li').length === 3,
  },
  {
    id: 'battaglia-catalizzatori', what: 'In battaglia: leggere i catalizzatori dell\'avversario e chiuderli', hash: '#sfida', files: FIGHT,
    edit: withCats,
    ready: async app => { await attack(app); return app.at('.ft-cats[data-side="e"]'); },
    play: async (app, p) => { await app.tap(p); await app.wait(1000); await app.tap(MID); await app.wait(700); },
    after: () => document.getElementById('ftPop').hidden,
  },
  {
    id: 'battaglia-apri', what: 'Entrare in battaglia: la schermata si apre e la pila sale', hash: '#sfida', files: FIGHT,
    ready: app => battle(app),
    play: async (app, p) => { await app.tap(p); await app.wait(1700); },
    after: () => document.querySelectorAll('#ftPile .pl-c').length === 3,
  },
  {
    id: 'battaglia-attacco-trascina', what: 'Attacco: trascinare una carta lungo la pila', hash: '#sfida', files: FIGHT,
    ready: async app => { await attack(app); return app.at('#ftPile .pl-c:nth-child(1)', .4, .3); },
    play: async (app, p) => { await app.drag([p, by(p, 30, -150), by(p, -40, -260), by(p, 30, -60), by(p, 0, -10)], 1500); await app.wait(700); },
    after: () => document.querySelectorAll('#ftPile .pl-c').length === 3 && !document.querySelector('#ftPile.mv'),
  },
  {
    id: 'battaglia-attacco-gioca', what: 'Attacco: la carta vola dalla pila al campo, poi il confronto', hash: '#sfida', files: FIGHT,
    ready: async app => { await attack(app); return pileStat(app, 'high'); },
    play: async (app, p) => { await app.tap(p); await app.wait(2600); },
    after: () => !!document.querySelector('.ft-tap') && document.querySelectorAll('.ft-val').length === 2,
  },
  {
    id: 'battaglia-mazzi', what: 'Le carte volano nei mazzi e arriva la mano dopo', hash: '#sfida', files: FIGHT,
    ready: won,
    play: async app => { await app.tap(MID); await app.wait(2200); },
    after: () => !document.querySelector('.ft-tap') && document.getElementById('ftFly').childElementCount === 0,
  },
  {
    id: 'battaglia-difesa-arriva', what: 'Difesa: il computer attacca e la mano sale', hash: '#sfida', files: FIGHT,
    ready: lose,
    play: async app => { await app.tap(MID); await app.wait(3600); },
    after: () => !!document.querySelector('.hd-val:not([hidden])') && !document.getElementById('ftPile'),
  },
  {
    id: 'battaglia-difesa-trascina', what: 'Difesa: trascinare una carta lungo la mano', hash: '#sfida', files: FIGHT,
    ready: async app => { await defence(app); return app.at('.hd-c:nth-child(1)', .4, .3); },
    play: async (app, p) => { await app.drag([p, by(p, 90, -40), by(p, 220, -20), by(p, 120, -120), by(p, 10, 0)], 1500); await app.wait(700); },
    after: () => document.querySelectorAll('.hd-c').length === 3 && !document.querySelector('.hd.mv'),
  },
  {
    id: 'battaglia-difesa-gioca', what: 'Difesa: la carta vola dalla mano al campo, poi il confronto', hash: '#sfida', files: FIGHT,
    ready: async app => { await defence(app); return app.at('.hd-c:nth-child(2)', .5, .4); },
    play: async (app, p) => { await app.tap(p); await app.wait(2200); },
    after: () => !!document.querySelector('.ft-tap') && document.querySelectorAll('.ft-val').length === 2,
  },
  {
    id: 'battaglia-ferma', what: 'Battaglia ferma sul risultato, in attesa del tocco', hash: '#sfida', files: FIGHT,
    ready: won,
    play: app => app.wait(1500),
    after: () => !!document.querySelector('.ft-tap'),
  },
  {
    id: 'battaglia-fine', what: 'La schermata della vittoria: raggi e coriandoli', hash: '#sfida', files: FIGHT,
    ready: async app => {
      // The first battle, the easiest: won in few turns.
      await attack(app, { battle: 0 });
      await app.fast(true);
      // Made fast, a tap can fall while something is still moving, and be lost: again, until the turn goes on.
      const act = async p => {
        for (let i = 0; i < 4; i++) {
          await app.tap(p);
          for (const end = Date.now() + 2500; Date.now() < end; await app.wait(50)) if (await app.run(() => !!document.querySelector('.ft-tap'))) return;
        }
        throw new Error('il turno non è finito');
      };
      // The card of the hand that wins, else one that ties, else the first.
      const best = () => {
        const v = c => c.querySelector('.hd-val').classList, all = [...document.querySelectorAll('.hd-c')];
        const r = (all.find(c => !v(c).contains('lose') && !v(c).contains('tie')) || all.find(c => v(c).contains('tie')) || all[0]).getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height * .35 };
      };
      for (let turn = 0; turn < 30; turn++) {
        // Its attack or its defence: a hand on its way out still shows its values.
        await app.until(() => document.getElementById('ftPile') || (document.querySelector('.hd-val:not([hidden])') && !document.querySelector('.hd.mv') && document.querySelector('.hd-c').getBoundingClientRect().bottom < innerHeight), 'il turno non è iniziato');
        if (await app.run(() => !!document.getElementById('ftPile'))) { await pileUp(app); await act(await pileStat(app, 'high')); }
        else { await handUp(app); await act(await app.run(best)); }
        // Its last card, still on the field, is lost: the end comes at the next tap.
        if (await app.run(() => document.getElementById('ftE').textContent === '1' && !!document.querySelector('#ftMe.win'))) { await app.wait(300); await app.fast(false); return app.wait(500); }
        await app.tap(MID);
        await app.until(() => !document.querySelector('.ft-tap') && (document.getElementById('ftPile') || document.querySelector('.hd-val:not([hidden])')), 'il turno dopo non è iniziato');
      }
      throw new Error('la battaglia non è finita');
    },
    play: async app => { await app.tap(MID); await app.wait(2600); },
    after: () => !!document.querySelector('.ft-end.win .confetti'),
  },
  /* ---- the packs ---- */
  {
    id: 'pacchetti-fermo', what: 'Tab Pacchetti, con il pacchetto che ondeggia', hash: '#pacchetti', files: PACKS,
    ready: packReady,
    play: app => app.wait(1500),
    after: () => !!document.getElementById('bigPack'),
  },
  {
    id: 'pacchetti-trascina', what: 'Trascinare il pacchetto e lasciarlo', hash: '#pacchetti', files: PACKS,
    ready: async app => { await packReady(app); return app.at('#bigPack', .35, .3); },
    play: async (app, p) => { await app.drag([p, by(p, 70, -80), by(p, -50, 40), by(p, 60, 70), by(p, -40, -60)], 1300); await app.wait(900); },
    after: () => !!document.querySelector('#bigPack:not(.held)'),
  },
  {
    id: 'pacchetti-apri', what: 'Il pacchetto esplode ed esce la prima carta', hash: '#pacchetti', files: PACKS,
    ready: async app => { await packReady(app); return app.at('#bigPack'); },
    play: async (app, p) => { await app.tap(p); await app.wait(2400); },
    after: () => !!document.querySelector('[data-deal]'),
  },
  {
    id: 'pacchetti-gira', what: 'Girare una carta e passare alla prossima', hash: '#pacchetti', files: PACKS,
    ready: async app => { await packReady(app); await app.tap('#bigPack'); await app.until(() => document.querySelector('[data-deal]'), 'il pacchetto non si è aperto'); await cardIn(app); await app.wait(500); return app.at('[data-deal]'); },
    play: async (app, p) => { for (let i = 0; i < 2; i++) { await app.tap(p); await app.wait(750); await app.tap(p); await app.wait(850); } },
    after: () => document.querySelector('#stage .step')?.textContent.includes('3'),
  },
  {
    id: 'pacchetti-leggendaria', what: 'Una Leggendaria si rivela: carica, lampo, atterraggio', hash: '#pacchetti', files: PACKS,
    edit: s => { s.game.dry = 99; }, // the next pack holds one, as its last card (cards.js PITY)
    ready: async app => { const c = await lastCard(app); await app.wait(2200); return c; }, // its pictures are painted while it waits
    play: async (app, p) => { await app.tap(p); await app.wait(4000); },
    after: () => !!document.querySelector('#stage .tcard.r-4.flipped'),
  },
  {
    id: 'pacchetti-dieci', what: 'Apri 10: i pacchetti esplodono, fino alla prima carta', hash: '#pacchetti', files: PACKS,
    ready: async app => { await packReady(app); return app.at('.pk-many'); },
    play: async (app, p) => { await app.tap(p); await app.wait(3400); },
    after: () => !!document.querySelector('[data-deal]'),
  },
  {
    id: 'pacchetti-riepilogo', what: 'Apri 10: dopo l\'ultima carta entra il riepilogo', hash: '#pacchetti', files: PACKS,
    ready: async app => { const c = await lastCard(app, '.pk-many', 50); await app.tap(c); await app.wait(2200); return c; },
    play: async (app, p) => { await app.tap(p); await app.wait(1600); },
    after: () => document.querySelectorAll('.sum-many .tcard').length === 50,
  },
  {
    id: 'pacchetti-ingrandisci', what: 'Riepilogo: una carta si ingrandisce, si trascina e torna al suo posto', hash: '#pacchetti', files: PACKS,
    edit: s => { s.game.dry = 99; }, // a Legendary, the heaviest to draw, as the last card
    ready: async app => {
      const c = await lastCard(app);
      await app.tap(c); await app.wait(4000); // the Legendary's landing
      await app.tap(c);
      await app.until(() => document.querySelector('#stage .summary') && !document.querySelector('.homing'), 'il riepilogo non c\'è');
      await app.wait(1000);
      return app.at('#stage .tile:last-child');
    },
    play: async (app, p) => {
      await app.tap(p); await app.wait(700);
      await app.drag([by(MID, 40, -140), by(MID, -40, -60), by(MID, 60, -20)], 500); await app.wait(900);
      await app.tap({ x: 20, y: 800 }); await app.wait(700);
    },
    after: () => !document.querySelector('#zoomDlg .tcard') && !document.querySelector('.away') && !!document.querySelector('#stage .summary'),
  },
  /* ---- the tracker ---- */
  {
    id: 'tracker-sigaretta', what: 'Registrare tre sigarette: i numeri scorrono', files: ['css/tracker.css', 'css/packs.css', 'js/ui/tracker.js', 'js/ui/packs.js', 'js/ui/roll.js', 'js/stats.js', 'js/packs.js'],
    ready: app => app.at('#smoke'),
    play: async (app, p) => { for (let i = 0; i < 3; i++) { await app.tap(p); await app.wait(250); } await app.wait(900); },
    after: () => document.getElementById('todayN').textContent === '6',
  },
  {
    id: 'tracker-sfida', what: 'Passare dal tracker alla tab Sfida', files: [...DUEL, 'js/ui/tabs.js'],
    ready: app => app.at('#duelTab'),
    play: async (app, p) => { await app.tap(p); await app.wait(800); },
    after: () => document.querySelectorAll('#duelMain .bt[data-b]').length === 10,
  },
  {
    id: 'tracker-ferma', what: 'Tab Sfida aperta, senza toccare niente: il riflesso sulla battaglia da giocare', hash: '#sfida', files: DUEL,
    edit: s => { s.game.duel.won = 4; }, // one still to win: the large banner, with its sheen (duel.css btsweep)
    ready: async app => { await app.run(() => document.querySelector('.bt.big').scrollIntoView({ block: 'center' })); await app.wait(1500); },
    play: app => app.wait(5000),
    after: () => !!document.querySelector('.bt.big .bt-in i'),
  },
  {
    id: 'tracker-impostazioni', what: 'Aprire le impostazioni e passare tra le tre schede', files: ['js/ui/settings.js', 'js/ui/settabs.js', 'css/tracker.css'],
    ready: app => app.at('#openSet'),
    play: async (app, p) => { await app.tap(p); await app.wait(700); for (const x of [195, 310, 80]) { await app.tap({ x, y: 721 }); await app.wait(450); } },
    after: () => document.getElementById('setDlg').open && document.getElementById('stTracker').getAttribute('aria-selected') === 'true',
  },
];

/** The deck editor open on the first deck, with all its cards drawn. */
async function editor(app) {
  await app.tap('[data-edit="0"]');
  await app.until(() => document.querySelectorAll('#dkGrid .tcard').length > 100 && !document.querySelector('#dkGrid .wait'), 'l\'editor non si è riempito');
  await app.wait(500);
}
