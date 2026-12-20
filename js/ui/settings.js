// Settings sheet: prices, average, start date, theme, backup, delete data.
// On first run it opens in "setup" mode: empty required fields, no way out but saving.
import { state, exportJSON, importJSON, wipe } from '../store.js';
import { $, key } from '../util.js';
import { saveCfg, update } from '../actions.js';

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
  $('price').placeholder = 'es. 5,50';
  $('base').placeholder = 'es. 12';
  $('start').value = c.start || key(new Date()); $('start').max = key(new Date());
  $('bkMsg').textContent = '';
  $('setTitle').textContent = setup ? 'Quanto fumi?' : 'Impostazioni';
  $('cancelSet').hidden = setup;
  $('dataGroup').hidden = setup;
  dlg.dataset.locked = setup ? '1' : '';
  if (!dlg.open) dlg.showModal();
}

export function init({ toast, onFirstSave }) {
  const dlg = $('setDlg');
  $('openSet').addEventListener('click', () => open());
  $('cancelSet').addEventListener('click', () => dlg.close());
  dlg.addEventListener('cancel', e => { if (dlg.dataset.locked) e.preventDefault(); }); // Esc during setup
  $('setForm').addEventListener('submit', e => {
    e.preventDefault();
    const first = saveCfg({
      price: Math.max(0, +$('price').value || 0),
      perPack: Math.max(1, Math.round(+$('perPack').value || 20)),
      base: Math.max(1, Math.round(+$('base').value || 1)),
      start: $('start').value || '',
    });
    dlg.dataset.locked = '';
    dlg.close();
    if (first) onFirstSave(); else toast('Impostazioni salvate');
  });

  $('theme').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) applyTheme(b.dataset.m); });
  let m = 'auto';
  try { m = localStorage.getItem('sig-theme') || 'auto'; } catch (e) { /* ignore */ }
  applyTheme(m);

  $('bkExport').addEventListener('click', () => { download(); $('bkMsg').textContent = 'Backup scaricato'; });
  $('bkImport').addEventListener('click', () => $('bkFile').click());
  $('bkFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!confirm('Sostituire tutti i dati di questo telefono con quelli del backup?')) return;
    try {
      importJSON(await f.text());
      update();
      $('bkMsg').textContent = 'Backup caricato';
      if (dlg.dataset.locked && state.setup.done) { dlg.dataset.locked = ''; dlg.close(); }
    } catch (err) {
      $('bkMsg').textContent = 'Questo file non è un backup valido';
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
