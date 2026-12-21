// Settings sheet: prices, average, start date, theme, backup, delete data.
// On first run it opens in "setup" mode: empty required fields, no way out but saving.
import { state, exportJSON, importJSON, wipe } from '../store.js';
import { $, key } from '../util.js';
import { saveCfg, update } from '../actions.js';
import { t, lang, LANGS, saveLang } from '../i18n.js';
import { MAX_BASE, MAX_PER_PACK } from '../appsettings.js';

const THEMES = ['light', 'dark', 'auto'];

function applyTheme(m) {
  if (m === 'light' || m === 'dark') document.documentElement.dataset.mode = m;
  else { m = 'auto'; delete document.documentElement.dataset.mode; }
  for (const b of $('theme').children) b.setAttribute('aria-pressed', b.dataset.m === m);
  try { localStorage.setItem('sig-theme', m); } catch (e) { /* ignore */ }
}

function download() {
  const blob = new Blob([exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `quitpoket-backup-${key(new Date())}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Open the settings. setup: first run, the fields start empty and must be filled. */
export function open({ setup = false } = {}) {
  const dlg = $('setDlg'), c = state.cfg;
  $('price').value = setup ? '' : c.price;
  $('perPack').value = c.perPack;
  $('base').value = setup ? '' : c.base;
  for (const id of ['price', 'perPack', 'base']) $(id).required = setup;
  // The average is chosen once: afterwards it changes only with the Sunday bonus, so the field is not shown
  // (it is in the pill on the tracker). Hidden, it still sends the current value with the form.
  $('baseBox').hidden = !setup;
  $('baseHelp').textContent = t('settings.baseSetup');
  $('price').placeholder = t('settings.pricePh');
  $('base').placeholder = t('settings.basePh');
  $('start').value = c.start || key(new Date()); $('start').max = key(new Date());
  $('bkMsg').textContent = '';
  $('setTitle').textContent = t(setup ? 'settings.setupTitle' : 'settings.title');
  $('cancelSet').hidden = setup;
  $('dataGroup').hidden = setup;
  dlg.dataset.locked = setup ? '1' : '';
  appVersion().then(v => { $('appVer').hidden = !v; $('appVer').textContent = v ? t('settings.version', { v }) : ''; });
  if (!dlg.open) dlg.showModal();
}

/** The app's version, to tell when reporting a bug: the number of the service worker's cache (sw.js, CACHE),
 *  the files actually in use. '' without a service worker (served locally, or unsupported). */
async function appVersion() {
  try {
    const n = (await caches.keys()).map(k => +(/^quitpoket-v(\d+)$/.exec(k)?.[1] || 0));
    return Math.max(0, ...n) || '';
  } catch (e) { return ''; }
}

export function init({ toast, onFirstSave }) {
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
  dlg.addEventListener('cancel', e => { if (dlg.dataset.locked) e.preventDefault(); }); // Esc during setup
  $('setForm').addEventListener('submit', e => {
    e.preventDefault();
    const first = saveCfg({
      price: Math.max(0, Math.round((+$('price').value || 0) * 100) / 100),
      perPack: Math.min(MAX_PER_PACK, Math.max(1, Math.round(+$('perPack').value || 20))),
      base: Math.min(MAX_BASE, Math.max(0, Math.round(+$('base').value || 0))),
      start: $('start').value || '',
    });
    dlg.dataset.locked = '';
    dlg.close();
    if (first) onFirstSave(); else toast(t('settings.saved'));
  });

  $('theme').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) applyTheme(b.dataset.m); });
  let m = 'auto';
  try { m = localStorage.getItem('sig-theme') || 'auto'; } catch (e) { /* ignore */ }
  applyTheme(m);

  // Language, under the theme: a choice reloads the app in that language.
  $('lang').innerHTML = Object.entries(LANGS).map(([code, name]) => `<button type="button" data-l="${code}" lang="${code}" aria-pressed="${code === lang}">${name}</button>`).join('');
  $('lang').addEventListener('click', e => {
    const b = e.target.closest('[data-l]');
    if (!b || b.dataset.l === lang) return;
    saveLang(b.dataset.l);
    location.reload();
  });

  $('bkExport').addEventListener('click', () => { download(); $('bkMsg').textContent = t('settings.exported'); });
  $('bkImport').addEventListener('click', () => $('bkFile').click());
  $('bkFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!confirm(t('settings.importAsk'))) return;
    try {
      const prefs = importJSON(await f.text());
      update();
      if (THEMES.includes(prefs.theme)) applyTheme(prefs.theme);
      // The backup's language: the texts are loaded at start, so the app reloads in it (the data is already saved).
      if (LANGS[prefs.lang] && prefs.lang !== lang) { saveLang(prefs.lang); location.reload(); return; }
      $('bkMsg').textContent = t('settings.imported');
      if (dlg.dataset.locked && state.setup.done) { dlg.dataset.locked = ''; dlg.close(); }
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
