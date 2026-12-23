// Album: numbered grid of the collection, filters, card detail with flip, crafting with dust.
import { state } from '../store.js';
import { $, esc } from '../util.js';
import { RARITIES, STATS, craftCost, ownedCount } from '../cards.js';
import { craft, markSeen } from '../actions.js';
import { MAX_DUST } from '../appsettings.js';
import { t } from '../i18n.js';
import { cardHTML, missingHTML, ICONS, rarityName, statName, watchShine, rarGem } from './card.js';
import { infoSheetHTML } from './cardinfo.js';
import { deal, glowIn, liftHTML } from './reveal.js';
import { still } from './drag.js';
import { rail } from './rail.js';
import { turnShade, leave } from './flight.js';
import { aimAll } from './sun.js';

let catalog = [];
// Filters: within a row the selected buttons add up (OR), no button selected = no filter; the rows combine (AND).
// "Possedute" sits in the rarity row and keeps only the cards you have.
let fOwned = false, open = null, gridKeys = [];
const fRar = new Set(), fStat = new Set();
const toggle = (set, v) => set.has(v) ? set.delete(v) : set.add(v);

const pad3 = n => String(n).padStart(3, '0');
const hasStat = (c, s) => (c.stats[s] || 0) > 0;

/** Number of cards obtained and not yet looked at, for the tab badge. */
export const newCount = () => Object.keys(state.game?.seen || {}).length;

function chips() {
  $('fRar').innerHTML = `<button data-r="own" aria-pressed="${fOwned}" aria-label="${t('album.owned')}">${ICONS.owned}</button>` +
    RARITIES.map((R, i) => `<button data-r="${i}" aria-pressed="${fRar.has(i)}" aria-label="${rarityName(i)}">${rarGem(i)}</button>`).join('');
  $('fStat').innerHTML = STATS.map(s => `<button data-s="${s.id}" aria-pressed="${fStat.has(s.id)}" aria-label="${statName(s.id)}">${ICONS[s.id]}</button>`).join('');
}

/** The cards the filters let through, in catalogue order (the grid and the detail carousel). */
const visible = () => catalog.filter(c =>
  (!fOwned || (state.game.coll[c.id] || 0) > 0) &&
  (!fRar.size || fRar.has(c.rarity)) &&
  (!fStat.size || [...fStat].some(s => hasStat(c, s))));

export function render() {
  const g = state.game; if (!g || !catalog.length) return;
  const own = ownedCount(g, catalog);
  $('alOwned').innerHTML = `${own}<small> / ${catalog.length}</small>`;
  $('alBar').style.width = own / catalog.length * 100 + '%';
  $('alDust').lastChild.textContent = ' ' + g.dust;
  $('alDust').classList.toggle('max', g.dust >= MAX_DUST);
  // The grid is built only while the Collezione tab is shown (route() calls render() on opening it): building
  // 111 cards in the hidden tab made every pack you open slow.
  if ($('view-album').hidden) return;
  chips();
  const list = visible(), keys = list.map(c => tileKey(g, c)), grid = $('agrid');
  // Rebuilding 111 cards costs a full style and layout pass: skip it when nothing in the grid changed (the 30 s
  // re-render, saves that don't touch the collection), and when the same cards are shown, redo only the tiles that
  // changed (a card seen in the detail loses its "new" badge: one tile, not the grid behind the carousel).
  if (keys.length && keys.length === gridKeys.length && keys.every((k, i) => idOf(k) === idOf(gridKeys[i]))) {
    keys.forEach((k, i) => { if (k !== gridKeys[i]) grid.children[i].outerHTML = tileHTML(g, list[i]); });
  } else if (keys.length || gridKeys.length || !grid.firstChild) {
    grid.innerHTML = list.length ? list.map(c => tileHTML(g, c)).join('') : `<p class="empty">${t('album.empty')}</p>`;
  }
  if (keys.join() !== gridKeys.join()) watchShine(grid);
  gridKeys = keys;
  if (open) renderCard();
}

// A grid tile depends only on the card, on whether you have it and on whether it is new: its key says so.
// The card is flat (front only, no 3D turn): a grid card never turns, and its back (the description) and the 3D
// were laid out and painted for nothing at every opening of the tab.
const tileKey = (g, c) => `${c.id}:${(g.coll[c.id] || 0) > 0 ? 1 : 0}:${g.seen && c.id in g.seen ? 1 : 0}`;
const idOf = k => k.slice(0, k.indexOf(':'));
function tileHTML(g, c) {
  const n = g.coll[c.id] || 0;
  const inner = n ? cardHTML(c, { mode: 'flat' }) : missingHTML(c);
  const isNew = g.seen && c.id in g.seen;
  return `<button class="tile" data-id="${c.id}" aria-label="${n ? esc(c.name) : t('album.missing', { num: pad3(c.id) })}">${isNew ? `<span class="new-dot">${t('reveal.newBadge')}</span>` : ''}${inner}</button>`;
}

// Card detail: a carousel over the cards the filters show (frozen while it is open), moved by hand (rail.js: your
// cards are carried by the finger). The track is built once on opening with empty slides; only the slides near the
// current one get their card (NEAR on each side), so opening doesn't lay out the whole collection. The 30 s
// re-render only redraws a drawn slide whose content changed, keeping its flip and the position, and never the card
// being carried. sigs[k] is null for a slide not drawn yet.
const NEAR = 3;
const OPENING = 380; // ms: the sheet's way in (base.css, 0.34 s), and a little more
let deck = [], cur = -1, sigs = [], row = null;

const slideSig = c => String(state.game.coll[c.id] || 0);

function slideHTML(c) {
  // Your card stands raised over its shadow; a card not found yet lies flat, as before.
  return (state.game.coll[c.id] || 0)
    ? `<span class="cv-shade" aria-hidden="true"></span>${cardHTML(c, { tag: 'button', attrs: `aria-label="${t('reveal.flip')}"` })}`
    : missingHTML(c, true);
}

function buildTrack(i) {
  const track = $('cvBody');
  sigs = deck.map(() => null);
  track.innerHTML = deck.map((c, k) => `<div class="cv-slide" data-i="${k}"></div>`).join('');
  cur = -1;
  // Opening, only the card and its two neighbours (what is seen): the others near it once the sheet is up, so their
  // layout does not slow the opening; not while the row is moving (they are drawn as it reaches them).
  setCur(i, 1);
  whenStill('fill', () => fill(cur, NEAR), OPENING);
}

/** Draw the slides not drawn yet within r of slide i. */
function fill(i, r) {
  const s = $('cvBody').children;
  for (let k = Math.max(0, i - r); k <= Math.min(deck.length - 1, i + r); k++) {
    if (sigs[k] === null) { sigs[k] = slideSig(deck[k]); s[k].innerHTML = slideHTML(deck[k]); }
  }
}

/** In `ms`, once the row has stopped (rail.js active() false): `fn`, if the detail is still open; one wait per `name`
 *  (a new one replaces it). While the row moves, the work of drawing slides or of saving made it stop short. */
const waits = {};
function whenStill(name, fn, ms) {
  clearTimeout(waits[name]);
  const t = () => { if (!open) return; if (row.active()) waits[name] = setTimeout(t, 150); else fn(); };
  waits[name] = setTimeout(t, ms);
}

function setCur(i, near = NEAR) {
  if (i === cur) return;
  const s = $('cvBody').children;
  s[cur]?.classList.remove('cur');
  cur = i; open = deck[i];
  s[i].classList.add('cur');
  // Its neighbours at once (they are seen), the others near it once the row has stopped.
  fill(i, 1);
  if (near > 1) whenStill('fill', () => fill(cur, near), 0);
  renderCard();
  // Mark as seen once the carousel settles on it (markSeen saves and re-renders everything).
  whenStill('seen', () => markSeen(open.id), 300);
}

/**
 * The carried card may leave the sheet (#cardDlg.loose: no overflow), unless the sheet scrolls (uncut, it would jump
 * to the top). Measured when the sheet is up and before a card is first carried, and kept: toggled at every card taken
 * and let go, the sheet's overflow restyled everything in it, twice a swipe.
 */
function fitSheet() {
  const dlg = $('cardDlg');
  if (!open) return;
  const fits = dlg.scrollHeight <= dlg.clientHeight + 1;
  if (dlg.classList.contains('loose') !== fits) dlg.classList.toggle('loose', fits);
}

function renderCard() {
  const g = state.game, s = $('cvBody').children;
  deck.forEach((c, k) => {
    const sig = slideSig(c);
    if (sigs[k] === null || sig === sigs[k] || (k === cur && row?.active())) return;
    sigs[k] = sig;
    const flipped = s[k].querySelector('.tcard.flipped');
    s[k].innerHTML = slideHTML(c);
    if (flipped) s[k].querySelector('.tcard')?.classList.add('flipped');
  });
  const c = open, n = g.coll[c.id] || 0, cost = craftCost(c.rarity);
  const pos = deck.length > 1 ? ` · ${cur + 1}/${deck.length}` : '';
  $('cvHint').innerHTML = n
    ? `${n > 1 ? t('album.copies', { n }) + ' · ' : ''}${t('album.tapFlip')}${pos}`
    : t('album.notFound') + pos;
  $('cvInfo').hidden = !n;
  const b = $('cvCraft');
  b.classList.toggle('off', !!n);
  b.tabIndex = n ? -1 : 0;
  if (!n) {
    // The dust as everywhere else: its symbol and the number, in its colour (no word, so no singular and plural);
    // in words only for who does not see it.
    const key = g.dust < cost ? 'craft.need' : 'craft.button', html = t(key, { cost: dustChip(cost), dust: dustChip(g.dust) });
    b.disabled = g.dust < cost;
    if (b.innerHTML !== html) b.innerHTML = html;
    b.setAttribute('aria-label', t(key + 'Label', { cost, dust: g.dust }));
  }
}

/** An amount of dust in a button: its symbol and the number, in dust's colour, in the line of the text. */
const dustChip = n => `<span class="dchip" aria-hidden="true">${ICONS.dust}${n}</span>`;

/* ---- crafting with dust: a full screen like opening a pack ---- */
// Its own stage (not redrawn by render()): the confirmation with the dust, then the card to turn (reveal.js).
// The card of the confirmation floats over its shadow like the one to turn (reveal.js liftHTML): made, it is the card
// to turn (deal() 'here'), moving to its new place.
let forging = null, dealt = null;
const forgeGlow = c => glowIn($('forgeDlg'))(c);

function forgeAsk(c) {
  const g = state.game, cost = craftCost(c.rarity);
  if (g.dust < cost) return;
  forging = c;
  const d = ICONS.dust;
  $('forgeStage').innerHTML = `<div class="step">${t('craft.title', { num: pad3(c.id) })}</div>
${liftHTML(cardHTML(c, { mode: 'deal' }))}
<div class="cost"><div><span>${t('craft.have')}</span><b>${d}${g.dust}</b></div><div><span>${t('craft.cost')}</span><b class="neg">−${cost}</b></div><div><span>${t('craft.left')}</span><b>${d}${g.dust - cost}</b></div></div>
<div class="row"><button class="btn" data-act="cancel">${t('common.cancel')}</button><button class="btn pri" data-act="craft">${t('craft.do')}</button></div>`;
  forgeGlow();
  $('forgeDlg').showModal();
  aimAll($('forgeStage')); // its shadow, from where it stands (sun.js)
}

function forgeDo() {
  const c = forging;
  if (!c || !craft(c)) return $('forgeDlg').close();
  markSeen(c.id);
  dealt = deal($('forgeStage'), c, { step: t('craft.card', { num: pad3(c.id) }), glow: forgeGlow, from: 'here' });
}

function forgeTap() {
  const turned = dealt?.tap({ tag: ['new', t('reveal.new')], hint: t('reveal.tapClose'), label: t('common.close') });
  if (turned) return;
  // Taken: it leaves to the right, as in a pack, then the screen closes.
  const spot = $('forgeStage').querySelector(':scope>.rv-spot:not(.rv-gone)');
  if (!spot || still()) return $('forgeDlg').close();
  spot.classList.add('rv-gone');
  spot.inert = true;
  leave(spot, 1, () => $('forgeDlg').close());
}

export function init(cat) {
  catalog = cat;
  $('alDust').innerHTML = ICONS.dust + '<span> 0</span>';
  $('fRar').addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    if (b.dataset.r === 'own') fOwned = !fOwned; else toggle(fRar, +b.dataset.r);
    render();
  });
  $('fStat').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    toggle(fStat, b.dataset.s); render();
  });
  const dlg = $('cardDlg');
  $('agrid').addEventListener('click', e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = +b.dataset.id;
    deck = visible();
    const i = deck.findIndex(c => c.id === id);
    buildTrack(i);
    dlg.showModal();
    row.go(i, false);
  });
  const track = $('cvBody');
  row = rail(track, { carry: k => !!(deck[k] && state.game.coll[deck[k].id]), onChange: i => { if (open) setCur(i); },
    onHold: on => { if (on) fitSheet(); } });
  // The sheet is up: whether it scrolls (fitSheet); measured again after a resize.
  dlg.addEventListener('animationend', e => { if (e.target === dlg) fitSheet(); });
  addEventListener('resize', () => dlg.classList.remove('loose'));
  track.addEventListener('click', e => {
    const sl = e.target.closest('.cv-slide'); if (!sl) return;
    const i = +sl.dataset.i;
    if (i !== cur) return row.go(i, true); // a neighbour's edge: bring it to the centre
    const card = sl.querySelector('.tcard');
    card?.classList.toggle('flipped');
    // The shadow turns with the card, except on a card being carried (rail.js owns its shadow then).
    if (!sl.classList.contains('held')) turnShade(card, sl.querySelector('.cv-shade'));
  });
  dlg.addEventListener('keydown', e => {
    if (!open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    row.go(cur + (e.key === 'ArrowRight' ? 1 : -1), true);
  });
  $('cvCraft').addEventListener('click', () => { if (open) forgeAsk(open); });
  $('forgeStage').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'cancel') return $('forgeDlg').close();
    if (act === 'craft') return forgeDo();
    if (e.target.closest('[data-deal]')) forgeTap();
  });
  $('forgeDlg').addEventListener('close', () => { forging = null; dealt?.cancel(); dealt = null; forgeGlow(); });
  $('cvClose').addEventListener('click', () => dlg.close());
  // Statistics and sources: built once when opened (static per card, so the 30 s re-render doesn't touch it).
  const info = $('infoDlg');
  $('cvInfo').addEventListener('click', () => {
    if (!open) return;
    $('ifBody').innerHTML = infoSheetHTML(open);
    info.showModal();
    info.scrollTop = 0;
  });
  $('ifClose').addEventListener('click', () => info.close());
  dlg.addEventListener('close', () => {
    if (dlg.open) return; // already reopened on another card
    for (const w of Object.values(waits)) clearTimeout(w);
    if (open) markSeen(open.id);
    open = null; deck = []; cur = -1; $('cvBody').innerHTML = '';
    dlg.classList.remove('loose');
  });
}
