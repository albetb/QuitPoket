// The catalysts on the screen (js/catalysts.js, docs/catalizzatori.md): their symbols, the pieces shared by the Sfida
// tab, the sheet before a battle, the battle and the QR screen, and the list where they are bought and put in a deck.
// Whoever draws one of these asks the switch first (CATALYSTS_ON), or draws only what a battle really has.
import { state } from '../store.js';
import { $, esc, buzz } from '../util.js';
import { CATALYST_SLOTS, CATALYST_NUM } from '../appsettings.js';
import { dustIn, setOf, setsOf } from '../cards.js';
import { CATALYSTS, catalystOf, effectOf, catalystName, catalystText } from '../catalysts.js';
import { ownedCatalysts, catalystShare } from '../duel.js';
import { buyCatalyst, duel, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { ICONS, costHTML, signOf, setNameHTML } from './card.js';
import { svg, plus, DOWN } from './icons.js';

/** One symbol for each, told apart at 14 px: the breath, the flame, what piles up, the funnel, the level in a drop, the
 *  hourglass, the links of a chain, two things mixed, what is left in a test tube; the curve that halves, the scales, a face
 *  that breathes out, the bars that stop under a ceiling, the capsule of a habit, the curve that dips. No arrows (three were, and looked alike), and never a
 *  cigarette or a syringe. All centred in the 24, 1.4 from the edge at least, and
 *  with the gaps wide enough to stay open at 13 px. */
export const SYMBOLS = {
  inalazione: '<path d="M3 9.5h11a3 3 0 1 0-3-3"/><path d="M3 14.5h15a3 3 0 1 1-3 3"/>',
  combustione: '<path d="M11.4 3c.5 4 7.4 5.8 7.4 11.3a6.8 6.8 0 0 1-13.6 0c0-1.5.4-2.8 1.2-3.9a2.5 2.5 0 0 0 4.3-1.5c.1-1.9-.8-3.5.7-5.9z"/>',
  bioaccumulo: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  filtro: '<path d="M4 4.5h16l-5.8 7.3v5.5l-4.4 2.2v-7.7z"/>',
  soglia: '<path d="M12 3.7s6 6.4 6 10.7a6 6 0 0 1-12 0c0-4.3 6-10.7 6-10.7z"/><path d="M6.3 14.2h11.4"/>',
  latenza: '<path d="M6 3.5h12M6 20.5h12M8 3.5V7c0 2.5 4 3.5 4 5s-4 2.5-4 5v3.5M16 3.5V7c0 2.5-4 3.5-4 5s4 2.5 4 5v3.5"/>',
  reazione: '<circle cx="5.5" cy="17" r="2.5"/><circle cx="12" cy="7" r="2.5"/><circle cx="18.5" cy="17" r="2.5"/><path d="M6.9 14.9l3.7-5.8M13.4 9.1l3.7 5.8"/>',
  miscela: '<circle cx="8.9" cy="12" r="6.2"/><circle cx="15.1" cy="12" r="6.2"/>',
  residuo: '<path d="M6.3 3.5h11.4M7.8 3.5v12.8a4.2 4.2 0 0 0 8.4 0V3.5"/><path d="M7.8 10.2c1.4-1.5 2.8-1.5 4.2 0s2.8 1.5 4.2 0"/>',
  emivita: '<path d="M4 4v16h16"/><path d="M8.5 4c.3 7 4 11 11.5 11.5"/>',
  equilibrio: '<path d="M12 4v16M8 20h8M5.3 6.5h13.4"/><path d="M5.3 6.5l-2.9 6.7a2.9 2.9 0 0 0 5.8 0zM18.7 6.5l-2.9 6.7a2.9 2.9 0 0 0 5.8 0z"/>',
  respiro: '<path d="M4.5 20.5v-4C3 14.8 2.6 13 2.8 11 3.3 6.5 6.6 3.8 10.3 4c3.5.2 5.4 2.7 5.5 5.7l1.7 3h-1.7v2.6a2 2 0 0 1-2 2h-2.3v3.2"/><path d="M19.3 16h2.2M18.6 19.2l1.9 1"/>',
  saturazione: '<path d="M4 4h16"/><path d="M6 20v-5M12 20V8.5M18 20V8.5"/>',
  assuefazione: '<g transform="rotate(45 12 12)"><rect x="7.6" y="2.3" width="8.8" height="19.4" rx="4.4"/><path d="M7.6 12h8.8"/></g>',
  ormesi: '<path d="M4 7c1.6 10.5 4 13 6.5 13S17 16 20 4"/><circle cx="10.5" cy="10.3" r="2.3" fill="currentColor" stroke="none"/>',
};
const FLASK = svg('<path d="M9 3.5h6M10 3.5v6L4.9 17.8a1.8 1.8 0 0 0 1.5 2.7h11.2a1.8 1.8 0 0 0 1.5-2.7L14 9.5v-6"/><path d="M7.6 14.5h8.8"/>', 2.1);
const PLUS = plus(2.4);

const more = {}; // those of the run (runart.js), that are not in the collection
export const addSymbols = list => { Object.assign(more, list); };
export const symbol = (id, w = 2.1) => svg(SYMBOLS[id] || more[id] || '', w);
const names = ids => esc(ids.map(catalystName).join(', '));

/** Inside the button of the collection `set` that opens the list: how many you have bought, of all, and the flask, large and cut off ('' if it
 *  has none). Its colour gets stronger as far as the dust spent on them, of what they all cost (album.css .ac-fill). */
export function countHTML(set) {
  const { n, of, spent } = catalystShare(state.game, set);
  return !of ? '' : `<span class="ac-fill" style="--p:${+spent.toFixed(4)}"></span><b>${t('cats.title')}</b><span class="al-cn">${n}<small> / ${of}</small></span>${FLASK}`;
}

/** Those of a deck, large and pale in its banner and on its small card (duel.css .dx-ct); nothing where there are none. tap: a button
 *  that opens what they do (the Sfida tab). */
export const inlayHTML = (ids, { tap = false } = {}) => {
  const [tag, more] = tap ? ['button', 'data-cats aria-expanded="false"'] : ['span', 'role="img"'];
  return ids.length ? `<${tag} class="dx-ct" ${more} aria-label="${esc(t('cats.title'))}: ${names(ids)}">${ids.map(id => symbol(id)).join('')}</${tag}>` : '';
};

// Its longest word sets the size of the letters (duel.css .ct-slot): --l is how wide it is at 1px. Measured on a canvas, in
// the font the page has now, so nothing is laid out for it.
let pen = null;
const wide = (s, weight) => {
  pen ??= document.createElement('canvas').getContext('2d');
  pen.font = `${weight} 100px Nunito, sans-serif`;
  return pen.measureText(s).width / 100;
};
const slotName = s => `<b style="--l:${Math.max(...s.split(/\s+/).map(x => wide(x, 800))).toFixed(2)}">${esc(s)}</b>`;
/** The three places in the deck editor: the name over its symbol, large and cut off, or "Aggiungi". */
export const slotsHTML = ids => Array.from({ length: CATALYST_SLOTS }, (_, i) => ids[i]
  ? `<button class="ct-slot" data-slot="${i}">${slotName(catalystName(ids[i]))}${symbol(ids[i])}</button>`
  : `<button class="ct-slot no" data-slot="${i}">${PLUS}${slotName(t('cats.add'))}</button>`).join('');

/** What catalyst id does, told of the opponent ("Le sue carte..."): a rule says the same of both. */
const foeText = id => effectOf(id).rule ? catalystText(id) : t('cats.foe.' + id, { n: CATALYST_NUM[id] ?? effectOf(id).num });

/** To read, before a battle, in it, and from the other phone's QR: a slanted banner for each (duel.css .cb), all as
 *  high, with its name, what it does and its symbol, large and cut off. foe: the opponent's, in red. Once on the page: fitBanners(). */
export const listHTML = (ids, foe = false) => `<ul class="cb-set ${foe ? 'e' : 'p'}" aria-label="${esc(t(foe ? 'cats.theirs' : 'cats.yours'))}">${ids.map((id, i) => `<li class="cb" style="--i:${i}">${bannerHTML(id, foe)}</li>`).join('')}</ul>`;
const bannerHTML = (id, foe = false) => `<span class="ct-t"><b>${esc(catalystName(id))}</b><small>${esc(foe ? foeText(id) : catalystText(id))}</small></span>${symbol(id)}`;
export const fitBanners = el => twoLines([...el.querySelectorAll('.cb small')]);

const MANY = 4; // banners over the screen of a battle before they are a list
/** Whether the banners are open in `pop`, a .ft-pop (fight.css): in a battle under the score, in the Sfida tab under the deck's name. */
export const isRead = pop => !!pop && !pop.hidden && !pop.classList.contains('leave');
/** What the catalysts `ids` do, over the screen: their banners slide in from the side of their owner, one after the other; null, they
 *  slide back. Whoever opens them closes them at a tap on the veil (.ct-veil). */
export function readIn(pop, ids, foe = false) {
  pop.classList.toggle('leave', !ids);
  if (ids) {
    pop.hidden = false;
    // More than fit (only in the run): smaller, in a list that scrolls, and a tap on it closes it too.
    const long = ids.length > MANY;
    pop.innerHTML = `<button class="ct-veil" data-act="cats" aria-label="${t('cats.close')}"></button><div class="ct-pop${long ? ' long' : ''}"${long ? ' data-act="cats"' : ''} role="status">${listHTML(ids, foe)}</div>`;
    return fitBanners(pop);
  }
  // Gone once they are off the screen (at once with no motion), unless opened again meanwhile.
  const was = pop.firstChild;
  Promise.allSettled(pop.getAnimations({ subtree: true }).map(a => a.finished)).then(() => {
    if (pop.firstChild !== was) return;
    pop.hidden = true;
    pop.classList.remove('leave');
    pop.innerHTML = '';
  });
}

/** Beside a value the catalysts changed: an arrow for each point, up or down from the card's own (nothing if it is the
 *  same), each over half of the one before: one drawing, as wide as they are. The value is the one that counts already:
 *  "+1" after it would read as still to be added. */
const ARROW = { up: 'M12 20V5M5.5 11.5L12 5l6.5 6.5', down: 'M12 4v15M5.5 12.5L12 19l6.5-6.5' };
const WIDE = 16.6; // an arrow, its stroke included, of the 24 units of its height
export function changeHTML(v, was) {
  if (v === was) return '';
  const k = v > was ? 'up' : 'down', n = Math.abs(v - was), w = +(WIDE * (n + 1) / 2).toFixed(1);
  const arrows = Array.from({ length: n }, (_, i) => `<path d="${ARROW[k]}"${i ? ` transform="translate(${+(i * WIDE / 2).toFixed(1)} 0)"` : ''}/>`).join('');
  return `<i class="chg ${k}" role="img" aria-label="${esc(t('cats.onCard', { n: was }))}"><svg viewBox="${12 - WIDE / 2} 0 ${w} 24" style="aspect-ratio:${w}/24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${arrows}</svg></i>`;
}

/** On a statistic of a card in the battle: a "+" for each point the catalysts add to it now, or a "-" for each they take: a disc a little
 *  raised, its shadow, the light along its top edge and the sign. */
const point = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.8" r="15" fill="url(#art-ptsh)"/><circle cx="12" cy="12" r="12" fill="currentColor"/><path d="M0 12a12 12 0 0 1 24 0a12 10.4 0 0 0-24 0z" fill="#fff" opacity=".42"/><path d="${d}" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>`;
const POINT = { up: point('M12 6.4v11.2M6.4 12h11.2'), down: point('M6.4 12h11.2') };
export const pointsHTML = d => { const k = d > 0 ? 'up' : 'down'; return `<span class="pl-w ${k}${Math.abs(d) > 2 ? ' many' : ''}">${POINT[k].repeat(Math.abs(d))}</span>`; };

/* ---- the list ---- */
/**
 * What the button of the list does for catalyst c: 'remove' (it is in the deck), 'use' (bought, a place is free), 'full'
 * (bought, no place: off), 'buy', or 'poor' (not enough dust: off). mine: those of the deck, null with no deck (the list
 * opened from the collection, only to buy): then one bought is 'owned', and has no button. owned: those bought.
 */
export function actionFor(c, { mine, owned, dust }) {
  if (!mine) { if (owned.includes(c.id)) return 'owned'; }
  else if (mine.includes(c.id)) return 'remove';
  else if (owned.includes(c.id)) return mine.length < CATALYST_SLOTS ? 'use' : 'full';
  return dust >= c.price ? 'buy' : 'poor';
}

/** The one the list opens on: that of the place tapped, else the first bought and not in the deck, else the first not
 *  bought. */
export const firstPick = (at, mine, owned) =>
  at || (CATALYSTS.find(c => owned.includes(c.id) && !mine.includes(c.id)) || CATALYSTS.find(c => !owned.includes(c.id)) || CATALYSTS[0]).id;

// The deck's catalysts while the list is open (the editor's: saved with the deck; null: no deck), who is told when they change, and the
// one about to be bought. The rows are made when it opens and then only updated, so the scroll stays.
// `closed`: the collections closed in the list, on this device only, when it shows more than one.
let mine = [], changed = () => {}, asked = '', catalog = [];
const CLOSED = 'qp-closed-cats';
let closed = new Set();
/** What each one does stays on two lines, in smaller letters if it must: the rows are low, and all as high. Under 10.5px it
 *  would not be read: a third line then, which still fits. All together: one layout for each size, not for each row. */
function twoLines(list) {
  for (let px = 13; px >= 10.5 && list.length; px -= .5) {
    for (const e of list) e.style.fontSize = `${px}px`;
    list = list.filter(e => e.offsetHeight > px * 1.25 * 2 + 1);
  }
}

/** A collection's name stays whole on its banner, beside the place of its dust (--pill: as wide as it is): in smaller letters if it does not fit. */
function fitNames() {
  const pills = [...$('catGrid').querySelectorAll('.cg-d')].map(e => [e.parentElement.querySelector('.cg-h'), e.offsetWidth]);
  for (const [banner, w] of pills) banner.style.setProperty('--pill', `${w}px`);
  for (const e of $('catGrid').querySelectorAll('.cg-n b span')) {
    e.style.fontSize = '';
    for (let px = parseFloat(getComputedStyle(e).fontSize); px > 9 && e.scrollWidth > e.clientWidth;) e.style.fontSize = `${px -= .5}px`;
  }
}

/** The order of the list: those bought first, then the others, each group by price. */
export const inOrder = owned => [...CATALYSTS.filter(c => owned.includes(c.id)), ...CATALYSTS.filter(c => !owned.includes(c.id))];
/** A collection's box in the list: its banner (its name, which closes it if there are others: `many`; how many you have; its sign), its dust, the
 *  rows. The dust lies on the banner but is not in it: as the list scrolls it stops on the line of the title, and there it stays as long as
 *  the rows of its collection go by (sticky, duel.css .cg-d): what is left is always in sight. */
function boxHTML(set, list, many) {
  const tag = many ? 'button' : 'div';
  return `<section class="cg-set" data-set="${set}"><${tag} class="cg-h"${many ? ' type="button"' : ''}><span class="ac-fill"></span><span class="cg-n"><b>${many ? DOWN : ''}<span>${setNameHTML(set)}</span></b><span class="al-cn"></span></span>${signOf(catalog.filter(c => setOf(c) === set))}</${tag}>
<span class="cg-d" role="img"></span><ul class="cg">${list.map(rowHTML).join('')}</ul></section>`;
}
const rowHTML = ({ id }) => `<li class="cg-t" data-cat="${id}">${symbol(id)}<span class="ct-t"><b>${esc(catalystName(id))}</b><small>${esc(catalystText(id))}</small></span><span class="cg-b"><button class="btn"></button><small></small></span></li>`;

function draw() {
  const s = { mine, owned: ownedCatalysts(state.game) };
  for (const box of $('catGrid').children) {
    const set = +box.dataset.set, dust = dustIn(state.game, set), chip = box.querySelector('.cg-d'), { n, of, spent } = catalystShare(state.game, set), shut = closed.has(set) && box.querySelector('button.cg-h');
    chip.innerHTML = `${ICONS.dust}<span>${dust}</span>`;
    chip.setAttribute('aria-label', `${t('album.dust')}: ${dust}`);
    box.querySelector('.ac-fill').style.setProperty('--p', +spent.toFixed(4));
    box.querySelector('.al-cn').innerHTML = `${n}<small> / ${of}</small>`;
    box.classList.toggle('closed', !!shut);
    box.querySelector('.cg').hidden = !!shut;
    box.querySelector('button.cg-h')?.setAttribute('aria-expanded', !shut);
  }
  for (const row of $('catGrid').querySelectorAll('.cg-t')) {
    const c = catalystOf(row.dataset.cat), act = actionFor(c, { ...s, dust: dustIn(state.game, c.set) }), pay = act === 'buy' || act === 'poor', go = row.querySelector('.btn');
    row.classList.toggle('on', act === 'remove');
    row.classList.toggle('buy', pay);
    go.className = 'btn' + (pay ? ' forge' : act === 'remove' ? '' : ' pri');
    go.disabled = act === 'poor' || act === 'full';
    go.dataset.do = act;
    go.hidden = act === 'owned';
    go.innerHTML = pay ? ICONS.dust + c.price : t(act === 'remove' ? 'cats.remove' : 'cats.use');
    // Which one, for who hears the buttons one after the other.
    go.setAttribute('aria-label', `${catalystName(c.id)}: ${pay ? t(act === 'buy' ? 'cats.buyLabel' : 'cats.needLabel', { cost: c.price }) : go.textContent}`);
    // With no deck, in the button's place: it is yours.
    go.nextElementSibling.innerHTML = act === 'owned' ? ICONS.owned + t('cats.owned') : '';
  }
}

/** Open the list for a deck whose catalysts are `ids` (at: the one in the place tapped; change(ids): they changed), or
 *  with nothing only to buy, from the collection `set`: then only its own. */
export function openList(ids = null, at = undefined, change = () => {}, set = null) {
  mine = ids && [...ids];
  changed = change;
  const grid = $('catGrid'), owned = ownedCatalysts(state.game);
  // Put in order only now: one just bought stays under the finger, and goes up the next time.
  const list = inOrder(owned), sets = setsOf(CATALYSTS).filter(s => !set || s === set), pick = firstPick(at, mine || [], owned);
  if (at) closed.delete(setOf(catalystOf(at))); // the one in the place tapped must be seen
  grid.innerHTML = sets.map(s => boxHTML(s, list.filter(c => setOf(c) === s), sets.length > 1)).join('');
  draw();
  $('catDlg').showModal();
  fitRows(); // only now they have a width
  fitNames();
  $('catSheet').scrollTop = 0;
  grid.querySelector(`[data-cat="${pick}"]`)?.scrollIntoView({ block: 'nearest' });
  if (!duel().seen.cats) {
    $('catIntroP').textContent = t('cats.intro', { n: CATALYST_SLOTS });
    $('catIntroDlg').showModal();
  }
}

/** The rows not fitted yet, of the collections open. */
function fitRows() {
  const rows = [...$('catGrid').querySelectorAll('.cg:not([hidden]):not([data-fit])')];
  for (const l of rows) l.dataset.fit = '';
  twoLines(rows.flatMap(l => [...l.querySelectorAll('.ct-t small')]));
}
/** Close or open a collection of the list. */
function toggle(set) {
  if (!closed.delete(set)) closed.add(set);
  try { localStorage.setItem(CLOSED, JSON.stringify([...closed])); } catch { /* not kept */ }
  draw();
  fitRows();
}

function set(ids) {
  mine = ids;
  changed([...mine]);
  buzz(12);
  draw();
}

/** Dust spent does not come back: as for a card, what you have, what it costs and what is left, before the purchase. */
function ask(id) {
  asked = id;
  const c = catalystOf(id);
  $('catBuyI').innerHTML = `<div class="cb">${bannerHTML(id)}</div>`;
  $('catBuyT').textContent = t('cats.buyTitle', { name: catalystName(id) });
  $('catCost').innerHTML = costHTML(dustIn(state.game, c.set), c.price);
  $('catBuyDlg').showModal();
  fitBanners($('catBuyI'));
}

export function init(cat) {
  catalog = cat;
  try { closed = new Set(JSON.parse(localStorage.getItem(CLOSED)) || []); } catch { /* none */ }
  $('catGrid').addEventListener('click', e => {
    const head = e.target.closest('button.cg-h');
    if (head) return toggle(+head.parentElement.dataset.set);
    const go = e.target.closest('.btn');
    if (!go) return;
    const id = go.closest('[data-cat]').dataset.cat, act = go.dataset.do;
    if (act === 'remove') set(mine.filter(x => x !== id));
    else if (act === 'use') set([...mine, id]);
    else if (act === 'buy') ask(id);
  });
  $('catX').addEventListener('click', () => $('catDlg').close());
  // The browser gives the focus back to the place (or the button) tapped, which kept its ring as if it were selected.
  $('catDlg').addEventListener('close', () => document.activeElement?.closest('.ct-slot,.al-cats')?.blur());
  $('catBuyNo').addEventListener('click', () => $('catBuyDlg').close());
  $('catBuyYes').addEventListener('click', () => {
    if (!$('catBuyDlg').open) return;
    $('catBuyDlg').close();
    if (buyCatalyst(asked)) buzz([30, 50, 60]);
    draw();
    fitNames(); // less dust, a narrower place
  });
  $('catIntroOk').addEventListener('click', () => $('catIntroDlg').close());
  $('catIntroDlg').addEventListener('close', () => duelSeen('cats'));
}
