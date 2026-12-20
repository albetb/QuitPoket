// Settings sheet: prices, average, start date, theme, backup.
import { state, exportJSON, importJSON } from '../store.js';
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

export function init({ toast }) {
  const dlg = $('setDlg');
  $('openSet').addEventListener('click', () => {
    const c = state.cfg;
    $('price').value = c.price; $('perPack').value = c.perPack; $('base').value = c.base;
    $('start').value = c.start || ''; $('start').max = key(new Date());
    $('bkMsg').textContent = '';
    dlg.showModal();
  });
  $('cancelSet').addEventListener('click', () => dlg.close());
  $('setForm').addEventListener('submit', e => {
    e.preventDefault();
    saveCfg({
      price: Math.max(0, +$('price').value || 0),
      perPack: Math.max(1, Math.round(+$('perPack').value || 20)),
      base: Math.max(0, Math.round(+$('base').value || 0)),
      start: $('start').value || '',
    });
    dlg.close();
    toast('Impostazioni salvate');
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
    } catch (err) {
      $('bkMsg').textContent = 'Questo file non è un backup valido';
    }
  });
}
