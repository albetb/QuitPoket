// Album: a box for each collection (its name, how much of it you have, its dust, its catalysts and the numbered grid of its cards),
// filters, card detail with flip. With more than one collection each can be closed: a tap on its card, and only that stays.
// Crafting with dust is in forge.js.
import { state } from '../store.js';
import { $, esc } from '../util.js';
import { ownedCount, versionCount, copies, codeOf, inAlbum, dustIn, setOf, setsOf, ALT, SECRET } from '../cards.js';
import { offerOn } from '../sale.js';
import { markSeen } from '../actions.js';
import { MAX_DUST, CATALYSTS_ON } from '../appsettings.js';
import { t } from '../i18n.js';
import { cardHTML, missingHTML, ICONS, watchShine, fitBack, cardName, miniHTML, pad3 } from './card.js';
import { filterBar, showTiles, filler, firstTiles, firstHalf } from './filters.js';
import { infoSheetHTML } from './cardinfo.js';
import * as forge from './forge.js';
import { rail } from './rail.js';
import { turnShade } from './flight.js';
import { screen } from './sun.js';
import { countHTML, openList } from './catalysts.js';
import { svg } from './icons.js';
import { moleculeSVG } from './molecule.js';
import { SECRETS } from '../secret.js';

let catalog = [];
// The collections' boxes, in order: { set, cards: its part of the catalogue, which is its album; list: what its grid shows, those cards and, beside
// each, its other versions that you have (cards.js VERSIONS), which have no empty place and no part in the counters; closed; el: its
// section, grid: its grid, built only once it is seen open; keys: its tiles as they are (tileKey); fill: what gives them their cards (filters.js filler) }.
let boxes = [];
const CLOSED = 'qp-closed'; // localStorage: the collections closed, only of this device
// The filters (filters.js), one bar for all the collections: the tick keeps only the cards you have.
let bar = null, open = null;
const TAKEN = 350;      // px of the screen's height not of the cards when the tab opens (what is over them, the bar of the tabs): the others are
                        // drawn at once (filters.js firstTiles)
const CLOSE = 27;       // of the others, those the browser lays out at once though off the screen, some 10 ms each on a phone: a row
                        // at a frame; the ones further down cost almost nothing until they are scrolled to
const FILL_AFTER = 260; // ms from the opening of the tab: its way in (main.js SLIDE), and a little more

/** Number of cards obtained and not yet looked at, for the tab badge. */
export const newCount = () => Object.keys(state.game?.seen || {}).length;

/** The cards the filters let through, in the grids' order, of the collections open (the detail carousel). */
const visible = () => boxes.flatMap(b => b.closed ? [] : b.list.filter(c => bar.match(c)));

/** The HTML of an element of the page, written only when it changes: the render comes every 30 s and at every save, and the
 *  same HTML written again is laid out and painted again. */
const drawn = new WeakMap();
const write = (el, html) => { if (drawn.get(el) !== html) { el.innerHTML = html; drawn.set(el, html); } };

const DOWN = svg('<path d="M6 9.5l6 6 6-6"/>', 2.8);
/** The sign of a collection, inlaid in its card: the molecule of the card that has a secret version, as the album draws it (nothing there says
 *  that it has one); the packs' hexagon if none has. */
const signOf = cards => { const c = cards.find(c => SECRETS[c.id]); return c?.mol ? moleculeSVG(c.mol, 'currentColor') : ICONS.hex; };
/** The box of a collection (`cards`: its own), still empty. Its name closes it, when there are others (`many`). */
function boxHTML(set, cards, many) {
  const name = esc(t('set.' + set));
  return `<section class="al-set" data-set="${set}"><div class="album-head"><span class="ac-fill"></span>${signOf(cards)}
<h2 class="al-t">${many ? `<button type="button">${name}${DOWN}</button>` : name}</h2><button type="button" class="dust" title="${t('album.dust')}"></button>
<div class="al-row"><div class="num"></div><div class="al-alt" role="img" hidden></div></div></div>
<button type="button" class="al-cats" hidden></button><div class="agrid"></div></section>`;
}

/** The card on top of a collection and the button of its catalysts. */
function drawHead({ set, cards, closed, el }) {
  const g = state.game, own = ownedCount(g, cards), $$ = sel => el.querySelector(sel);
  write($$('.num'), `${own}<small> / ${cards.length}</small>`);
  $$('.ac-fill').style.setProperty('--p', +(own / cards.length).toFixed(4));
  // The alternative cards, and the secret one: only how many you have, and only once there is one.
  const more = [[ALT, 'album.alt'], [SECRET, 'album.secret']].map(([ver, key]) => ({ ver, key, n: versionCount(g, cards, ver) })).filter(m => m.n), alt = $$('.al-alt');
  alt.hidden = !more.length;
  if (more.length) {
    write(alt, more.map(({ ver, n }) => `<span>${miniHTML(ver)}<b>${n}</b></span>`).join(''));
    alt.setAttribute('aria-label', more.map(({ key, n }) => t(key, { n })).join(', '));
  }
  const dust = dustIn(g, set), chip = $$('.dust');
  write(chip, `${ICONS.dust}<span>${dust}</span>`);
  chip.classList.toggle('max', dust >= MAX_DUST);
  chip.setAttribute('aria-label', `${t('album.dust')}: ${dust}`);
  const cats = CATALYSTS_ON ? countHTML(set) : '', btn = $$('.al-cats');
  write(btn, cats);
  btn.hidden = closed || !cats;
  el.classList.toggle('closed', closed);
  $$('.al-t>button')?.setAttribute('aria-expanded', !closed);
}

export function render() {
  const g = state.game; if (!g || !catalog.length) return;
  for (const b of boxes) drawHead(b);
  // The grid is built only while the Collezione tab is shown (route() calls render() on opening it): building
  // 111 cards in the hidden tab made every pack you open slow.
  if ($('view-album').hidden) return;
  for (const b of boxes) b.list = inAlbum(g, b.cards);
  bar.refresh(); // the numbers of a filter menu left open
  for (const b of boxes) { b.grid.hidden = b.closed; if (!b.closed) drawGrid(g, b); }
  if (open) renderCard();
}

function drawGrid(g, b) {
  const { list, grid } = b;
  // One tile for every card of the list, in its order, then the text for when no card passes the filters.
  // Rebuilding 111 cards costs a full style and layout pass: they are built once, then only the tiles that changed are
  // redone (a card seen in the detail loses its "new" badge: one tile, not the grid behind the carousel).
  const keys = list.map(c => tileKey(g, c));
  if (!b.keys.length) {
    // The first time only the cards on the screen, the others just after (filters.js filler).
    const first = firstTiles(screen().w, screen().h, TAKEN), half = firstHalf(first);
    grid.innerHTML = list.map((c, i) => tileHTML(g, c, i >= half)).join('') + `<p class="empty">${t('album.empty')}</p>`;
    if (list.length > half) b.fill.start(FILL_AFTER, [...grid.children].slice(half, Math.min(first, list.length)));
  } else {
    // A version found, or gone (another backup): its tile comes in, or out; the others stay.
    const old = new Map(b.keys.map((k, i) => [idOf(k), { k, tile: grid.children[i] }])), now = new Set(keys.map(idOf));
    for (const [id, { tile }] of old) if (!now.has(id)) tile.remove();
    keys.forEach((k, i) => {
      const was = old.get(idOf(k));
      if (!was) grid.children[i].insertAdjacentHTML('beforebegin', tileHTML(g, list[i]));
      else if (was.k !== k) was.tile.outerHTML = tileHTML(g, list[i]);
    });
  }
  if (keys.join() !== b.keys.join()) watchShine(grid);
  b.keys = keys;
  filterGrid(b);
}

/** Show only the tiles of the cards the filters let through: a filter hides and shows, it never rebuilds a card. */
function filterGrid({ grid, list }) {
  const on = new Set(list.filter(c => bar.match(c)));
  showTiles(grid, [...grid.children].slice(0, list.length), (b, i) => on.has(list[i]));
  grid.lastElementChild.hidden = on.size > 0;
}

// A grid tile depends only on the card, on whether you have it and on whether it is new: its key says so.
// The card is flat (front only, no 3D turn): a grid card never turns, and its back (the description) and the 3D
// were laid out and painted for nothing at every opening of the tab.
const tileKey = (g, c) => `${c.id}:${copies(g, c.id) > 0 ? 1 : 0}:${g.seen && c.id in g.seen ? 1 : 0}`;
const idOf = k => k.split(':')[0];
/** The tile of a card; `wait`: still without it, only its place (filler). */
function tileHTML(g, c, wait = false) {
  return `<button class="tile${wait ? ' wait' : ''}" data-id="${c.id}" aria-label="${copies(g, c.id) ? esc(cardName(c)) : t('album.missing', { num: pad3(c.id) })}">${wait ? '' : insideHTML(g, c)}</button>`;
}
const insideHTML = (g, c) => (g.seen && c.id in g.seen ? `<span class="new-dot">${t('reveal.newBadge')}</span>` : '')
  + (copies(g, c.id) ? cardHTML(c, { mode: 'flat' }) : missingHTML(c));

// Card detail: a carousel over the cards the filters show (frozen while it is open), moved by hand (rail.js: your
// cards are carried by the finger). The track is built once on opening with empty slides; only the slides near the
// current one get their card (NEAR on each side), so opening doesn't lay out the whole collection. The 30 s
// re-render only redraws a drawn slide whose content changed, keeping its flip and the position, and never the card
// being carried. sigs[k] is null for a slide not drawn yet.
const NEAR = 3;
const BACK_AFTER = 80; // ms after the other work of a card that has stopped in the middle, so as not to make one long block
const OPENING = 380; // ms: the sheet's way in (base.css, 0.34 s), and a little more
let deck = [], cur = -1, sigs = [], row = null;

const slideSig = c => String(copies(state.game, c.id));

function slideHTML(c) {
  // Your card stands raised over its shadow; a card not found yet lies flat, as before.
  return copies(state.game, c.id)
    ? `<span class="cv-shade" aria-hidden="true"></span>${cardHTML(c, { tag: 'button', attrs: `aria-label="${t('reveal.flip')}"` })}`
    : missingHTML(c, true);
}

function buildTrack(i) {
  const track = $('cvBody');
  sigs = deck.map(() => null);
  track.innerHTML = deck.map((c, k) => `<div class="cv-slide" data-i="${k}"></div>`).join('');
  cur = -1;
  // Opening, only the card: its two neighbours (their edges are seen) from the next frame, with the sheet still under the
  // screen, so that the tap does not wait for three cards; the others near it once the sheet is up, so their
  // layout does not slow the opening; not while the row is moving (they are drawn as it reaches them).
  setCur(i, 0);
  // The way in starts with the first frame, some time after the tap on a slow phone: counted from the tap, the drawing
  // of the other cards (and the saving of a new card as seen) fell in the middle of it.
  requestAnimationFrame(() => setTimeout(() => {
    if (!open) return;
    fill(cur, 1);
    row.light(); // their shadows
    whenStill('fill', () => fill(cur, NEAR), OPENING);
    whenStill('seen', () => markSeen(open.id), OPENING);
    whenStill('back', readyBack, OPENING + BACK_AFTER);
  }));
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
  fill(i, Math.min(near, 1));
  if (near > 1) whenStill('fill', () => fill(cur, near), 0);
  renderCard();
  // Mark as seen once the carousel settles on it (markSeen saves and re-renders everything).
  whenStill('seen', () => markSeen(open.id), 300);
  if (near > 1) whenStill('back', readyBack, 300 + BACK_AFTER);
}

/** Lay out the back of the card in the middle (album.css: until then it is not) before it is turned: done at the tap, it
 *  held back the first frames of the turn. Tapped sooner than this, it is still done then. */
const readyBack = () => fitBack($('cvBody').children[cur]?.querySelector('.tcard'));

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
    const card = flipped && s[k].querySelector('.tcard');
    if (card) { fitBack(card); card.classList.add('flipped'); }
  });
  const c = open, n = copies(g, c.id);
  // The card's number in the whole collection, not its place among the filtered cards; another version is not one of
  // the album's: only its own (75B).
  const { cards } = boxes.find(b => b.set === setOf(c)), pos = ` · ${c.ver ? codeOf(c) : `${cards.indexOf(c) + 1}/${cards.length}`}`;
  $('cvHint').innerHTML = n
    ? `${n > 1 ? t('album.copies', { n }) + ' · ' : ''}${t('album.tapFlip')}${pos}`
    : t('album.notFound') + pos;
  $('cvInfo').hidden = !n;
  // Over a missing card the button makes it; over one you have, its next version, once the collection is finished (sale.js).
  const b = $('cvCraft'), o = offerOn(g, catalog, c);
  b.classList.toggle('off', !o);
  b.tabIndex = o ? 0 : -1;
  if (o) {
    // The dust as everywhere else: its symbol and the number, in its colour (no word, so no singular and plural);
    // in words only for who does not see it.
    const cost = forge.costOf(o), have = dustIn(g, setOf(o)), poor = have < cost, key = (poor ? 'need' : 'button') + KIND[o.ver || 0];
    const html = t('craft.' + key, { have: dustChip(have), cost: dustChip(cost) });
    b.disabled = poor;
    if (b.innerHTML !== html) b.innerHTML = html;
    b.setAttribute('aria-label', t('craft.' + key + 'Label', { have, cost }));
  }
}

// The texts of the button, by version; the secret card stays a secret until it is turned: no name.
const KIND = ['', 'Alt', 'Unknown'];

/** An amount of dust in a button: its symbol and the number, in dust's colour, in the line of the text. */
const dustChip = n => `<span class="dchip" aria-hidden="true">${ICONS.dust}${n}</span>`;

/** Another version just made has no place in the row of the detail, which is as it was when opened: the row is built again,
 *  on that card, while the screen of the crafting (forge.js) still covers it. */
function showMade({ id }) {
  if (!open) return;
  const now = visible(), i = now.findIndex(c => c.id === id);
  if (i < 0) return; // hidden by the filters
  deck = now;
  buildTrack(i);
  row.go(i, false);
}

/** The collections left closed the last time. */
function readClosed() {
  try { const l = JSON.parse(localStorage.getItem(CLOSED)); return Array.isArray(l) ? l : []; } catch (e) { return []; }
}

export function init(cat) {
  forge.init(cat, { onMade: showMade });
  catalog = cat;
  const sets = setsOf(cat), many = sets.length > 1, closed = readClosed();
  $('agrid').innerHTML = sets.map(set => boxHTML(set, cat.filter(c => setOf(c) === set), many)).join('');
  boxes = sets.map((set, i) => {
    const el = $('agrid').children[i], grid = el.querySelector('.agrid');
    const b = { set, cards: cat.filter(c => setOf(c) === set), list: [], closed: many && closed.includes(set), el, grid, keys: [] };
    b.fill = filler(grid, { make: x => insideHTML(state.game, b.list.find(c => c.id === +x.dataset.id)), done: () => watchShine(grid), step: n => n < CLOSE ? 3 : 12 });
    return b;
  });
  const shown = () => boxes.filter(b => !b.closed && b.keys.length);
  bar = filterBar($('fBar'), { tick: t('album.owned'), cards: () => boxes.flatMap(b => b.list), ticked: c => copies(state.game, c.id) > 0, change: () => { for (const b of shown()) { filterGrid(b); b.fill.now(); } } });
  addEventListener('scroll', () => { for (const b of boxes) if (b.fill.due() && scrollY > 0) b.fill.now(); }, { passive: true });
  $('agrid').addEventListener('click', e => {
    const b = boxes.find(x => x.el.contains(e.target));
    if (!b) return;
    if (e.target.closest('.al-cats')) return openList(null, undefined, undefined, b.set);
    // The whole card on top closes and opens it, but for its dust (odds.js).
    if (!many || !e.target.closest('.album-head') || e.target.closest('.dust')) return;
    b.closed = !b.closed;
    b.fill.stop();
    try { localStorage.setItem(CLOSED, JSON.stringify(boxes.filter(x => x.closed).map(x => x.set))); } catch (err) { /* ignore */ }
    render();
    if (!b.closed && b.grid.querySelector('.wait')) b.fill.start(0); // those still without their card
  });
  // The filters stay at the top while the cards go under them (album.css .stuck): from when the point above them is out.
  new IntersectionObserver(l => { const e = l.at(-1); $('fBar').classList.toggle('stuck', !e.isIntersecting && e.boundingClientRect.top < 0); }).observe($('fTop'));
  const dlg = $('cardDlg');
  $('agrid').addEventListener('click', e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = +b.dataset.id;
    deck = visible();
    const i = deck.findIndex(c => c.id === id);
    if (i < 0) return; // filtered out by a tap whose filter is not drawn yet (filters.js)
    buildTrack(i);
    dlg.showModal();
    row.go(i, false);
  });
  const track = $('cvBody');
  row = rail(track, { carry: k => !!(deck[k] && copies(state.game, deck[k].id)), onChange: i => { if (open) setCur(i); },
    onHold: on => { if (on) fitSheet(); } });
  // The sheet is up: whether it scrolls (fitSheet); measured again after a resize.
  dlg.addEventListener('animationend', e => { if (e.target === dlg) fitSheet(); });
  addEventListener('resize', () => dlg.classList.remove('loose'));
  track.addEventListener('click', e => {
    const sl = e.target.closest('.cv-slide'); if (!sl) return;
    const i = +sl.dataset.i;
    if (i !== cur) return row.go(i, true); // a neighbour's edge: bring it to the centre
    const card = sl.querySelector('.tcard');
    // A card still turning ignores the tap (B5). Read from the live transition, so it never stays locked: with reduced
    // motion there is none, and a card drawn again has none either.
    if (card?.querySelector('.in')?.getAnimations().length) return;
    fitBack(card); // before its back is seen (B7)
    card?.classList.toggle('flipped');
    // The shadow turns with the card, except on a card being carried (rail.js owns its shadow then).
    if (!sl.classList.contains('held')) turnShade(card, sl.querySelector('.cv-shade'));
  });
  dlg.addEventListener('keydown', e => {
    if (!open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    row.go(cur + (e.key === 'ArrowRight' ? 1 : -1), true);
  });
  $('cvCraft').addEventListener('click', () => { const o = open && offerOn(state.game, catalog, open); if (o) forge.ask(o); });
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
