// Offline support. App files: network first (so updates arrive as soon as you are online),
// cached copy when offline. The font and the logos: cache first (they change only with CACHE). The network request always asks the server whether the file
// changed (cache: 'no-cache'): the browser's own cache could otherwise mix new and old files of the app.
const CACHE = 'quitpoket-v379';

const APP = [
  './', 'index.html', 'manifest.webmanifest',
  'css/base.css', 'css/tracker.css', 'css/card.css', 'css/packs.css', 'css/album.css', 'css/duel.css', 'css/fight.css', 'css/run.css',
  'js/main.js', 'js/i18n.js', 'locales/it.js', 'locales/en.js', 'locales/es.js', 'js/util.js', 'js/appsettings.js', 'js/store.js', 'js/stats.js', 'js/packs.js', 'js/cards.js', 'js/secret.js', 'js/weekly.js', 'js/reset.js', 'js/sale.js', 'js/holidays.js', 'js/events.js', 'js/actions.js', 'js/battle.js', 'js/catalysts.js', 'js/hand.js', 'js/duel.js', 'js/enemies.js', 'js/pvp.js', 'js/run.js', 'js/relics.js',
  'js/ui/card.js', 'js/ui/icons.js', 'js/ui/molecule.js', 'js/ui/cardinfo.js', 'js/ui/reveal.js', 'js/ui/tracker.js', 'js/ui/packs.js', 'js/ui/album.js', 'js/ui/forge.js', 'js/ui/filters.js', 'js/ui/settings.js', 'js/ui/settabs.js', 'js/ui/weekly.js', 'js/ui/reset.js', 'js/ui/sale.js', 'js/ui/holiday.js', 'js/ui/event.js', 'js/ui/duel.js', 'js/ui/deck.js', 'js/ui/minis.js', 'js/ui/fight.js', 'js/ui/fightend.js', 'js/ui/marks.js', 'js/ui/foes.js', 'js/ui/flight.js', 'js/ui/burst.js', 'js/ui/volley.js', 'js/ui/paint.js', 'js/ui/drag.js', 'js/ui/hand.js', 'js/ui/pile.js', 'js/ui/catalysts.js', 'js/ui/rail.js', 'js/ui/sun.js', 'js/ui/pvp.js', 'js/ui/run.js', 'js/ui/runart.js', 'js/ui/odds.js', 'js/ui/sheet.js', 'js/ui/roll.js', 'js/ui/days.js', 'js/ui/press.js', 'js/ui/tabs.js', 'js/ui/zoom.js',
  'fonts/nunito.woff2',
  'logos/1-it.svg', 'logos/1-it-line.svg', 'logos/1-en.svg', 'logos/1-en-line.svg', 'logos/1-es.svg', 'logos/1-es-line.svg',
  'js/vendor/qrcode.js', 'js/vendor/jsQR.min.js',
  'data/sostanze.json', 'data/sostanze.en.json', 'data/sostanze.es.json', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.woff2$|\/logos\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
  } else {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  }
});
