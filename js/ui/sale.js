// The pop-up that says, once for each collection, that its alternative cards can now be made with dust (sale.js).
import { state } from '../store.js';
import { $ } from '../util.js';
import { saleSeen } from '../actions.js';
import { saleNews } from '../sale.js';

let catalog = [], set = null;

/** Show it, if a collection has just been finished and canShow() allows it now. */
export function maybeShow(canShow) {
  const dlg = $('saleDlg');
  if (!state.game || dlg.open || !canShow()) return;
  set = saleNews(state.game, catalog);
  if (set !== null) dlg.showModal();
}

/** onAlbum: take the player to the collection. */
export function init(cat, { onAlbum }) {
  catalog = cat;
  const dlg = $('saleDlg');
  $('saleOk').addEventListener('click', () => { dlg.close(); onAlbum(); });
  dlg.addEventListener('close', () => { if (set !== null) saleSeen(set); set = null; }); // however it is closed
}
