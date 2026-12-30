// The Sunday choice: a pop-up that stays until the user picks one option, or until the Sunday ends: then it closes
// by itself and the keep bonus is given (actions.js; see weekly.js).
import { $, fmt1 } from '../util.js';
import { weekOffer, weekShown, chooseWeek, weekNews, weekNewsSeen } from '../actions.js';
import { state } from '../store.js';
import { t } from '../i18n.js';

/**
 * Choice c ('down' | 'down2' | 'up') of offer o, with its own words when it crosses 0: going down to 0 is quitting,
 * going up from 0 is starting (the average was never above 0) or starting again. Down by 2 has the words of down.
 */
const kind = (c, o) => c !== 'up' ? (o[c].to === 0 ? 'quit' : 'down')
  : o.base > 0 ? 'up' : o.smoked ? 'restart' : 'start';

let day = null;      // the Sunday of the offer on screen
let packsGiven;      // init's onPacks

/**
 * Tell about the Sundays gone by without a choice, if there is something to tell; else show this Sunday's offer, if
 * there is one still to choose. Only when canShow() allows it now.
 */
export function maybeShow(canShow) {
  const o = weekOffer(), dlg = $('weekDlg');
  if (dlg.open && o?.day !== day) { dlg.close(); packsGiven(); return; }   // its Sunday is over, the bonus is given
  const news = weekNews(), auto = $('weekAutoDlg');
  if (news) {
    if (auto.open || !canShow()) return;
    $('weekAutoTxt').textContent = t('week.auto.text', { n: news, base: state.cfg.base });
    auto.showModal();
    return;
  }
  if (!o || dlg.open || !canShow()) return;
  weekShown();
  day = o.day;
  ask(null);
  $('weekTxt').textContent = t('week.text', { avg: fmt1(o.avg), base: o.base });
  $('weekNote').hidden = !!o.down || !o.base;
  $('weekNote').textContent = t('week.noDown', { lim: o.base + 1 });
  const opt = (c, cls, label, sub) => `<button class="btn ${cls} wk-opt" data-c="${c}"><span>${label}</span><small>${sub}</small></button>`;
  $('weekOpts').innerHTML = [
    o.down2 && opt('down2', 'wk-down wk-down2', t(`week.${kind('down2', o)}`, { n: o.down2.to }), t('week.packs', { n: o.down2.packs })),
    o.down && opt('down', 'wk-down', t(`week.${kind('down', o)}`, { n: o.down.to }), t('week.packs', { n: o.down.packs })),
    opt('keep', o.down ? '' : 'pri', t('week.keep', { n: o.base }), t('week.packs', { n: o.keep })),
    o.up !== null && opt('up', 'wk-up', t(`week.${kind('up', o)}`, { n: o.up }), t('week.noPacks')),
  ].filter(Boolean).join('');
  dlg.showModal();
}

/** Show the question "are you sure?" for choice c ('keep' | 'down' | 'down2' | 'up'), or the choices again (c = null). */
function ask(c) {
  const o = weekOffer();
  const k = !c || !o ? null : c === 'keep' ? c : kind(c, o);
  $('weekDlg').dataset.ask = c || '';
  $('weekT').textContent = t(!c ? 'week.title' : ['keep', 'down', 'up'].includes(k) ? 'week.sure' : `week.ask.${k}`);
  $('weekMain').hidden = !!c;
  $('weekAsk').hidden = !c;
  $('weekTag').hidden = !['up', 'start', 'restart'].includes(k);
  $('weekTag').textContent = t('week.notAdvised');
  if (k === 'keep') $('weekAskTxt').textContent = t('week.sure.keep', { n: o.keep, base: o.base });
  else if (k) $('weekAskTxt').textContent = t(`week.sure.${k}`, { n: c === 'up' ? o.up : o[c].to });
}

export function init({ onPacks }) {
  packsGiven = onPacks;
  const dlg = $('weekDlg');
  dlg.dataset.locked = '1';                                   // no closing without a choice
  dlg.addEventListener('cancel', e => e.preventDefault());    // Esc
  const pick = c => {
    const packs = chooseWeek(c);
    dlg.close();
    if (packs !== 0) onPacks(packs);                          // null: the Sunday had just ended, the bonus is given
  };
  $('weekOpts').addEventListener('click', e => {
    const b = e.target.closest('[data-c]');
    if (b) ask(b.dataset.c);
  });
  $('weekYes').addEventListener('click', () => pick(dlg.dataset.ask));
  $('weekBack').addEventListener('click', () => ask(null));

  // The notice of the automatic bonus: told once it is dismissed, then to the packs.
  const auto = $('weekAutoDlg');
  auto.dataset.locked = '1';
  auto.addEventListener('cancel', e => e.preventDefault());
  $('weekAutoOk').addEventListener('click', () => {
    const n = weekNews();
    weekNewsSeen();
    auto.close();
    if (n) onPacks(n);
  });
}
