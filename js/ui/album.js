// Album: numbered grid of the collection, filters, card detail with flip, crafting with dust.
import { state } from '../store.js';
import { $, esc } from '../util.js';
import { craftCost, ownedCount, versionCount, copies, codeOf, inAlbum, dustIn, setOf, ALT, SECRET } from '../cards.js';
import { offerOn } from '../sale.js';
import { craft, markSeen } from '../actions.js';
import { MAX_DUST, CATALYSTS_ON } from '../appsettings.js';
import { t } from '../i18n.js';
import { cardHTML, missingHTML, ICONS, watchShine, fitBack, cardName, miniHTML, costHTML } from './card.js';
import { filterBar, showTiles, filler } from './filters.js';
import { infoSheetHTML } from './cardinfo.js';
import { deal, glowIn, liftHTML } from './reveal.js';
import { still } from './drag.js';
import { rail } from './rail.js';
import { turnShade, leave } from './flight.js';
import { aimAll } from './sun.js';
import { countHTML, openList } from './catalysts.js';

// The catalogue is the album; the grid and the carousel show `list`: its cards and, beside each, its other versions that
// you have (cards.js VERSIONS), which have no empty place and no part in the album's counters.
let catalog = [], list = [];
// The filters (filters.js): the tick keeps only the cards you have.
let bar = null, open = null, gridKeys = [], cardsIn = null;
const FIRST = 12;       // cards drawn at once when the tab opens: those on the screen
const CLOSE = 27;       // of the others, those the browser lays out at once though off the screen, some 10 ms each on a phone: a row
                        // at a frame; the ones further down cost almost nothing until they are scrolled to
const FILL_AFTER = 260; // ms from the opening of the tab: its way in (main.js SLIDE), and a little more

const pad3 = n => String(n).padStart(3, '0');

/** Number of cards obtained and not yet looked at, for the tab badge. */
export const newCount = () => Object.keys(state.game?.seen || {}).length;

/** The cards the filters let through, in the grid's order (the grid and the detail carousel). */
const visible = () => list.filter(c => bar.match(c));

/** The HTML of an element of the page, written only when it changes: the render comes every 30 s and at every save, and the
 *  same HTML written again is laid out and painted again. */
const drawn = {};
const write = (id, html) => { if (drawn[id] !== html) $(id).innerHTML = drawn[id] = html; };

export function render() {
  const g = state.game; if (!g || !catalog.length) return;
  const own = ownedCount(g, catalog);
  write('alOwned', `${own}<small> / ${catalog.length}</small>`);
  // The alternative cards, and the secret one: only how many you have, and only once there is one.
  const more = [[ALT, 'album.alt'], [SECRET, 'album.secret']].map(([ver, key]) => ({ ver, key, n: versionCount(g, catalog, ver) })).filter(m => m.n);
  $('alAlt').hidden = !more.length;
  if (more.length) {
    write('alAlt', more.map(({ ver, n }) => `<span>${miniHTML(ver)}<b>${n}</b></span>`).join(''));
    $('alAlt').setAttribute('aria-label', more.map(({ key, n }) => t(key, { n })).join(', '));
  }
  $('alOwned').classList.toggle('full', own >= catalog.length);
  $('alBar').style.width = own / catalog.length * 100 + '%';
  const dust = dustIn(g); // of the collection of this box
  write('alDust', `${ICONS.dust}<span>${dust}</span>`);
  $('alDust').classList.toggle('max', dust >= MAX_DUST);
  $('alDust').setAttribute('aria-label', `${t('album.dust')}: ${dust}`);
  $('alCats').hidden = !CATALYSTS_ON;
  if (CATALYSTS_ON) write('alCats', countHTML());
  // The grid is built only while the Collezione tab is shown (route() calls render() on opening it): building
  // 111 cards in the hidden tab made every pack you open slow.
  if ($('view-album').hidden) return;
  list = inAlbum(g, catalog);
  bar.refresh(); // the numbers of a filter menu left open
  // One tile for every card of the list, in its order, then the text for when no card passes the filters.
  // Rebuilding 111 cards costs a full style and layout pass: they are built once, then only the tiles that changed are
  // redone (a card seen in the detail loses its "new" badge: one tile, not the grid behind the carousel).
  const keys = list.map(c => tileKey(g, c)), grid = $('agrid');
  if (!gridKeys.length) {
    // The first time only the cards on the screen, the others just after (filters.js filler).
    grid.innerHTML = list.map((c, i) => tileHTML(g, c, i >= FIRST)).join('') + `<p class="empty">${t('album.empty')}</p>`;
    if (list.length > FIRST) cardsIn.start(FILL_AFTER);
  } else {
    // A version found, or gone (another backup): its tile comes in, or out; the others stay.
    const old = new Map(gridKeys.map((k, i) => [idOf(k), { k, tile: grid.children[i] }])), now = new Set(keys.map(idOf));
    for (const [id, { tile }] of old) if (!now.has(id)) tile.remove();
    keys.forEach((k, i) => {
      const was = old.get(idOf(k));
      if (!was) grid.children[i].insertAdjacentHTML('beforebegin', tileHTML(g, list[i]));
      else if (was.k !== k) was.tile.outerHTML = tileHTML(g, list[i]);
    });
  }
  if (keys.join() !== gridKeys.join()) watchShine(grid);
  gridKeys = keys;
  filterGrid();
  if (open) renderCard();
}

/** Show only the tiles of the cards the filters let through: a filter hides and shows, it never rebuilds a card. */
function filterGrid() {
  const grid = $('agrid'), on = new Set(visible());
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
  // Opening, only the card and its two neighbours (what is seen): the others near it once the sheet is up, so their
  // layout does not slow the opening; not while the row is moving (they are drawn as it reaches them).
  setCur(i, 1);
  // The way in starts with the first frame, some time after the tap on a slow phone: counted from the tap, the drawing
  // of the other cards (and the saving of a new card as seen) fell in the middle of it.
  requestAnimationFrame(() => setTimeout(() => {
    if (!open) return;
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
  fill(i, 1);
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
  const pos = ` · ${c.ver ? codeOf(c) : `${catalog.indexOf(c) + 1}/${catalog.length}`}`;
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
    const cost = costOf(o), poor = dustIn(g, setOf(o)) < cost, key = (poor ? 'need' : 'button') + KIND[o.ver || 0], html = t('craft.' + key, { cost: dustChip(cost) });
    b.disabled = poor;
    if (b.innerHTML !== html) b.innerHTML = html;
    b.setAttribute('aria-label', t('craft.' + key + 'Label', { cost }));
  }
}

// The texts of the button, by version; the secret card stays a secret until it is turned: no name, no number.
const KIND = ['', 'Alt', 'Unknown'];
const costOf = c => craftCost(c.rarity, c.ver);
const numOf = c => c.ver === SECRET ? '???' : c.ver ? codeOf(c) : pad3(c.id);

/** An amount of dust in a button: its symbol and the number, in dust's colour, in the line of the text. */
const dustChip = n => `<span class="dchip" aria-hidden="true">${ICONS.dust}${n}</span>`;

/* ---- crafting with dust: a full screen like opening a pack ---- */
// Its own stage (not redrawn by render()): the confirmation with the dust, then the card to turn (reveal.js).
// The card of the confirmation floats over its shadow like the one to turn (reveal.js liftHTML): made, it is the card
// to turn (deal() 'here'), moving to its new place.
// made: another version just made, to be shown in the detail under this screen.
let forging = null, dealt = null, made = null;
const forgeGlow = c => glowIn($('forgeDlg'))(c);

function forgeAsk(c) {
  const have = dustIn(state.game, setOf(c)), cost = costOf(c);
  if (have < cost) return;
  forging = c;
  $('forgeStage').innerHTML = `<div class="step">${t('craft.title', { num: numOf(c) })}</div>
${liftHTML(cardHTML(c, { mode: 'deal', attrs: 'aria-hidden="true"' }))}
<div class="cost">${costHTML(have, cost)}</div>
<div class="row"><button class="btn" data-act="cancel">${t('common.cancel')}</button><button class="btn forge" data-act="craft">${t('craft.do')}</button></div>`;
  forgeGlow();
  $('forgeDlg').showModal();
  aimAll($('forgeStage')); // its shadow, from where it stands (sun.js)
}

function forgeDo() {
  const c = forging;
  if (!c || !craft(c, catalog)) return $('forgeDlg').close();
  markSeen(c.id);
  if (c.ver) made = c;
  dealt = deal($('forgeStage'), c, { step: t('craft.card', { num: numOf(c) }), glow: forgeGlow, from: 'here' });
}

/** Another version just made has no place in the row of the detail, which is as it was when opened: the row is built again,
 *  on that card, while this screen still covers it. */
function showMade() {
  const id = made?.id;
  made = null;
  if (!id || !open) return;
  const now = visible(), i = now.findIndex(c => c.id === id);
  if (i < 0) return; // hidden by the filters
  deck = now;
  buildTrack(i);
  row.go(i, false);
}
function forgeEnd() { showMade(); $('forgeDlg').close(); }

function forgeTap() {
  const turned = dealt?.tap({ tag: ['new', t('reveal.new')], hint: t('reveal.tapClose'), label: t('common.close') });
  if (turned) return;
  // Taken: it leaves to the right, as in a pack, then the screen closes.
  const spot = $('forgeStage').querySelector(':scope>.rv-spot:not(.rv-gone)');
  if (!spot || still()) return forgeEnd();
  spot.classList.add('rv-gone');
  spot.inert = true;
  leave(spot, 1, forgeEnd);
}

export function init(cat) {
  catalog = cat;
  bar = filterBar($('fBar'), { tick: t('album.owned'), cards: () => list, ticked: c => copies(state.game, c.id) > 0, change: () => { filterGrid(); cardsIn.now(); } });
  cardsIn = filler($('agrid'), { make: b => insideHTML(state.game, list.find(c => c.id === +b.dataset.id)), done: () => watchShine($('agrid')), step: n => n < CLOSE ? 3 : 12 });
  addEventListener('scroll', () => { if (cardsIn.due() && scrollY > 0) cardsIn.now(); }, { passive: true });
  $('alCats').addEventListener('click', () => openList());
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
  $('cvCraft').addEventListener('click', () => { const o = open && offerOn(state.game, catalog, open); if (o) forgeAsk(o); });
  $('forgeStage').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'cancel') return $('forgeDlg').close();
    if (act === 'craft') return forgeDo();
    if (e.target.closest('[data-deal]')) forgeTap();
  });
  $('forgeDlg').addEventListener('close', () => { showMade(); forging = null; dealt?.cancel(); dealt = null; forgeGlow(); });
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
