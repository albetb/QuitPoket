// The catalysts on the screen (js/catalysts.js, docs/catalizzatori.md): their symbols, the pieces shared by the Sfida
// tab, the sheet before a battle, the battle and the QR screen, and the list where they are bought and put in a deck.
// Whoever draws one of these asks the switch first (CATALYSTS_ON), or draws only what a battle really has.
import { state } from '../store.js';
import { $, esc, buzz } from '../util.js';
import { CATALYST_SLOTS, CATALYST_NUM } from '../appsettings.js';
import { FIRST_SET, dustIn } from '../cards.js';
import { CATALYSTS, catalystOf, catalystName, catalystText } from '../catalysts.js';
import { ownedCatalysts } from '../duel.js';
import { buyCatalyst, duel, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { ICONS, costHTML } from './card.js';

const svg = (d, w = 2.1) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

/** One symbol for each, told apart at 14 px: the breath, the flame, what piles up, the funnel, the level in a drop, the
 *  hourglass, the links of a chain, two things mixed, what comes back; the curve that halves, the scales, one each in
 *  turn, the bars under a ceiling, the same again, the curve that dips. */
export const SYMBOLS = {
  inalazione: '<path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 14h15a3 3 0 1 1-3 3"/>',
  combustione: '<path d="M12.5 3c.6 3.6 5.3 5.6 5.3 11a5.8 5.8 0 0 1-11.6 0c0-2.2 1-3.8 2.3-5 .3 1.5.9 2.3 1.8 2.7-.3-3.2.6-6.2 2.2-8.7z"/>',
  bioaccumulo: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  filtro: '<path d="M4 5h16l-6.2 7.6V18l-3.6 2v-7.4z"/>',
  soglia: '<path d="M12 3.5s6 6.4 6 10.7a6 6 0 0 1-12 0c0-4.3 6-10.7 6-10.7z"/><path d="M6.3 14h11.4"/>',
  latenza: '<path d="M7 3.5h10M7 20.5h10M8 3.5V7c0 2.5 4 3.5 4 5s-4 2.5-4 5v3.5M16 3.5V7c0 2.5-4 3.5-4 5s4 2.5 4 5v3.5"/>',
  reazione: '<circle cx="5.5" cy="17" r="2.5"/><circle cx="12" cy="7" r="2.5"/><circle cx="18.5" cy="17" r="2.5"/><path d="M6.9 14.9l3.7-5.8M13.4 9.1l3.7 5.8"/>',
  miscela: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>',
  residuo: '<path d="M8.5 5L4.5 9l4 4"/><path d="M4.5 9H14a5 5 0 0 1 0 10h-3"/>',
  emivita: '<path d="M4 4v16h16"/><path d="M4 6c3 0 4 11 16 11.5"/>',
  equilibrio: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.5 6.5h5zM19 7l-2.5 6.5h5z"/>',
  respiro: '<path d="M4 8h14M14.5 4.5L18 8l-3.5 3.5M20 16H6M9.5 12.5L6 16l3.5 3.5"/>',
  saturazione: '<path d="M4 5.5h16"/><path d="M7 20v-5M12 20V9.5M17 20v-7.5"/>',
  assuefazione: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 3.5v4h-4"/>',
  ormesi: '<path d="M4 7c3 13 13 13 16 0"/><circle cx="12" cy="6.5" r="1.6"/>',
};
const PLUS = svg('<path d="M12 5v14M5 12h14"/>', 2.4);

export const symbol = (id, w) => svg(SYMBOLS[id] || '', w);
const tile = id => `<span class="ct-i">${symbol(id)}</span>`;
const names = ids => esc(ids.map(catalystName).join(', '));

/** The three places of a deck, small, on its card. */
export const placesHTML = ids => `<span class="ct-m" role="img" aria-label="${esc(t('cats.title'))}: ${names(ids) || '0'}">${Array.from({ length: CATALYST_SLOTS }, (_, i) => ids[i] ? `<span>${symbol(ids[i])}</span>` : '<span class="no"></span>').join('')}</span>`;

/** The three places in the deck editor: symbol and name, or "Aggiungi". */
export const slotsHTML = ids => Array.from({ length: CATALYST_SLOTS }, (_, i) => ids[i]
  ? `<button class="ct-slot" data-slot="${i}">${tile(ids[i])}<b>${esc(catalystName(ids[i]))}</b></button>`
  : `<button class="ct-slot no" data-slot="${i}">${PLUS}<b>${t('cats.add')}</b></button>`).join('');

/** What catalyst id does, told of the opponent ("Le sue carte..."): a rule says the same of both. */
const foeText = id => catalystOf(id).rule ? catalystText(id) : t('cats.foe.' + id, { n: CATALYST_NUM[id] });

/** Each with its name and what it does, to read: before a battle, in it, and from the other phone's QR. foe: they are
 *  the opponent's. */
export const listHTML = (ids, foe = false) => `<ul class="ct-list">${ids.map(id => `<li>${tile(id)}<span class="ct-t"><b>${esc(catalystName(id))}</b><small>${esc(foe ? foeText(id) : catalystText(id))}</small></span></li>`).join('')}</ul>`;

/** Beside a value the catalysts changed: an arrow, up or down from the card's own (nothing if it is the same). The value
 *  is the one that counts already: "+1" after it would read as still to be added. */
const ARROW = { up: svg('<path d="M12 20V5M5.5 11.5L12 5l6.5 6.5"/>', 3.6), down: svg('<path d="M12 4v15M5.5 12.5L12 19l6.5-6.5"/>', 3.6) };
export const changeHTML = (v, was) => v === was ? '' : `<i class="chg ${v > was ? 'up' : 'down'}" role="img" aria-label="${esc(t('cats.onCard', { n: was }))}">${ARROW[v > was ? 'up' : 'down']}</i>`;

/* ---- the list ---- */
/**
 * What the button of the list does for catalyst c: 'remove' (it is in the deck), 'use' (bought, a place is free), 'full'
 * (bought, no place: off), 'buy', or 'poor' (not enough dust: off). mine: those of the deck; owned: those bought.
 */
export function actionFor(c, { mine, owned, dust }) {
  if (mine.includes(c.id)) return 'remove';
  if (owned.includes(c.id)) return mine.length < CATALYST_SLOTS ? 'use' : 'full';
  return dust >= c.price ? 'buy' : 'poor';
}

/** The one selected when the list opens: that of the place tapped, else the first bought and not in the deck, else the
 *  first not bought. */
export const firstPick = (at, mine, owned) =>
  at || (CATALYSTS.find(c => owned.includes(c.id) && !mine.includes(c.id)) || CATALYSTS.find(c => !owned.includes(c.id)) || CATALYSTS[0]).id;

// The deck's catalysts while the list is open (the editor's: saved with the deck), who is told when they change, and the
// one selected. The tiles are made when it opens and then only updated, so the scroll and the selection stay.
let mine = [], changed = () => {}, sel = '';
const now = () => ({ mine, owned: ownedCatalysts(state.game), dust: dustIn(state.game, FIRST_SET) });

function draw() {
  const s = now();
  $('catDust').innerHTML = `${ICONS.dust}<span>${s.dust}</span>`;
  $('catDust').setAttribute('aria-label', `${t('album.dust')}: ${s.dust}`);
  for (const b of $('catGrid').children) {
    const c = catalystOf(b.dataset.cat), on = mine.includes(c.id), own = s.owned.includes(c.id);
    b.classList.toggle('on', on);
    b.classList.toggle('buy', !own);
    b.setAttribute('aria-pressed', c.id === sel);
    const st = b.lastElementChild;
    st.classList.toggle('ok', own);
    st.innerHTML = own ? t(on ? 'cats.inDeck' : 'cats.owned') : ICONS.dust + c.price;
  }
  const c = catalystOf(sel), act = actionFor(c, s), pay = act === 'buy' || act === 'poor', go = $('catGo');
  $('catName').textContent = catalystName(sel);
  $('catText').textContent = catalystText(sel);
  go.className = 'btn' + (pay ? ' forge' : act === 'remove' ? '' : ' pri');
  go.disabled = act === 'poor' || act === 'full';
  go.dataset.do = act;
  go.innerHTML = pay ? ICONS.dust + c.price : t(act === 'remove' ? 'cats.remove' : 'cats.use');
  if (pay) go.setAttribute('aria-label', t(act === 'buy' ? 'cats.buyLabel' : 'craft.needLabel', { cost: c.price }));
  else go.removeAttribute('aria-label');
  // Why "Usa" is off, under it (the price of one too dear says it by itself).
  $('catWhy').textContent = act === 'full' ? t('cats.full', { n: CATALYST_SLOTS }) : '';
}

/** Open the list for a deck whose catalysts are `ids` (at: the one in the place tapped). change(ids): they changed. */
export function openList(ids, at, change) {
  mine = [...ids];
  changed = change;
  sel = firstPick(at, mine, ownedCatalysts(state.game));
  $('catGrid').innerHTML = CATALYSTS.map(c => `<button class="cg-t" data-cat="${c.id}">${tile(c.id)}<span class="nm">${esc(catalystName(c.id))}</span><span class="cg-p"></span></button>`).join('');
  draw();
  $('catDlg').showModal();
  // A name longer than its tile: a smaller letter, or two lines if it would be too small.
  const nms = [...$('catGrid').querySelectorAll('.nm')], fit = nms.map(e => e.clientWidth / e.scrollWidth);
  nms.forEach((e, i) => {
    if (fit[i] >= 1) return;
    if (fit[i] < .87) e.classList.add('two');
    else e.style.fontSize = `${Math.floor(fit[i] * 98)}%`;
  });
  $('catGrid').scrollTop = 0;
  $('catGrid').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest' });
  if (!duel().seen.cats) {
    $('catIntroP').textContent = t('cats.intro', { n: CATALYST_SLOTS });
    $('catIntroDlg').showModal();
  }
}

function set(ids) {
  mine = ids;
  changed([...mine]);
  buzz(12);
  draw();
}

/** Dust spent does not come back: as for a card, what you have, what it costs and what is left, before the purchase. */
function ask() {
  const c = catalystOf(sel);
  $('catBuyI').innerHTML = tile(sel);
  $('catBuyT').textContent = t('cats.buyTitle', { name: catalystName(sel) });
  $('catBuyP').textContent = catalystText(sel);
  $('catCost').innerHTML = costHTML(dustIn(state.game, c.set), c.price);
  $('catBuyDlg').showModal();
}

export function init() {
  $('catGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    sel = b.dataset.cat;
    draw();
  });
  $('catGo').addEventListener('click', () => {
    const act = $('catGo').dataset.do;
    if (act === 'remove') set(mine.filter(id => id !== sel));
    else if (act === 'use') set([...mine, sel]);
    else if (act === 'buy') ask();
  });
  $('catBuyNo').addEventListener('click', () => $('catBuyDlg').close());
  $('catBuyYes').addEventListener('click', () => {
    if (!$('catBuyDlg').open) return;
    $('catBuyDlg').close();
    if (buyCatalyst(sel)) buzz([30, 50, 60]);
    draw();
  });
  $('catIntroOk').addEventListener('click', () => $('catIntroDlg').close());
  $('catIntroDlg').addEventListener('close', () => duelSeen('cats'));
}
