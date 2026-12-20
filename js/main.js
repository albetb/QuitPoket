// Boot: load data and catalog, wire the views, keep the timer ticking.
import { load, onChange } from './store.js';
import { $ } from './util.js';
import { update, packsSeen, newPackArrived } from './actions.js';
import { loadCatalog } from './cards.js';
import * as tracker from './ui/tracker.js';
import * as packs from './ui/packs.js';
import * as album from './ui/album.js';
import * as settings from './ui/settings.js';

const VIEWS = { tracker: 'Tracker', pacchetti: 'Pacchetti', album: 'Collezione' };
const HASH = { '#pacchetti': 'pacchetti', '#collezione': 'album' };
let current = null;

function route() {
  const v = HASH[location.hash] || 'tracker';
  if (current === 'pacchetti' && v !== 'pacchetti') packs.leave();
  current = v;
  for (const id of Object.keys(VIEWS)) $('view-' + id).hidden = id !== v;
  for (const a of document.querySelectorAll('.tabs a')) {
    if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  $('title').textContent = VIEWS[v];
  document.body.classList.toggle('lock', v === 'pacchetti');
  if (v === 'pacchetti') packsSeen();
  window.scrollTo(0, 0);
}

/** On opening the app: jump to the packs tab only if a pack arrived since it was last seen. */
function maybeShowPacks() {
  if (newPackArrived() && location.hash !== '#pacchetti') location.hash = '#pacchetti';
}

function renderAll() {
  tracker.render();
  packs.render();
  album.render();
  const n = album.newCount();
  $('alBadge').hidden = !n;
  $('alBadge').textContent = n;
}

async function boot() {
  load();
  onChange(renderAll);
  tracker.init();
  settings.init({ toast: tracker.toast });
  let catalog = [];
  try { catalog = await loadCatalog(); }
  catch (e) { tracker.toast('Carte non disponibili: ricarica la pagina'); }
  packs.init(catalog, { goAlbum: () => { location.hash = '#collezione'; } });
  album.init(catalog);
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });
  window.addEventListener('hashchange', route);
  update();
  route();
  maybeShowPacks();
  setInterval(() => { update(); if (current === 'pacchetti') packsSeen(); }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    update();
    maybeShowPacks();
  });
}

boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ });
}
