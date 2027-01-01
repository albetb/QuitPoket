// Sfida tab: the decks, the list of battles with their packs, the deck editor and the sheet before a battle.
// The battle itself is in fight.js. Rules in docs/modalita-sfida.md.
import { state } from '../store.js';
import { $, dayOf, esc, nextDayStart, HOUR, leftUnit } from '../util.js';
import { RARITIES, baseId, cardIndex } from '../cards.js';
import { DECK_SIZE, MAX_DECKS, BATTLE_PACKS, DECK_NAME_MAX, DECK_POINTS, RARITY_COST, CATALYSTS_ON } from '../appsettings.js';
import { ownedIds, deckable, validDeck, rewardState, cleanName, battleDeck, deckPower, powerTier, deckCost, fitting, deckCatalysts, battleCatalysts } from '../duel.js';
import { BATTLES, BOSS, enemyOf, catalystsOf } from '../enemies.js';
import { duel, saveDeck, deleteDeck, selectDeck, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS, watchShine, rarGem, cardName } from './card.js';
import { filterBar, showTiles, filler } from './filters.js';
import { foeArt } from './foes.js';
import * as fight from './fight.js';
import * as pvp from './pvp.js';
import { shadeGrid } from './sun.js';
import * as cats from './catalysts.js';

let catalog = [], byId = () => null, html = '';

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LOCK = svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>');
const PLUS = svg('<path d="M12 5v14M5 12h14"/>');
const CARDS = svg('<rect x="3.6" y="5.5" width="10" height="14" rx="2.2" transform="rotate(-12 8.6 12.5)"/><rect x="10.4" y="5" width="10" height="14" rx="2.2" transform="rotate(8 15.4 12)"/>');
const CLOCK = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>');
// The two signs of the pill of the editor: the cards of the deck (two full cards, as the Collezione tab's icon) and
// one point (a grey diamond, from rarGem: the shape the cards carry, in no colour that says "done").
const DECK_IC = `<svg class="dks-i" viewBox="1 2 22 20" aria-hidden="true"><mask id="dksCut" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><rect x="9.7" y="4.25" width="11" height="15.5" rx="2.3" transform="rotate(9 15.2 12)" fill="#000" stroke="#000" stroke-width="4.6"/></mask><g mask="url(#dksCut)"><rect x="3.1" y="4.75" width="11" height="15.5" rx="2.3" transform="rotate(-14 8.6 12.5)" fill="currentColor" stroke="currentColor" stroke-width="1.6"/></g><rect x="9.7" y="4.25" width="11" height="15.5" rx="2.3" transform="rotate(9 15.2 12)" fill="currentColor" stroke="currentColor" stroke-width="1.6"/></svg>`;
const POINT_IC = rarGem(0);

const enemyName = en => t('enemy.' + en.id);
const today = () => dayOf(Date.now());
const canPlay = g => deckable(g) >= DECK_SIZE;

/** The Sfida tab stays disabled until the collection has DECK_SIZE different cards. */
export const locked = () => !state.game || !canPlay(state.game);
/** A deck's name: the one given, else "Mazzo N". */
const deckName = (d, i) => d.names[i] || t('duel.deckN', { n: i + 1 });

/** Eight symbols (a diamond; a star for the Epic and the Legendary) in the colours of the deck's rarities, rarest first (four a row). */
const gems = ids => ids.map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity)
  .map(c => rarGem(c.rarity)).join('');

/** The deck's power in a small hexagon with rounded corners, in the colour of its tier (powerTier), the same in the
 *  deck editor, larger; three digits
 *  (the most is 106, the 8 strongest cards) a little smaller, to keep their room from the sides. */
const HEX = '<svg viewBox="0 0 26 30" aria-hidden="true"><path d="M11.3 2.08A3.4 3.4 0 0 1 14.7 2.08L23.34 7.07A3.4 3.4 0 0 1 25.04 10.01L25.04 19.99A3.4 3.4 0 0 1 23.34 22.93L14.7 27.92A3.4 3.4 0 0 1 11.3 27.92L2.66 22.93A3.4 3.4 0 0 1 0.96 19.99L0.96 10.01A3.4 3.4 0 0 1 2.66 7.07Z"/></svg>';
const powerHTML = (n, { big = false, label = t('deck.power', { n }) } = {}) => `<span class="dk-pw${big ? ' big' : ''}${n > 99 ? ' w3' : ''}" style="--rc:${RARITIES[powerTier(n)].color}" role="img" aria-label="${label}" title="${label}">${HEX}<b>${n}</b></span>`;

/** The small card of deck i: its name, its power beside its rarities, "in use" and the places of its catalysts. In the tab it selects the deck (and has the edit
 *  button); in the sheet before a battle it is only shown; on the QR screen it selects, without the edit button. */
function deckCard(d, i, { pick = true, edit = true } = {}) {
  const name = esc(deckName(d, i)), on = i === d.sel;
  const inner = `<span class="dk-name">${name}</span><span class="dk-row">${powerHTML(deckPower(d.decks[i], byId))}<span class="dk-gems">${gems(d.decks[i])}</span></span>${CATALYSTS_ON ? `<span class="dk-use has-ct">${cats.useHTML(on ? t('duel.inUse') : '')}${cats.placesHTML(deckCatalysts(state.game, i))}</span>` : `<span class="dk-use">${on ? t('duel.inUse') : '&nbsp;'}</span>`}`;
  return pick
    ? `<div class="dk${on ? ' on' : ''}${edit ? '' : ' dk-noedit'}"><button class="dk-pick" data-sel="${i}" aria-pressed="${on}">${inner}</button>${edit ? `<button class="dk-edit" data-edit="${i}" aria-label="${t('duel.edit', { name })}">${EDIT}</button>` : ''}</div>`
    : `<div class="dk on dk-show"><div class="dk-pick">${inner}</div></div>`;
}

function decksHTML(d) {
  const list = d.decks.map((_, i) => deckCard(d, i));
  if (d.decks.length < MAX_DECKS) {
    // The empty tile where the new deck will go. No deck yet: as wide as the row, as tall as a deck; with two decks
    // the row is full: a low button as wide as both instead of a whole empty tile.
    const n = d.decks.length, cls = n === 0 ? ' first' : n === 2 ? ' wide' : '';
    list.push(`<button class="dk dk-new${cls}" data-edit="new">${PLUS}<span>${t('duel.newDeck')}</span></button>`);
  }
  return `<section class="duel-decks soft"><h2>${t('duel.decks')}</h2><div class="dk-list">${list.join('')}</div></section>`;
}

/** "Sfida un amico": locked until the first battle is won (the reason inside the button), then ready, or resuming. */
function pvpHTML(d) {
  const btn = (small, { on = false, lock = false } = {}) => `<button class="btn pvp${lock ? ' locked' : ''}"${on ? ' data-pvp' : ' disabled'}><span>${lock ? LOCK : ''}${t('duel.pvp')}</span>${small ? `<small>${small}</small>` : ''}</button>`;
  if (!d.won) return btn(t('duel.pvpLocked'), { lock: true });
  if (pvp.saved()) return btn(t('duel.pvpResume'), { on: true });
  if (!battleDeck(state.game, byId)) return btn(t('duel.pvpNoDeck'));
  return btn('', { on: true });
}

/** The mark on the right of a battle: pack still to win, done, locked, or today's boss pack already taken. */
function markHTML(r) {
  if (r === 'locked') return `<span class="bt-mark lock" title="${t('duel.locked')}">${LOCK}</span>`;
  if (r === 'first' || r === 'daily') return `<span class="bt-mark pk" title="${t('duel.reward', { n: BATTLE_PACKS })}">${packHTML()}</span>`;
  if (r === 'none') return `<span class="bt-mark ok" title="${t('duel.won')}">${ICONS.owned}</span>`;
  // 'done': the grey pack; the hours left (rounded up) are in the title.
  const now = Date.now(), h = Math.ceil((nextDayStart(now) - now) / HOUR);
  return `<span class="bt-mark wait" title="${t('duel.nextPack', { n: h })}">${packHTML()}</span>`;
}

function battlesHTML(d) {
  const day = today();
  const row = i => {
    const en = enemyOf(i, day), r = rewardState(d, i, day), boss = i === BOSS;
    const sub = boss ? t('duel.bossToday') : t('enemy.' + en.id + '.family');
    return `<button class="bt${boss ? ' boss' : ''}${r === 'locked' ? ' locked' : ''}" data-b="${i}"${r === 'locked' ? ' aria-disabled="true"' : ''}>
<span class="bt-n"><span>${foeArt(en.id) || i + 1}</span></span><span class="bt-t"><b>${enemyName(en)}</b><small>${sub}</small></span>${markHTML(r)}</button>`;
  };
  // The hardest unlocked battle on top (in the end the boss, without scrolling), then under a line the locked
  // ones, from the next to unlock to the last.
  const all = Array.from({ length: BATTLES }, (_, i) => i);
  const open = all.filter(i => rewardState(d, i, day) !== 'locked').reverse();
  const locked = all.filter(i => rewardState(d, i, day) === 'locked');
  const sep = open.length && locked.length ? '<hr class="bt-sep">' : '';
  return `<h2 class="duel-h">${t('duel.battles')}</h2><div class="bt-list">${open.map(row).join('')}${sep}${locked.map(row).join('')}</div>`;
}

export function render() {
  const g = state.game;
  if ($('view-sfida').hidden) return;
  if (!g || !catalog.length) {
    const msg = `<section class="soft duel-need"><p>${t(g ? 'packs.noCards' : 'packs.noGame')}</p></section>`;
    if (msg !== html) $('duelMain').innerHTML = html = msg;
    return;
  }
  const d = duel();
  // The tab is locked until there are enough cards for a deck (locked()): here there always are.
  const out = decksHTML(d) + pvpHTML(d) + battlesHTML(d);
  // Redrawn every 30 s (the boss timer): only touch the page when something changed.
  if (out !== html) $('duelMain').innerHTML = html = out;
}

/** The tab was opened: the first time, explain it. Whoever had won the first battle with the old rules, the first
 *  time after the change: the rules changed, and the first battle (the tutorial) gives its pack once more. */
export function enter() {
  const g = state.game;
  if (!g || $('duelIntroDlg').open || $('redoDlg').open) return;
  const d = duel();
  if (!d.seen.tab) {
    $('duelIntroOk').textContent = t(!d.decks.length ? 'duel.introMake' : 'duel.introOk');
    $('duelIntroDlg').showModal();
  } else if (d.redo && !d.seen.redo) $('redoDlg').showModal();
}

/* ---- deck editor ---- */
// The deck being edited: its index (null = new), the cards picked, its catalysts, its name ('' = the default) and the filters
// (filters.js, as in the collection; the tick keeps the cards of the deck and those that can still go in it: with the
// deck full, the deck alone).
let editing = null, pick = new Set(), wcats = [], wname = '', gridKey = '', bar = null;
// When the editor opened: the second tap of a quick double tap on "Nuovo mazzo" lands on the card under it.
let openedAt = 0;
const SETTLE = 400; // ms after opening in which a tap on a card is not taken

// The cards come into the grid a little at a time (filters.js filler), once the editor has faded in.
const FIRST = 15;       // cards drawn at once when it opens: those on the screen and a row or so more
const FILL_AFTER = 300; // ms from the opening: the fade (packs.css fadein) and a little more
let cardsIn = null;

const allTiles = () => [...$('dkGrid').querySelectorAll(':scope>.tile')];

function openDeck(i) {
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
  const all = allTiles();
  all.forEach((b, k) => {
    b.setAttribute('aria-pressed', pick.has(+b.dataset.id));
    b.hidden = false;
    b.classList.remove('now', 'late'); // left by a filter (showTiles)
    b.classList.toggle('wait', k >= FIRST);
  });
  $('dkGrid').querySelector('.empty').hidden = true;
  cardsIn.fill(all.slice(0, FIRST));
  deckState();
  $('deckDlg').showModal();
  if (all.length > FIRST) cardsIn.start(FILL_AFTER);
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
  $('dkTitle').textContent = wname || t('deck.title', { n });
  $('dkName').placeholder = t('deck.title', { n });
}

function renameStart() {
  const inp = $('dkName');
  inp.maxLength = DECK_NAME_MAX;
  inp.value = wname;
  $('dkTitle').hidden = true;
  inp.hidden = false;
  inp.focus();
  inp.select();
}

function renameEnd() {
  if ($('dkName').hidden) return;
  wname = cleanName($('dkName').value);
  $('dkName').hidden = true;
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

function deckState() {
  fits = fitting([...pick], byId);
  const full = pick.size >= DECK_SIZE, used = deckCost([...pick], byId);
  // The two numbers of the deck in one pill: the cards and the points. Every number keeps the width of its limit (an
  // invisible copy in the same cell), so nothing moves while you pick.
  const num = (icon, n, max, done) => `<span class="${done ? 'dks-on' : ''}">${icon}<b class="dks-n"><span aria-hidden="true">${max}</span><span>${n}</span></b><small>${t('deck.limit', { max })}</small></span>`;
  $('dkSum').innerHTML = num(DECK_IC, pick.size, DECK_SIZE, full) + num(POINT_IC, used, DECK_POINTS, used >= DECK_POINTS);
  $('dkSum').setAttribute('aria-label', `${t('deck.cardsOf', { n: pick.size, max: DECK_SIZE })}. ${t('deck.pointsOf', { n: used, max: DECK_POINTS })}`);
  $('dkPower').innerHTML = powerHTML(deckPower([...pick], byId), { big: true });
  $('dkGrid').classList.toggle('full', full);
  $('dkSave').disabled = !validDeck(state.game, [...pick], byId);
  marksOver();
}

/** A card tapped that cannot go in: the pill flashes, green for the places, the accent's colour for the points. A
 *  flash already running is left to finish, so taps one after the other give a regular blink (B3). The class goes at
 *  the end, or it would restart when shown again. */
function bump(why = 'cards') {
  const c = $('dkSum');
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

/* ---- the sheet before a battle ---- */
// The battle and its opponent as the sheet shows them: with the sheet open while the day changes, that is the boss you fight.
let chosen = -1, foe = null, tick = 0;

/** Today's boss pack already taken: the time to the end of the day, only its largest unit ("5H", "59M"; at the end "1M"). */
const leftText = () => { const { n, u } = leftUnit(nextDayStart(Date.now()) - Date.now()); return t('pre.left.' + u, { n }); };

/** The enemy's name on one line: the font shrinks until it fits (from the size in the CSS, down to 15px). */
function fitTitle() {
  const h = $('preBody').querySelector('h3');
  h.style.fontSize = '';
  for (let s = parseFloat(getComputedStyle(h).fontSize); h.scrollWidth > h.clientWidth && s > 15; s--) h.style.fontSize = s - 1 + 'px';
}

function openPre(i) {
  const d = duel(), day = today(), en = enemyOf(i, day), r = rewardState(d, i, day);
  if (r === 'locked') return;
  chosen = i;
  foe = en;
  // A deck of fewer than 8 cards (one cut down to the points of R6) is not ready: as when there is none, the sheet
  // asks for a deck.
  const ready = d.decks[d.sel] && validDeck(state.game, d.decks[d.sel], byId);
  const power = deckPower(en.cards, byId), foeCats = catalystsOf(en);
  // The enemy's power in the top right corner, coloured by the same tiers as the decks.
  $('preBody').innerHTML = `<div class="grab"></div>${powerHTML(power, { big: true, label: t('pre.foePower', { n: power }) }).replace('dk-pw', 'dk-pw pre-pw')}
<div class="pre-step">${t('pre.step', { n: i + 1, max: BATTLES })}</div>
<h3>${enemyName(en)}</h3>
<p class="pre-fam">${t('enemy.' + en.id + '.family')}</p>
${foeCats.length ? cats.listHTML(foeCats, true) : ''}<div class="pre-pair">${ready ? deckCard(d, d.sel, { pick: false }) : noDeckCard()}${prizeCard(r, i === BOSS)}</div>
<div class="row"><button class="btn" data-act="close">${t('common.cancel')}</button>${ready ? `<button class="btn pri" data-act="go">${t('pre.go')}</button>` : `<button class="btn pri" data-act="deck">${t('pre.makeDeck')}</button>`}</div>`;
  if (!$('preDlg').open) $('preDlg').showModal();
  fitTitle();
  // The time left is updated every 30 s while the sheet is open (no need to be exact); when the day changes the pack is there again: the sheet is redrawn.
  clearInterval(tick);
  if (r === 'done') tick = setInterval(() => {
    if (rewardState(duel(), i, today()) !== 'done') return openPre(i);
    const el = $('preBody').querySelector('.pp-left');
    if (el) el.textContent = leftText();
  }, 30000);
}

/** No deck yet: in the deck's place a grey card of the same size that says so (the button beside makes one). */
const noDeckCard = () => `<div class="dk pre-prize off"><div class="dk-pick"><span class="dk-name">${t('pre.deck')}</span><span class="pp-body"><span class="pp-ic">${CARDS}</span><b>${t('pre.noDeckCard')}</b></span><span class="dk-use">&nbsp;</span></div></div>`;

/** The card beside the deck, the same size: the packs this battle gives, or that its reward is already taken. */
function prizeCard(r, boss) {
  const prize = r === 'first' || r === 'daily';
  // The boss's first win is also its pack of the day: it reads as daily, like every day after.
  const tag = boss && r === 'first' ? 'daily' : r;
  const icon = prize ? packHTML() : `<span class="pp-ic">${r === 'done' ? CLOCK : ICONS.owned}</span>`;
  const main = prize ? t('pre.prize.packs', { n: BATTLE_PACKS }) : r === 'done' ? leftText() : t('pre.prize.' + r);
  return `<div class="dk pre-prize ${prize ? 'on' : 'off'}"><div class="dk-pick"><span class="dk-name">${t('pre.prize')}</span><span class="pp-body">${icon}<b${r === 'done' ? ' class="pp-left"' : ''}>${main}</b></span><span class="dk-use">${r === 'none' ? '&nbsp;' : t('pre.prize.tag.' + tag)}</span></div></div>`;
}

function go() {
  const g = state.game, d = duel(), ids = d.decks[d.sel];
  if (!ids || !validDeck(g, ids, byId)) return;
  $('preDlg').close();
  // The first battle is the tutorial, until it has been played to the end once.
  const i = chosen;
  fight.start({ index: i, enemy: foe, deck: ids, cats: battleCatalysts(g), tutorial: i === 0 && !d.seen.learn, onAgain: () => openPre(i) });
}

export function init(cat, { goPacks }) {
  catalog = cat;
  byId = cardIndex(cat);
  fight.init(cat, { goPacks });
  pvp.init(cat, { deckCard, onClose: render });
  cats.init();
  $('duelMain').addEventListener('click', e => {
    if (e.target.closest('[data-pvp]')) return pvp.open();
    const sel = e.target.closest('[data-sel]');
    if (sel) return selectDeck(+sel.dataset.sel);
    const ed = e.target.closest('[data-edit]');
    if (ed) return openDeck(ed.dataset.edit === 'new' ? null : +ed.dataset.edit);
    const b = e.target.closest('[data-b]');
    if (b) openPre(+b.dataset.b);
  });
  $('duelIntroOk').addEventListener('click', () => $('duelIntroDlg').close());
  $('duelIntroDlg').addEventListener('close', () => {
    duelSeen('tab');
    if (!duel().decks.length) openDeck(null);
  });
  // The rules changed: "Gioca" opens the first battle (its sheet: with no deck, it asks for one), "Più tardi" only
  // closes; either way the message is not shown again, and the pack stays there.
  $('redoGo').addEventListener('click', () => { $('redoDlg').close(); openPre(0); });
  $('redoLater').addEventListener('click', () => $('redoDlg').close());
  $('redoDlg').addEventListener('close', () => duelSeen('redo'));
  $('deckIntroPts').textContent = t('deck.introPoints', { n: DECK_POINTS, max: RARITY_COST.at(-1) });
  $('deckIntroOk').addEventListener('click', () => $('deckIntroDlg').close());
  $('deckIntroDlg').addEventListener('close', () => duelSeen('deck'));
  // deck editor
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
  $('dkRen').addEventListener('pointerdown', e => { if (!$('dkName').hidden) e.preventDefault(); });
  $('dkRen').addEventListener('click', () => $('dkName').hidden ? renameStart() : renameEnd());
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
  $('preDlg').addEventListener('close', () => clearInterval(tick));
  $('deckDlg').addEventListener('close', () => { cardsIn.stop(); editing = null; $('dkName').hidden = true; $('dkTitle').hidden = false; });
  // before a battle
  $('preBody').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') $('preDlg').close();
    if (act === 'go') go();
    if (act === 'deck') { $('preDlg').close(); openDeck(null); }
  });
}
