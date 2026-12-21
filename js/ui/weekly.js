// The Sunday choice: a pop-up that stays until the user picks one option (see weekly.js).
import { $, fmt1 } from '../util.js';
import { weekOffer, chooseWeek } from '../actions.js';
import { t } from '../i18n.js';

/**
 * Choice c ('down' | 'up') of offer o, with its own words when it crosses 0: going down to 0 is quitting,
 * going up from 0 is starting (the average was never above 0) or starting again.
 */
const kind = (c, o) => c === 'down' ? (o.down.to === 0 ? 'quit' : 'down')
  : o.base > 0 ? 'up' : o.smoked ? 'restart' : 'start';

/** Show this Sunday's offer, if there is one still to choose and canShow() allows it now. */
export function maybeShow(canShow) {
  const o = weekOffer(), dlg = $('weekDlg');
  if (!o || dlg.open || !canShow()) return;
  ask(null);
  $('weekTxt').textContent = t('week.text', { avg: fmt1(o.avg), base: o.base });
  $('weekNote').hidden = !!o.down || !o.base;
  $('weekNote').textContent = t('week.noDown', { lim: o.base + 1 });
  const opt = (c, cls, label, sub) => `<button class="btn ${cls} wk-opt" data-c="${c}"><span>${label}</span><small>${sub}</small></button>`;
  $('weekOpts').innerHTML = [
    o.down && opt('down', 'wk-down', t(`week.${kind('down', o)}`, { n: o.down.to }), t('week.packs', { n: o.down.packs })),
    opt('keep', o.down ? '' : 'pri', t('week.keep', { n: o.base }), t('week.packs', { n: o.keep })),
    o.up !== null && opt('up', 'wk-up', t(`week.${kind('up', o)}`, { n: o.up }), t('week.noPacks')),
  ].filter(Boolean).join('');
  dlg.showModal();
}

/** Show the question "are you sure?" for choice c ('down' | 'up'), or the choices again (c = null). */
function ask(c) {
  const o = weekOffer();
  const k = c && o ? kind(c, o) : null;
  $('weekDlg').dataset.ask = c || '';
  $('weekT').textContent = t(!c ? 'week.title' : k === c ? 'week.sure' : `week.ask.${k}`);
  $('weekMain').hidden = !!c;
  $('weekAsk').hidden = !c;
  $('weekTag').hidden = k !== 'start' && k !== 'restart';
  $('weekTag').textContent = t('week.notAdvised');
  if (k) $('weekAskTxt').textContent = t(`week.sure.${k}`, { n: c === 'down' ? o.down.to : o.up });
}

export function init({ onPacks }) {
  const dlg = $('weekDlg');
  dlg.dataset.locked = '1';                                   // no closing without a choice
  dlg.addEventListener('cancel', e => e.preventDefault());    // Esc
  const pick = c => {
    const packs = chooseWeek(c);
    dlg.close();
    if (packs) onPacks(packs);
  };
  $('weekOpts').addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    if (b.dataset.c === 'keep') pick('keep');                 // taking the packs needs no confirmation
    else ask(b.dataset.c);
  });
  $('weekYes').addEventListener('click', () => pick(dlg.dataset.ask));
  $('weekBack').addEventListener('click', () => ask(null));
}
