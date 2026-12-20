// Boot: load data and catalog, wire the views, keep the timer ticking.
import { load, onChange } from './store.js';
import { $ } from './util.js';
import { update } from './actions.js';
import { loadCatalog } from './cards.js';
import * as tracker from './ui/tracker.js';
import * as packs from './ui/packs.js';
import * as album from './ui/album.js';
import * as settings from './ui/settings.js';

const VIEWS = { tracker: 'Tracker', album: 'Album' };

function route() {
  const v = location.hash === '#album' ? 'album' : 'tracker';
  for (const id of Object.keys(VIEWS)) $('view-' + id).hidden = id !== v;
  for (const a of document.querySelectorAll('.tabs a')) a.toggleAttribute('aria-current', a.dataset.v === v);
  document.querySelector('.tabs a[aria-current]')?.setAttribute('aria-current', 'page');
  $('title').textContent = VIEWS[v];
  window.scrollTo(0, 0);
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
  packs.init(catalog, { goAlbum: () => { location.hash = '#album'; } });
  album.init(catalog);
  for (const d of document.querySelectorAll('dialog:not(.full)')) d.addEventListener('click', e => { if (e.target === d) d.close(); });
  window.addEventListener('hashchange', route);
  route();
  update();
  setInterval(update, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}

boot();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ });
}
