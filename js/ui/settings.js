// Settings sheet, in three panels with their tabs (settabs.js): the tracker (price and its currency, average, start date), the look (language,
// theme, accent colour), the data (backup, delete). "Salva" keeps what was changed in the first two; closed in any other way, all goes back as it
// was: the theme and the colour too, which show at once. What is done to the data is done at once.
// On first run it opens in "setup" mode: empty required fields, no way out but saving.
import { state, exportJSON, importJSON, wipe } from '../store.js';
import { $, dateKey, dayOf, CURRENCIES, guessCurrency } from '../util.js';
import { saveCfg, update, resetToDo } from '../actions.js';
import { cleanAlt } from '../cards.js';
import { t, lang, LANGS, saveLang } from '../i18n.js';
import { panels } from './settabs.js';
import { MAX_BASE, MAX_PER_PACK } from '../appsettings.js';

const THEMES = ['light', 'dark'];
/** The accent colours, in the order of their card (by hue, and of a hue from light to deep; two rows of five), and the default. Their colours are in base.css
 *  ([data-accent], [data-acc]), their names in the locales (settings.acc.<id>). */
const ACCENTS = ['leaf', 'forest', 'aqua', 'teal', 'lagoon', 'sky', 'ocean', 'wisteria', 'orchid', 'cherry'], ACCENT = 'teal';
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/** The phone's status bar goes on from the banner's band: the same colour. Once the start screen, green as the bar until then, has gone. */
const paintStatusBar = () => (window.splash || { then: fn => fn() }).then(() => {
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.querySelector('.banner'), '::before').color;
});

// The theme and the colour in use and saved; one being tried in the sheet is not saved.
let kept = { theme: '', accent: '' };

/** The theme, saved on this device (not if it is only being tried: `keep`). Anything else (nothing saved yet: the first run; "like the phone", from older
 *  versions or backups) becomes the phone's theme now, saved: from then on the app keeps it. */
function applyTheme(m, keep = true) {
  if (!THEMES.includes(m)) m = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.mode = m;
  for (const b of $('theme').children) b.setAttribute('aria-pressed', b.dataset.m === m);
  if (keep) { kept.theme = m; try { localStorage.setItem('sig-theme', m); } catch (e) { /* ignore */ } }
  paintStatusBar();
}

/** The accent colour, saved on this device as the theme; an unknown one is the default. */
function applyAccent(a, keep = true) {
  if (!ACCENTS.includes(a)) a = ACCENT;
  document.documentElement.dataset.accent = a;
  for (const b of $('accents').children) b.setAttribute('aria-pressed', b.dataset.acc === a);
  if (keep) { kept.accent = a; try { localStorage.setItem('qp-accent', a); } catch (e) { /* ignore */ } }
  paintStatusBar();
}

let currency = 'eur'; // the one shown in the sheet: saved with the rest
let language = lang;  // the one chosen in the sheet: the app reloads in it once saved
function showLanguage(l) {
  language = l;
  for (const b of $('lang').children) b.setAttribute('aria-pressed', b.dataset.l === l);
}

let row = null; // the panels (settabs.js)
const TAB = 'qp-set-tab'; // the last one seen, on this device: the sheet opens on it
const lastTab = () => { try { return Math.min(2, Math.max(0, +localStorage.getItem(TAB) || 0)); } catch (e) { return 0; } };
const setup = () => $('setDlg').dataset.locked === '1';

/** Show a currency on the price's button and in its card; an unknown one is the euro. */
function showCurrency(c) {
  currency = Object.hasOwn(CURRENCIES, c) ? c : 'eur';
  const b = $('curBtn');
  b.textContent = CURRENCIES[currency];
  b.classList.toggle('long', CURRENCIES[currency].length > 1);
  b.setAttribute('aria-label', `${t('settings.currency')}: ${t('settings.cur.' + currency)}`);
  for (const x of $('curPop').children) x.setAttribute('aria-pressed', x.dataset.cur === currency);
}

/** Download a backup of everything, as a file. */
export function download() {
  const blob = new Blob([exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `quitpoket-backup-${dateKey(new Date())}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** The fields as they are saved. setup: first run, they start empty. */
function fill(setup = false) {
  const c = state.cfg;
  $('price').value = setup ? '' : c.price;
  showCurrency(setup ? guessCurrency() : c.currency);
  $('perPack').value = c.perPack;
  $('base').value = setup ? '' : c.base;
  for (const id of ['price', 'perPack', 'base']) $(id).required = setup;
  // The average is chosen once: afterwards it changes only with the Sunday bonus, so the field is not shown
  // (it is in the pill on the tracker). Hidden, it still sends the current value with the form.
  $('baseBox').hidden = !setup;
  $('baseHelp').textContent = t('settings.baseSetup');
  $('price').placeholder = t('settings.pricePh');
  $('base').placeholder = t('settings.basePh');
  $('start').max = dayOf(Date.now()); $('start').value = c.start || $('start').max;
  showLanguage(lang);
}

/** Open the settings, on the panel seen last. setup: first run, the fields start empty and must be filled. */
export function open({ setup = false } = {}) {
  const dlg = $('setDlg');
  fill(setup);
  $('bkMsg').textContent = '';
  $('cancelSet').hidden = setup;
  $('dataGroup').hidden = setup;
  dlg.dataset.locked = setup ? '1' : '';
  row.show(setup ? 0 : lastTab(), false);
  for (const p of $('setTrack').children) p.scrollTop = 0;
  appVersion().then(v => { $('appVer').hidden = !v; $('appVer').textContent = v ? t('settings.version', { v }) : ''; });
  if (!dlg.open) dlg.showModal();
}

/** The app's version, to tell when reporting a bug: the number of the service worker's cache (sw.js, CACHE),
 *  the files actually in use. Without a cache (served over http, or not installed yet) it is read from sw.js itself.
 *  '' only if that cannot be read either. */
async function appVersion() {
  try {
    const n = Math.max(0, ...(await caches.keys()).map(k => +(/^quitpoket-v(\d+)$/.exec(k)?.[1] || 0)));
    if (n) return n;
  } catch (e) { /* no caches over http */ }
  try {
    return /quitpoket-v(\d+)/.exec(await (await fetch('sw.js', { cache: 'no-cache' })).text())?.[1] || '';
  } catch (e) { return ''; }
}

/**
 * A small card (pop) that a button (btn) of the sheet opens: under it or, without room in the sheet, above it. The button
 * again, a tap outside (it only closes the card, as the filters' menu) or Esc (not the settings) close it. Returns the
 * function that closes it.
 */
function popCard(dlg, btn, pop) {
  const show = () => {
    pop.classList.remove('up');
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    // Under the button if it fits in the visible part of the sheet, else above if that fits better.
    const box = dlg.getBoundingClientRect(), b = btn.getBoundingClientRect(), h = pop.offsetHeight + 10;
    const below = box.bottom - b.bottom, above = b.top - box.top;
    if (below < h && above > below) pop.classList.add('up');
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', onKey, true);
  };
  const hide = () => {
    if (pop.hidden) return;
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey, true);
  };
  // A tap outside the card and its button: the click it makes does nothing else (a tap that scrolls makes none).
  function outside(e) {
    if (pop.contains(e.target) || btn.contains(e.target)) return;
    hide();
    const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
    document.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', swallow, true), 500);
  }
  function onKey(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    hide();
  }
  btn.addEventListener('click', () => { if (pop.hidden) show(); else hide(); });
  dlg.addEventListener('close', hide);
  return hide;
}

/** catalog(): the cards, once they are loaded (an empty list before). */
export function init({ onFirstSave, catalog }) {
  const dlg = $('setDlg');
  $('openSet').addEventListener('click', () => open());
  $('cancelSet').addEventListener('click', () => dlg.close());
  // While typing: whole numbers for cigarettes per pack and average, at most 2 decimals for the price;
  // cigarettes per pack and average no higher than their maximum.
  const limit = (id, dec, max = Infinity) => {
    if (max < Infinity) $(id).max = max;
    $(id).addEventListener('input', e => {
      const el = e.target, v = el.valueAsNumber, f = 10 ** dec;
      if (v > max) el.value = max;
      else if (Number.isFinite(v) && Math.round(v * f) / f !== v) el.value = (Math.trunc(v * f) / f).toFixed(dec);
    });
  };
  limit('price', 2); limit('perPack', 0, MAX_PER_PACK); limit('base', 0, MAX_BASE);
  $('setForm').addEventListener('submit', e => {
    e.preventDefault();
    const first = saveCfg({
      price: Math.max(0, Math.round((+$('price').value || 0) * 100) / 100),
      perPack: Math.min(MAX_PER_PACK, Math.max(1, Math.round(+$('perPack').value || 20))),
      base: Math.min(MAX_BASE, Math.max(0, Math.round(+$('base').value || 0))),
      start: $('start').value || '',
      currency,
    });
    applyTheme(document.documentElement.dataset.mode);
    applyAccent(document.documentElement.dataset.accent);
    dlg.dataset.locked = '';
    dlg.close();
    if (first) onFirstSave();
    if (language !== lang) { saveLang(language); location.reload(); }
  });
  // Closed without saving, however it was: what was being tried goes back. (Saved, it is already the one kept.)
  dlg.addEventListener('close', () => {
    const now = document.documentElement.dataset;
    if (now.mode !== kept.theme) applyTheme(kept.theme);
    if (now.accent !== kept.accent) applyAccent(kept.accent);
  });

  row = panels({ view: $('setView'), track: $('setTrack'), bar: $('setTabs'), shown: i => {
    $('setTitle').textContent = t(setup() && !i ? 'settings.setupTitle' : 'settings.title');
    if (!setup()) try { localStorage.setItem(TAB, i); } catch (e) { /* ignore */ }
  } });
  // A field that stops "Salva" (empty on the first run) is in the first panel: from another one it comes back before the browser points at it.
  $('setForm').addEventListener('invalid', e => {
    if (!row.at()) return;
    e.preventDefault();
    row.show(0, false);
    setTimeout(() => $('setForm').reportValidity());
  }, true);

  $('theme').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) applyTheme(b.dataset.m, false); });
  let m = null, a = null;
  try { m = localStorage.getItem('sig-theme'); a = localStorage.getItem('qp-accent'); } catch (e) { /* ignore */ }
  applyTheme(m);

  // Accent colour: a tap shows it at once.
  const pop = $('accents');
  pop.innerHTML = ACCENTS.map(id => `<button type="button" data-acc="${id}" aria-label="${t('settings.acc.' + id)}">${TICK}</button>`).join('');
  applyAccent(a);
  pop.addEventListener('click', e => { const b = e.target.closest('[data-acc]'); if (b) applyAccent(b.dataset.acc, false); });

  // Currency: the round button beside the price opens the card of the symbols; a choice closes it.
  const cur = $('curPop');
  cur.innerHTML = Object.entries(CURRENCIES).map(([id, s]) => `<button type="button" data-cur="${id}"${s.length > 1 ? ' class="long"' : ''} aria-label="${t('settings.cur.' + id)}">${s}</button>`).join('');
  const hideCur = popCard(dlg, $('curBtn'), cur);
  cur.addEventListener('click', e => {
    const b = e.target.closest('[data-cur]');
    if (!b) return;
    showCurrency(b.dataset.cur);
    hideCur();
    $('curBtn').focus({ preventScroll: true }); // the button pressed is gone with the card
  });

  // Language: the app reloads in it once saved; on the first run at once, as who cannot read the fields cannot fill them either.
  $('lang').innerHTML = Object.entries(LANGS).map(([code, name]) => `<button type="button" data-l="${code}" lang="${code}" aria-pressed="${code === lang}">${name}</button>`).join('');
  $('lang').addEventListener('click', e => {
    const b = e.target.closest('[data-l]');
    if (!b) return;
    showLanguage(b.dataset.l);
    if (setup() && language !== lang) { saveLang(language); location.reload(); }
  });

  $('bkExport').addEventListener('click', () => { download(); $('bkMsg').textContent = t('settings.exported'); });
  $('bkImport').addEventListener('click', () => $('bkFile').click());
  $('bkFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!confirm(t('settings.importAsk'))) return;
    try {
      const prefs = importJSON(await f.text());
      if (state.game) cleanAlt(state.game, catalog()); // the versions that no card has
      update();
      if (prefs.theme) applyTheme(prefs.theme);
      if (prefs.accent) applyAccent(prefs.accent);
      // The backup's language: the texts are loaded at start, so the app reloads in it (the data is already saved).
      if (LANGS[prefs.lang] && prefs.lang !== lang) { saveLang(prefs.lang); location.reload(); return; }
      // The fields too, or "Salva" would put the old ones back.
      if (state.setup.done) fill();
      $('bkMsg').textContent = t('settings.imported');
      // A backup from before the reset: out of the way of its pop-up, which comes as this closes (main.js).
      if ((dlg.dataset.locked && state.setup.done) || resetToDo()) { dlg.dataset.locked = ''; dlg.close(); }
    } catch (err) {
      $('bkMsg').textContent = t('settings.importBad');
    }
  });

  // Delete all data: a switch must be turned on before the button works.
  const wd = $('wipeDlg');
  $('wipeBtn').addEventListener('click', () => { $('wipeSure').checked = false; $('wipeYes').disabled = true; wd.showModal(); });
  $('wipeSure').addEventListener('change', e => { $('wipeYes').disabled = !e.target.checked; });
  $('wipeNo').addEventListener('click', () => wd.close());
  $('wipeYes').addEventListener('click', () => {
    if (!$('wipeSure').checked) return;
    wipe();
    location.hash = '';
    location.reload();
  });
}
