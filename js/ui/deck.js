// A deck on the screen: the choice of the deck (the Sfida tab and the QR screen), its small card (the sheet before a battle)
// and its editor: the cards to pick, the catalysts, the name. The rules of a deck are in js/duel.js and docs/modalita-sfida.md.
import { state } from '../store.js';
import { $, esc } from '../util.js';
import { RARITIES, baseId, cardIndex } from '../cards.js';
import { DECK_SIZE, MAX_DECKS, DECK_NAME_MAX, DECK_POINTS, RARITY_COST, CATALYSTS_ON } from '../appsettings.js';
import { ownedIds, validDeck, cleanName, deckPower, deckBars, byRarity, powerTier, deckCost, fitting, deckCatalysts } from '../duel.js';
import { duel, saveDeck, deleteDeck, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, ICONS, watchShine, rarGem, tinyColor, cardName } from './card.js';
import { svg, plus } from './icons.js';
import { moleculeSVG } from './molecule.js';
import { filterBar, showTiles, filler, firstTiles, firstHalf } from './filters.js';
import { shadeGrid, screen } from './sun.js';
import { still } from './drag.js';
import * as cats from './catalysts.js';

let byId = () => null;

const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>');
// The two signs of the pill of the editor: the cards of the deck (two full cards, as the Collezione tab's icon) and
// one point (a grey diamond, from rarGem: the shape the cards carry, in no colour that says "done").
const DECK_IC = `<svg class="dks-i" viewBox="1 2 22 20" aria-hidden="true"><mask id="dksCut" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><rect x="9.7" y="4.25" width="11" height="15.5" rx="2.3" transform="rotate(9 15.2 12)" fill="#000" stroke="#000" stroke-width="4.6"/></mask><g mask="url(#dksCut)"><rect x="3.1" y="4.75" width="11" height="15.5" rx="2.3" transform="rotate(-14 8.6 12.5)" fill="currentColor" stroke="currentColor" stroke-width="1.6"/></g><rect x="9.7" y="4.25" width="11" height="15.5" rx="2.3" transform="rotate(9 15.2 12)" fill="currentColor" stroke="currentColor" stroke-width="1.6"/></svg>`;
const POINT_IC = rarGem(0);

/** A deck's name: the one given, else "Mazzo N". */
const deckName = (d, i) => d.names[i] || t('duel.deckN', { n: i + 1 });

/** The deck's cards, tiny: the colour and the symbol of their rarity (the secret one its own); an empty place for each one missing.
 *  In the banner of the Sfida tab they can be turned over and moved (minis.js). */
const minis = cards => `<span class="mc">${Array.from({ length: DECK_SIZE }, (_, i) => cards[i]
  ? `<i data-c="${cards[i].id}" style="--rc:${tinyColor(cards[i])}">${rarGem(cards[i].rarity, cards[i].ver)}</i>` : '<i class="no"></i>').join('')}</span>`;

/** The deck's power in a small hexagon with rounded corners, in the colour of its tier (powerTier), the same in the
 *  deck editor, larger, and on the tabs of the decks: raised, a drawing of the light over the plain hexagon (duel.css .dk-pw::before, the same shape as SIX); three digits
 *  (the most is 106, the 8 strongest cards) a little smaller, to keep their room from the sides. */
const SIX = 'M11.3 2.08A3.4 3.4 0 0 1 14.7 2.08L23.34 7.07A3.4 3.4 0 0 1 25.04 10.01L25.04 19.99A3.4 3.4 0 0 1 23.34 22.93L14.7 27.92A3.4 3.4 0 0 1 11.3 27.92L2.66 22.93A3.4 3.4 0 0 1 0.96 19.99L0.96 10.01A3.4 3.4 0 0 1 2.66 7.07Z';
const HEX = `<svg viewBox="0 0 26 30" aria-hidden="true"><path fill="var(--rc)" d="${SIX}"/></svg>`;
export const powerHTML = (n, { big = false, label = t('deck.power', { n }) } = {}) => `<span class="dk-pw${big ? ' big' : ''}${n > 99 ? ' w3' : ''}" style="--rc:${RARITIES[powerTier(n)].color}" role="img" aria-label="${label}" title="${label}">${HEX}<b>${n}</b></span>`;

/** A name that gets smaller to stay whole in its line (duel.css .dk-name): --len is how many characters it has. */
const nameHTML = s => `<span class="dk-name" style="--len:${[...s].length}">${esc(s)}</span>`;

/** The deck's statistics (deckBars) as five bars, in the order they have on a card: the longer, the more of it; an empty place, none. */
const barsHTML = ids => `<span class="dx-st">${deckBars(ids, byId).map(n => n ? `<span style="--n:${n}"></span>` : '<span class="no"></span>').join('')}</span>`;

/** The choice of the deck, in the Sfida tab and on the QR screen: a portrait for each (what it is made of, a bar for each statistic; its power; behind, the molecule of its rarest card, the first picked of them) and, joined to
 *  the chosen one, its banner with the name, the catalysts (tapped, what they do), the pencil that opens the editor and the eight cards. The places left are
 *  one button for a new deck. edit false (the QR screen): only to choose, with no editor to open and no new deck. */
export function pickerHTML(d, { edit = true } = {}) {
  const n = d.decks.length, left = MAX_DECKS - n, on = d.decks[d.sel] ? d.sel : 0;
  const face = (ids, i) => {
    const power = deckPower(ids, byId), top = byRarity(ids, byId)[0];
    return `<button class="dx${i === on ? ' on' : ''}" data-sel="${i}" aria-pressed="${i === on}" aria-label="${esc(deckName(d, i))}, ${t('deck.power', { n: power })}"><span class="dx-in">${top ? moleculeSVG(top.mol, 'currentColor') : ''}${barsHTML(ids)}</span>${powerHTML(power)}</button>`;
  };
  // With one place left there is no room for the words.
  const add = edit && left ? `<button class="dx new" data-edit="new" style="--n:${left}"${left > 1 ? '' : ` aria-label="${t('duel.newDeck')}"`}><span>${plus(2.6)}${left > 1 ? t('duel.newDeck') : ''}</span></button>` : '';
  const row = `<div class="dx-row${n ? '' : ' none'}">${d.decks.map(face).join('')}${add}</div>`;
  if (!n) return row;
  const name = deckName(d, on), side = on === 0 ? ' first' : on === MAX_DECKS - 1 ? ' last' : '';
  const cat = CATALYSTS_ON ? deckCatalysts(state.game, on) : [];
  return `${row}<div class="dx-box${side}"><div class="dx-h" style="--cats:${cat.length}">${nameHTML(name)}${cats.inlayHTML(cat, { tap: edit })}${edit ? `<button class="dx-ed" data-edit="${on}" aria-label="${t('duel.edit', { name: esc(name) })}">${EDIT}</button>` : ''}</div>${minis(byRarity(d.decks[on], byId))}</div>`;
}

/** The outline of the chosen deck's tab and of the banner under it, as one shape: w, h the whole size, top the banner's upper side, the tab
 *  from x, f wide. Round outside (r), and inside where they meet (c), except on the side where the tab is flush with the banner. */
export function joinedPath({ w, h, top, x, f }, r = 16, c = 8) {
  const e = x + f, arc = (q, way, px, py) => `A${q} ${q} 0 0 ${way} ${px} ${py}`;
  const right = e > w - 1 ? '' : `V${top - c}${arc(c, 0, e + c, top)}H${w - r}${arc(r, 1, w, top + r)}`;
  const left = x < 1 ? '' : `V${top + r}${arc(r, 1, r, top)}H${x - c}${arc(c, 0, x, top - c)}`;
  return `M${x} ${r}${arc(r, 1, x + r, 0)}H${e - r}${arc(r, 1, e, r)}${right}V${h - r}${arc(r, 1, w - r, h)}H${r}${arc(r, 1, 0, h - r)}${left}Z`;
}

/** Another deck was chosen, and the picker in `root` drawn again: its cards are dealt, the bars of its tab bounce and the light passes once
 *  over tab and banner (only on the page: a redraw does not play them again). */
export function dealDeck(root) {
  const box = root.querySelector('.dx-box'), face = root.querySelector('.dx.on');
  if (!box || !face) return;
  if (!still()) {
    // To a fraction of a pixel: rounded, a line of the banner was left without light.
    const b = box.getBoundingClientRect(), t = face.getBoundingClientRect(), top = b.top - t.top, w = b.width, h = b.bottom - t.top + .5; // and half a pixel under it (.dx-li)
    const light = document.createElement('span');
    light.className = 'dx-li';
    light.style.cssText = `height:${h}px;clip-path:path("${joinedPath({ w, h, top, x: t.left - b.left, f: t.width })}")`;
    light.innerHTML = '<i></i>';
    light.addEventListener('animationend', () => light.remove());
    face.classList.add('now');
    box.prepend(light); // first, so that the name and the cards are over it
  }
  box.classList.add('now');
  // All over: taken off, or they would play again when the tab is hidden and shown.
  setTimeout(() => { for (const el of [box, face]) el.classList.remove('now'); }, 900);
}

/** The small card of deck i: its name, its cards, its power and its catalysts, in the accent as the
 *  chosen one: in the sheet before a battle, only shown. */
export const deckCard = (d, i) => `<div class="dk on">${nameHTML(deckName(d, i))}${minis(byRarity(d.decks[i], byId))}<span class="dk-row">${powerHTML(deckPower(d.decks[i], byId))}${CATALYSTS_ON ? cats.inlayHTML(deckCatalysts(state.game, i)) : ''}</span></div>`;

/* ---- deck editor ---- */
// The deck being edited: its index (null = new), the cards picked, its catalysts, its name ('' = the default) and the filters
// (filters.js, as in the collection; the tick keeps the cards of the deck and those that can still go in it: with the
// deck full, the deck alone).
let editing = null, pick = new Set(), wcats = [], wname = '', gridKey = '', bar = null;
// When the editor opened: the second tap of a quick double tap on "Nuovo mazzo" lands on the card under it.
let openedAt = 0;
let molOf = 0; // the card whose molecule is on the deck's card
const SETTLE = 400; // ms after opening in which a tap on a card is not taken

// The cards come into the grid a little at a time (filters.js filler), once the editor has faded in.
const TAKEN = 200;      // px of the screen's height not of the cards (the rows over them, the buttons under): the others are drawn at once when
                        // it opens (filters.js firstTiles)
const FILL_AFTER = 300; // ms from the opening: the fade (packs.css fadein) and a little more
let cardsIn = null;

const allTiles = () => [...$('dkGrid').querySelectorAll(':scope>.tile')];

/** Open the editor on deck i (null: a new one). */
export function openDeck(i) {
  const g = state.game, d = duel();
  editing = i;
  pick = new Set(i === null ? [] : d.decks[i]);
  wname = i === null ? '' : d.names[i] || '';
  wcats = i === null ? [] : deckCatalysts(g, i);
  bar.reset();
  showCats();
  showName();
  $('dkDel').hidden = i === null;
  // Owned cards, rarest and strongest first, the versions of a card side by side. The tiles are made again only when they change.
  const owned = ownedIds(g), gk = owned.join();
  cardsIn.stop();
  if (gk !== gridKey) {
    gridKey = gk;
    const cards = owned.map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity || b.score - a.score || baseId(a.id) - baseId(b.id) || a.id - b.id);
    $('dkGrid').innerHTML = cards.map(c => `<button class="tile" data-id="${c.id}" aria-label="${esc(cardName(c))}"></button>`).join('') + `<p class="empty" role="status" hidden>${t('album.empty')}</p>`;
  }
  const all = allTiles(), first = firstTiles(screen().w, screen().h, TAKEN), half = firstHalf(first);
  all.forEach((b, k) => {
    b.setAttribute('aria-pressed', pick.has(+b.dataset.id));
    b.hidden = false;
    b.classList.remove('now', 'late'); // left by a filter (showTiles)
    b.classList.toggle('wait', k >= half);
  });
  $('dkGrid').querySelector('.empty').hidden = true;
  cardsIn.fill(all.slice(0, half));
  deckState();
  $('deckDlg').showModal();
  if (all.length > half) cardsIn.start(FILL_AFTER, all.slice(half, first));
  openedAt = performance.now();
  $('dkGrid').scrollTop = 0;
  if (!d.seen.deck) $('deckIntroDlg').showModal();
}

/** The places of the deck's catalysts, under its name. */
function showCats() {
  $('dkCats').hidden = !CATALYSTS_ON;
  if (CATALYSTS_ON) $('dkCats').innerHTML = cats.slotsHTML(wcats);
}

/** The deck's title: the name given, else "Mazzo N" (the number it has or will have). */
function showName() {
  const n = (editing === null ? duel().decks.length : editing) + 1;
  const name = wname || t('deck.title', { n });
  $('dkRen').textContent = name;
  $('dkRen').style.setProperty('--len', [...name].length); // a long one is smaller, to stay whole (duel.css)
  $('dkRen').setAttribute('aria-label', `${name}, ${t('deck.rename')}`);
  $('dkName').placeholder = t('deck.title', { n });
}

/** The name is its own button: tapped, it becomes the field where it is written. */
function renameStart() {
  const inp = $('dkName');
  inp.maxLength = DECK_NAME_MAX;
  inp.value = wname;
  $('dkTitle').hidden = true;
  $('dkField').hidden = false;
  inp.focus();
  inp.select();
}

function renameEnd() {
  if ($('dkField').hidden) return;
  wname = cleanName($('dkName').value);
  $('dkField').hidden = true;
  $('dkTitle').hidden = false;
  showName();
}

/** Show only the cards the filters let through (the grid is not rebuilt: the picks stay). tapped: the tile of a card just
 *  picked or taken out (with the tick on, others come or go with the points left): its row stays under the finger. */
function filter(tapped = null) {
  const grid = $('dkGrid'), tiles = allTiles();
  showTiles(grid, tiles, b => bar.match(byId(+b.dataset.id)), true, tapped);
  grid.querySelector('.empty').hidden = tiles.some(b => !b.hidden);
  shade();
  cardsIn.now();
}

/** The cards' shadows under the grid (sun.js): one under each card shown, not under a picked one (it is pressed
 *  down, in the accent's glow) nor under a tile still waiting for its card. */
const shade = () => shadeGrid($('dkGrid'), b => b.getAttribute('aria-pressed') !== 'true' && !b.classList.contains('wait'));

/** Whether a card fits the points left (duel.js fitting), as of the last deckState(). */
let fits = () => true;
/** What the tick keeps: the deck and, while it has places, the cards that can still go in it. */
const usable = c => pick.has(c.id) || (pick.size < DECK_SIZE && fits(c.id));

/** Grey out the cards that do not fit in the points left; with the deck full the grid is dimmed by `full` instead.
 *  The class goes on the tile and is changed only where it has to (prestazioni.md). */
function marksOver() {
  const full = pick.size >= DECK_SIZE;
  for (const b of allTiles()) {
    const over = !full && !fits(+b.dataset.id);
    if (b.classList.contains('over') === over) continue;
    b.classList.toggle('over', over);
    if (over) b.setAttribute('aria-disabled', 'true');
    else b.removeAttribute('aria-disabled');
  }
}

/** How long the colour takes to go `way` points on, or back (ms): the further, the longer, but a Legendary not four times an Uncommon. */
export const fillMs = way => way ? Math.round(420 + 130 * Math.min(8, Math.abs(way))) : 0;
const fill = { to: 0, way: 0, end: 0, ms: 1, go: {} }; // the points it is going to, how many it had to go, when it gets there (performance.now()), in how long
/** The transition (styles) to get to `to` points. Still on its way (cards tapped one after the other), what was left counts too, and it does not
 *  set off softly again: at every tap it would falter. */
function fillTo(to) {
  if (to === fill.to) return fill.go; // as it was: it goes on
  const now = performance.now(), left = fill.way * Math.max(0, fill.end - now) / fill.ms, way = to - fill.to + left, ms = fillMs(way) || 1;
  const go = { transitionDuration: `${ms}ms`, transitionTimingFunction: left ? 'cubic-bezier(.2,.5,.3,1)' : '' };
  Object.assign(fill, { to, way, ms, end: now + ms, go });
  return go;
}

function deckState() {
  fits = fitting([...pick], byId);
  const full = pick.size >= DECK_SIZE, used = deckCost([...pick], byId);
  // The two numbers of the deck, beside its name: the cards and the points. Every number keeps the width of its limit (an
  // invisible copy in the same cell), so nothing moves while you pick.
  const num = (icon, n, max) => `<span>${icon}<b class="dks-n"><span aria-hidden="true">${max}</span><span>${n}</span></b><small>${t('deck.limit', { max })}</small></span>`;
  $('dkSum').innerHTML = num(DECK_IC, pick.size, DECK_SIZE) + num(POINT_IC, used, DECK_POINTS);
  $('dkSum').setAttribute('aria-label', `${t('deck.cardsOf', { n: pick.size, max: DECK_SIZE })}. ${t('deck.pointsOf', { n: used, max: DECK_POINTS })}`);
  $('dkPower').innerHTML = powerHTML(deckPower([...pick], byId), { big: true });
  // The card fills up with the points. In the colour, behind the points, the molecule of the deck's rarest card (as on its tab): it goes back as
  // much as the colour comes forward, so it stands still and is seen only as far as the colour has reached it.
  const p = Math.min(1, used / DECK_POINTS) * 100, top = byRarity([...pick], byId)[0], go = fillTo(used);
  Object.assign($('dkFill').style, { translate: `${p}%`, ...go });
  Object.assign($('dkMol').style, { translate: `${-p}%`, ...go });
  if (top && top.id !== molOf) $('dkMol').innerHTML = moleculeSVG(top.mol, 'currentColor');
  molOf = top?.id ?? molOf; // none left: the colour goes back over the last one
  $('dkGrid').classList.toggle('full', full);
  $('dkSave').disabled = !validDeck(state.game, [...pick], byId);
  marksOver();
}

/** A card tapped that cannot go in: the deck's card flashes, green for the places, the accent's colour for the points. A
 *  flash already running is left to finish, so taps one after the other give a regular blink (B3). The class goes at
 *  the end, or it would restart when shown again. */
function bump(why = 'cards') {
  const c = $('dkTop');
  c.classList.toggle('bump-pts', why === 'points');
  if (c.getAnimations().some(a => a.animationName === 'dkBump')) return;
  c.classList.remove('bump');
  void c.offsetWidth; // ended, or cut by the editor closing: from the start
  c.classList.add('bump');
  c.onanimationend = () => c.classList.remove('bump');
}

function toggleCard(b) {
  const id = +b.dataset.id, twin = [...pick].find(p => p !== id && baseId(p) === baseId(id));
  if (pick.has(id)) pick.delete(id);
  else if (twin) {
    // Only one version of a card in a deck: this one takes the place of the other (same rarity, same points).
    pick.delete(twin);
    pick.add(id);
    $('dkGrid').querySelector(`[data-id="${twin}"]`)?.setAttribute('aria-pressed', false);
  } else if (pick.size >= DECK_SIZE) return bump();
  else if (!fits(id)) return bump('points');
  else pick.add(id);
  b.setAttribute('aria-pressed', pick.has(id));
  deckState();
  filter(b); // with the tick on, the cards that can go in have changed
  bar.refresh(); // the tick counts the picked cards (a card picked from the keyboard, the menu open)
}

function askDelete() {
  if (editing === null) return;
  renameEnd(); // a name still being typed counts too
  $('dkDelTxt').textContent = t('deck.delText', { name: wname || deckName(duel(), editing) });
  $('dkDelDlg').showModal();
}

export function init(cat) {
  byId = cardIndex(cat);
  $('deckIntroPts').textContent = t('deck.introPoints', { n: DECK_POINTS, max: RARITY_COST.at(-1) });
  $('deckIntroOk').addEventListener('click', () => $('deckIntroDlg').close());
  $('deckIntroDlg').addEventListener('close', () => duelSeen('deck'));
  $('dkGrid').addEventListener('click', e => { if (performance.now() - openedAt < SETTLE) return; const b = e.target.closest('[data-id]:not(.wait)'); if (b) toggleCard(b); });
  $('dkGrid').addEventListener('scroll', () => { if (cardsIn.due() && $('dkGrid').scrollTop > 0) cardsIn.now(); }, { passive: true });
  cardsIn = filler($('dkGrid'), { make: b => `${cardHTML(byId(+b.dataset.id), { mode: 'flat' })}<span class="dk-check">${ICONS.owned}</span>`, done: () => { watchShine($('dkGrid')); shade(); }, own: true });
  bar = filterBar($('dkBar'), { tick: t('deck.usable'), cards: () => allTiles().map(b => byId(+b.dataset.id)), ticked: usable, change: () => filter() });
  $('deckDlg').addEventListener('close', () => bar.close());
  // A place of the catalysts opens their list; what is chosen there is the editor's until the deck is saved.
  $('dkCats').addEventListener('click', e => {
    const b = e.target.closest('[data-slot]');
    if (b) cats.openList(wcats, wcats[+b.dataset.slot], ids => { wcats = ids; showCats(); });
  });
  // The pencil opens the name field; tapping it again (or Enter, or leaving the field) closes it.
  $('dkRen').addEventListener('click', renameStart);
  $('dkName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); renameEnd(); } });
  $('dkName').addEventListener('blur', renameEnd);
  $('dkCancel').addEventListener('click', () => $('deckDlg').close());
  $('dkSave').addEventListener('click', () => { renameEnd(); if (saveDeck(editing, [...pick], byId, wname, CATALYSTS_ON ? wcats : null) >= 0) $('deckDlg').close(); });
  $('dkDel').addEventListener('click', askDelete);
  $('dkDelNo').addEventListener('click', () => $('dkDelDlg').close());
  $('dkDelYes').addEventListener('click', () => {
    $('dkDelDlg').close();
    if (editing !== null) deleteDeck(editing);
    $('deckDlg').close();
  });
  $('deckDlg').addEventListener('close', () => { cardsIn.stop(); editing = null; $('dkField').hidden = true; $('dkTitle').hidden = false; });
}
