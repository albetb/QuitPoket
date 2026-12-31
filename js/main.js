// Boot: load data and catalog, wire the views, keep the timer ticking.
import { load, onChange, state } from './store.js';
import { $ } from './util.js';
import { update, packsSeen, newPackArrived, packsIntroSeen, holidayToday, weekOffer, weekNews, fitDecks, resetToDo } from './actions.js';
import { loadCatalog, cardIndex } from './cards.js';
import { setupI18n, t, lang } from './i18n.js';
import * as tracker from './ui/tracker.js';
import * as packs from './ui/packs.js';
import * as album from './ui/album.js';
import * as settings from './ui/settings.js';
import * as weekly from './ui/weekly.js';
import * as holiday from './ui/holiday.js';
import * as event from './ui/event.js';
import * as reset from './ui/reset.js';
import * as duel from './ui/duel.js';
import * as odds from './ui/odds.js';
import * as sheet from './ui/sheet.js';
import { aimAll, watchSun } from './ui/sun.js';
import { initPress } from './ui/press.js';

const VIEWS = { tracker: 'tab.tracker', pacchetti: 'tab.packs', album: 'tab.album', sfida: 'tab.duel' }; // view -> title text
const HASH = { '#pacchetti': 'pacchetti', '#collezione': 'album', '#sfida': 'sfida' };
// Tabs disabled until there is something in them: the collection until the first card, the Sfida until a deck's worth.
const owned = () => state.game ? Object.values(state.game.coll).filter(n => n > 0).length : 0;
const LOCKS = {
  album: { tab: 'albumTab', locked: () => !owned() },
  sfida: { tab: 'duelTab', locked: () => duel.locked() },
};
let current = null;
// The start screen (index.html): leave() when the app can be used; then(fn) runs fn once it has gone, at once if it has.
const splash = window.splash || { leave() {}, then: fn => fn() };

// Changing tab: the new page comes in from the side of its tab in the bar, a little way and quickly, fading in; the
// old page goes at once. The tag above is fixed to the left edge, so it does not follow the direction: its name always
// comes in from the left, while the tag stretches or shrinks from the old name's width to the new one's. Small and
// short, as it is seen at every change: anything bigger becomes a wait. Web Animations on transform and opacity,
// nothing left behind; the tag's width is the exception (a scale would squash its round corners and the name).
const ORDER = Object.keys(VIEWS);
const SLIDE = { page: 28, title: 18, ms: 220, easing: 'cubic-bezier(.2,.8,.3,1)' };
function slideIn(el, dx) {
  el.getAnimations().forEach(a => a.cancel());
  el.animate([{ transform: `translateX(${dx}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: SLIDE.ms, easing: SLIDE.easing });
}
/** The tag's width now (also halfway through a change), without its tilt and not rounded to the pixel. */
const tagWidth = () => getComputedStyle($('title').parentElement).width;
function stretchTag(was) {
  const tag = $('title').parentElement;
  tag.getAnimations().forEach(a => a.cancel());
  tag.animate([{ width: was }, { width: tagWidth() }], { duration: SLIDE.ms, easing: SLIDE.easing });
}
function tabMotion(from, to, tagWas) {
  if (!from || from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const dir = Math.sign(ORDER.indexOf(to) - ORDER.indexOf(from));
  slideIn($('view-' + to), dir * SLIDE.page);
  stretchTag(tagWas);
  slideIn($('title'), -SLIDE.title);
}

/** A tab pressed: its icon dips and springs back. On the press and not on the click, so a quick tap shows it too. */
function pressTabs() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  for (const a of document.querySelectorAll('.tabs a')) a.addEventListener('pointerdown', () => {
    if (still.matches || a.getAttribute('aria-disabled') === 'true') return;
    a.querySelector('svg').animate([{ transform: 'none' }, { transform: 'scale(.8)', offset: .35 }, { transform: 'scale(1.1)', offset: .7 }, { transform: 'none' }],
      { duration: 320, easing: 'ease-out' });
  });
}

function route() {
  let v = HASH[location.hash] || 'tracker';
  // A link or an old bookmark to a disabled tab: back to the tracker.
  if (LOCKS[v]?.locked()) { history.replaceState(null, '', location.pathname); v = 'tracker'; }
  if (current === 'pacchetti' && v !== 'pacchetti') packs.leave();
  const from = current;
  const tagWas = tagWidth(); // before anything is written
  current = v;
  for (const id of Object.keys(VIEWS)) $('view-' + id).hidden = id !== v;
  if (v === 'album') album.render(); // its grid is not kept up to date while hidden
  if (v === 'sfida') { duel.render(); if (state.setup.done && !resetToDo()) duel.enter(); }
  for (const a of document.querySelectorAll('.tabs a')) {
    if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  $('title').textContent = t(VIEWS[v]);
  document.body.classList.toggle('lock', v === 'pacchetti');
  $('openSet').hidden = v !== 'tracker';
  $('openRates').hidden = v !== 'pacchetti';
  if (v === 'pacchetti') {
    packsSeen();
    packs.ready();
    // First visit after setup: explain cards and packs before the welcome packs are opened.
    splash.then(() => { if (current === 'pacchetti' && state.setup.done && !state.setup.packsIntro && !$('packsIntroDlg').open) $('packsIntroDlg').showModal(); });
  }
  window.scrollTo(0, 0);
  // The shadows of the tab's objects, from where they stand (sun.js): now that it is shown, before it slides in.
  aimAll($('view-' + v));
  // After the page is drawn (the collection builds its grid above), so the first frame of the slide is not lost.
  tabMotion(from, v, tagWas);
  showWeek();
}

/**
 * The reset of the collection, once; the holiday gift, then the Sunday (the notice of the bonus given without a choice, or the choice), then the special event, when there are: one at a time, never over another
 * pop-up, a pack being opened or the start screen. The event waits for the other two (and, in actions.js, for the end of the first run).
 */
function showWeek() {
  const canShow = () => !document.querySelector('dialog[open]:not([data-closing])') && !(current === 'pacchetti' && packs.opening());
  splash.then(() => {
    reset.maybeShow(canShow);
    holiday.maybeShow(canShow);
    weekly.maybeShow(canShow);
    event.maybeShow(() => canShow() && !holidayToday() && !weekOffer() && !weekNews());
  });
}

/** Extra packs given by a pop-up: go open them, then show the next pop-up, if any. */
function gotPacks() {
  location.hash = '#pacchetti';
  showWeek();
}

/** On opening the app: jump to the packs tab only if a pack arrived since it was last seen. */
function maybeShowPacks() {
  if (newPackArrived() && location.hash !== '#pacchetti') location.hash = '#pacchetti';
}

function renderAll() {
  tracker.render();
  packs.render();
  album.render();
  duel.render();
  for (const l of Object.values(LOCKS)) $(l.tab).setAttribute('aria-disabled', l.locked());
  const n = album.newCount();
  $('alBadge').hidden = !n;
  $('alBadge').textContent = n;
}

/**
 * Ask the browser not to delete the data when space runs low (it lives only on this phone). Silent where the
 * browser decides alone (Chrome, Safari); Firefox asks once. Only once the user has data worth keeping.
 */
function keepData() {
  if (!state.setup.done || !navigator.storage?.persist) return;
  navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => { /* not available */ });
}

async function boot() {
  await setupI18n();
  load();
  onChange(renderAll);
  watchSun();
  tracker.init();
  let catalog = [];
  settings.init({ catalog: () => catalog, onFirstSave: () => { location.hash = '#pacchetti'; keepData(); } });
  // The tracker needs no cards: draw it now instead of after the catalogue (125 kB) has arrived.
  // The other tabs are hidden until route(); their first drawing without cards is redone below.
  // It can be used from here on: the start screen leaves (not on the first run, which starts from the settings).
  if (!HASH[location.hash]) { if (state.setup.done) splash.leave(); $('title').textContent = t(VIEWS.tracker); update(); }
  try { catalog = await loadCatalog(lang); }
  catch (e) { /* no cards: the tracker works anyway */ }
  packs.init(catalog, { goAlbum: () => { location.hash = '#collezione'; } });
  album.init(catalog);
  odds.init(catalog);
  sheet.init();
  // Decks saved before the points of R6: cut down to size once, now that the cards' rarities are known (duel.js).
  // Only with the catalogue: without it no card has a rarity, and the decks would be marked as done for nothing.
  if (catalog.length) fitDecks(cardIndex(catalog));
  duel.init(catalog, { goPacks: () => { location.hash = '#pacchetti'; } });
  weekly.init({ onPacks: gotPacks });
  reset.init({ onDone: gotPacks });
  holiday.init({ onPacks: gotPacks });
  event.init({ onPacks: gotPacks });
  // A pop-up closed without packs (raising the average, a gift of dust only): the next one now, not in 30 s.
  for (const id of ['holDlg', 'weekDlg', 'weekAutoDlg', 'evDlg']) $(id).addEventListener('close', () => setTimeout(showWeek));
  // A backup from before the reset has just been loaded.
  $('setDlg').addEventListener('close', () => { if (resetToDo()) setTimeout(showWeek); });
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d && !d.dataset.locked) d.close(); });
  $('welcomeOk').addEventListener('click', () => $('welcomeDlg').close());
  $('packsIntroOk').addEventListener('click', () => $('packsIntroDlg').close());
  $('packsIntroDlg').addEventListener('close', () => { packsIntroSeen(); showWeek(); });
  for (const l of Object.values(LOCKS)) $(l.tab).addEventListener('click', e => { if (l.locked()) e.preventDefault(); });
  pressTabs();
  initPress();
  window.addEventListener('hashchange', route);
  splash.leave(); // before the drawing below, which measures the page
  update();
  if (!state.setup.done) {
    // First run: settings first, with a short explanation on top.
    if (location.hash) history.replaceState(null, '', location.pathname);
    route();
    splash.then(() => { settings.open({ setup: true }); $('welcomeDlg').showModal(); });
  } else {
    route();
    maybeShowPacks();
    keepData();
  }
  setInterval(() => { update(); if (current === 'pacchetti') packsSeen(); showWeek(); }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    update();
    maybeShowPacks();
    showWeek();
  });
}

boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ });
}
