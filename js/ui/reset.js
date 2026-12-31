// The pop-up of the reset (reset.js): what starts over and why, how many packs come back, and a switch, already on, that
// downloads a backup just before. It cannot be closed without its button, and comes before every other pop-up.
import { $ } from '../util.js';
import { resetToDo, resetPacks, resetCollection } from '../actions.js';
import { DECK_POINTS } from '../appsettings.js';
import { t } from '../i18n.js';
import { download } from './settings.js';

/** Show it, if the collection has still to start over and canShow() allows it now. */
export function maybeShow(canShow) {
  const dlg = $('resetDlg');
  if (!resetToDo() || dlg.open || !canShow()) return;
  $('resetPacks').innerHTML = t('reset.packs', { n: resetPacks() });
  $('resetNews').textContent = t('reset.news', { n: DECK_POINTS });
  $('resetBackup').checked = true;
  $('resetErr').hidden = true;
  dlg.showModal();
  dlg.scrollTop = 0;
}

/** onDone: the collection has just started over. */
export function init({ onDone }) {
  const dlg = $('resetDlg');
  dlg.dataset.locked = '1';                                   // no closing without starting over (sheet.js)
  $('resetOk').addEventListener('click', () => {
    if (!resetToDo()) return;                                 // a second tap while it closes
    // First the backup, of the game as it still is: if it cannot be made, nothing is lost.
    if ($('resetBackup').checked) {
      try { download(); } catch (e) { $('resetErr').hidden = false; return; }
    }
    resetCollection();
    dlg.close();
    onDone();
  });
}
