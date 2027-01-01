// Crafting with dust: a full screen like opening a pack, opened from the detail of a card (album.js).
import { state } from '../store.js';
import { $ } from '../util.js';
import { craftCost, codeOf, dustIn, setOf, SECRET } from '../cards.js';
import { craft, markSeen } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, costHTML, pad3 } from './card.js';
import { deal, glowIn, liftHTML } from './reveal.js';
import { still } from './drag.js';
import { leave } from './flight.js';
import { aimAll } from './sun.js';

let catalog = [], onMade = () => {};

export const costOf = c => craftCost(c.rarity, c.ver);
// The secret card stays a secret until it is turned: no number.
const numOf = c => c.ver === SECRET ? '???' : c.ver ? codeOf(c) : pad3(c.id);

// Its own stage (not redrawn by render()): the confirmation with the dust, then the card to turn (reveal.js).
// The card of the confirmation floats over its shadow like the one to turn (reveal.js liftHTML): made, it is the card
// to turn (deal() 'here'), moving to its new place.
// made: another version just made, for the detail under this screen (onMade).
let forging = null, dealt = null, made = null;
const glow = c => glowIn($('forgeDlg'))(c);

/** Ask whether to make card c, if there is the dust for it. */
export function ask(c) {
  const have = dustIn(state.game, setOf(c)), cost = costOf(c);
  if (have < cost) return;
  forging = c;
  $('forgeStage').innerHTML = `<div class="step">${t('craft.title', { num: numOf(c) })}</div>
${liftHTML(cardHTML(c, { mode: 'deal', attrs: 'aria-hidden="true"' }))}
<div class="cost">${costHTML(have, cost)}</div>
<div class="row"><button class="btn" data-act="cancel">${t('common.cancel')}</button><button class="btn forge" data-act="craft">${t('craft.do')}</button></div>`;
  glow();
  $('forgeDlg').showModal();
  aimAll($('forgeStage')); // its shadow, from where it stands (sun.js)
}

function make() {
  const c = forging;
  if (!c || !craft(c, catalog)) return $('forgeDlg').close();
  markSeen(c.id);
  if (c.ver) made = c;
  dealt = deal($('forgeStage'), c, { step: t('craft.card', { num: numOf(c) }), glow, from: 'here' });
}

/** Once, while this screen still covers the detail. */
function showMade() {
  const c = made;
  made = null;
  if (c) onMade(c);
}
function end() { showMade(); $('forgeDlg').close(); }

function tap() {
  const turned = dealt?.tap({ tag: ['new', t('reveal.new')], hint: t('reveal.tapClose'), label: t('common.close') });
  if (turned) return;
  // Taken: it leaves to the right, as in a pack, then the screen closes.
  const spot = $('forgeStage').querySelector(':scope>.rv-spot:not(.rv-gone)');
  if (!spot || still()) return end();
  spot.classList.add('rv-gone');
  spot.inert = true;
  leave(spot, 1, end);
}

/** onMade(card): another version of a card was just made. */
export function init(cat, opts) {
  catalog = cat;
  onMade = opts.onMade;
  $('forgeStage').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'cancel') return $('forgeDlg').close();
    if (act === 'craft') return make();
    if (e.target.closest('[data-deal]')) tap();
  });
  $('forgeDlg').addEventListener('close', () => { showMade(); forging = null; dealt?.cancel(); dealt = null; glow(); });
}
