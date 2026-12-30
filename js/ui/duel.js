// Sfida tab: the decks, the list of battles with their packs, the deck editor and the sheet before a battle.
// The battle itself is in fight.js. Rules in docs/modalita-sfida.md.
import { state } from '../store.js';
import { $, key, esc, nextMidnight, startOfDay, HOUR, leftUnit } from '../util.js';
import { RARITIES } from '../cards.js';
import { DECK_SIZE, MAX_DECKS, BATTLE_PACKS, DECK_NAME_MAX } from '../appsettings.js';
import { ownedIds, validDeck, rewardState, cleanName, battleDeck, deckPower, powerTier } from '../duel.js';
import { BATTLES, BOSS, enemyOf } from '../enemies.js';
import { duel, saveDeck, deleteDeck, selectDeck, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS, watchShine, rarGem } from './card.js';
import { filterBar, showTiles } from './filters.js';
import * as fight from './fight.js';
import * as pvp from './pvp.js';
import { shadeGrid } from './sun.js';

let catalog = [], byId = () => null, html = '';

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LOCK = svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>');
const PLUS = svg('<path d="M12 5v14M5 12h14"/>');
const CARDS = svg('<rect x="3.6" y="5.5" width="10" height="14" rx="2.2" transform="rotate(-12 8.6 12.5)"/><rect x="10.4" y="5" width="10" height="14" rx="2.2" transform="rotate(8 15.4 12)"/>');
const CLOCK = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>');

const enemyName = en => t('enemy.' + en.id);
const today = () => key(Date.now());
const canPlay = g => ownedIds(g).length >= DECK_SIZE;

/** The Sfida tab stays disabled until the collection has DECK_SIZE different cards. */
export const locked = () => !state.game || !canPlay(state.game);
/** A deck's name: the one given, else "Mazzo N". */
const deckName = (d, i) => d.names[i] || t('duel.deckN', { n: i + 1 });

/** Eight diamonds (a star for the Legendary) in the colours of the deck's rarities, rarest first (four a row). */
const gems = ids => ids.map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity)
  .map(c => rarGem(c.rarity)).join('');

/** The deck's power in a small hexagon with rounded corners, in the colour of its tier (powerTier), the same in the
 *  deck editor, larger; three digits
 *  (the most is 106, the 8 strongest cards) a little smaller, to keep their room from the sides. */
const HEX = '<svg viewBox="0 0 26 30" aria-hidden="true"><path d="M11.3 2.08A3.4 3.4 0 0 1 14.7 2.08L23.34 7.07A3.4 3.4 0 0 1 25.04 10.01L25.04 19.99A3.4 3.4 0 0 1 23.34 22.93L14.7 27.92A3.4 3.4 0 0 1 11.3 27.92L2.66 22.93A3.4 3.4 0 0 1 0.96 19.99L0.96 10.01A3.4 3.4 0 0 1 2.66 7.07Z"/></svg>';
const powerHTML = (n, { big = false, label = t('deck.power', { n }) } = {}) => `<span class="dk-pw${big ? ' big' : ''}${n > 99 ? ' w3' : ''}" style="--rc:${RARITIES[powerTier(n)].color}" role="img" aria-label="${label}" title="${label}">${HEX}<b>${n}</b></span>`;

/** The small card of deck i: its name, its power beside its rarities, and "in use". In the tab it selects the deck (and has the edit
 *  button); in the sheet before a battle it is only shown; on the QR screen it selects, without the edit button. */
function deckCard(d, i, { pick = true, edit = true } = {}) {
  const name = esc(deckName(d, i)), on = i === d.sel;
  const inner = `<span class="dk-name">${name}</span><span class="dk-row">${powerHTML(deckPower(d.decks[i], byId))}<span class="dk-gems">${gems(d.decks[i])}</span></span><span class="dk-use">${on ? t('duel.inUse') : '&nbsp;'}</span>`;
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
  const btn = (small, { on = false, lock = false } = {}) => `<button class="btn pvp${lock ? ' locked' : ''}"${on ? ' data-pvp' : ' disabled'}><span>${lock ? LOCK : ''}${t('duel.pvp')}</span><small>${small}</small></button>`;
  if (!d.won) return btn(t('duel.pvpLocked'), { lock: true });
  if (pvp.saved()) return btn(t('duel.pvpResume'), { on: true });
  if (!battleDeck(state.game)) return btn(t('duel.pvpNoDeck'));
  return btn(t('duel.pvpHint'), { on: true });
}

/** The mark on the right of a battle: pack still to win, done, locked, or today's boss pack already taken. */
function markHTML(r) {
  if (r === 'locked') return `<span class="bt-mark lock" title="${t('duel.locked')}">${LOCK}</span>`;
  if (r === 'first' || r === 'daily') return `<span class="bt-mark pk" title="${t('duel.reward', { n: BATTLE_PACKS })}">${packHTML()}</span>`;
  if (r === 'none') return `<span class="bt-mark ok" title="${t('duel.won')}">${ICONS.owned}</span>`;
  // 'done': grey pack and a ring filling up until midnight; the hours left (rounded up) are in the title.
  // The day's real length: 23 or 25 hours on the days the clocks change.
  const now = Date.now(), end = nextMidnight(now), h = Math.ceil((end - now) / HOUR);
  const elapsed = 1 - (end - now) / (end - startOfDay(now));
  // The ring is an SVG stroke, so its ends are rounded (pathLength 100: the dash is the percentage).
  const ring = `<svg class="ring" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21"/><circle class="on" cx="23" cy="23" r="21" pathLength="100" stroke-dasharray="${(elapsed * 100).toFixed(1)} 100"/></svg>`;
  return `<span class="bt-mark wait" title="${t('duel.nextPack', { n: h })}">${ring}${packHTML()}</span>`;
}

function battlesHTML(d) {
  const day = today();
  const row = i => {
    const en = enemyOf(i, day), r = rewardState(d, i, day), boss = i === BOSS;
    const sub = boss ? t('duel.bossToday') : t('enemy.' + en.id + '.family');
    return `<button class="bt${boss ? ' boss' : ''}${r === 'locked' ? ' locked' : ''}" data-b="${i}"${r === 'locked' ? ' aria-disabled="true"' : ''}>
<span class="bt-n"><span>${i + 1}</span></span><span class="bt-t"><b>${enemyName(en)}</b><small>${sub}</small></span>${markHTML(r)}</button>`;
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
// The deck being edited: its index (null = new), the cards picked, its name ('' = the default) and the filters
// (filters.js, as in the collection; the tick, "Nel mazzo", keeps the picked cards).
let editing = null, pick = new Set(), wname = '', gridKey = '', bar = null;
// When the editor opened: the second tap of a quick double tap on "Nuovo mazzo" lands on the card under it.
let openedAt = 0;
const SETTLE = 400; // ms after opening in which a tap on a card is not taken

// The grid opens with a tile for every card, so it scrolls to the end at once, but only the first ones have their card
// (those on the screen and a row or so more). The others wait empty (.wait, duel.css) and get theirs once the editor
// has faded in, or as soon as the grid is scrolled or filtered, two rows at a frame, from the row being looked at:
// laying out all the cards at once held the opening back, also with the cards already made.
const FIRST = 15, STEP = 6; // cards, in whole rows of three
const FILL_AFTER = 300;     // ms from the opening: the fade (packs.css fadein) and a little more
let fillTimer = 0, fillFrame = 0;

const allTiles = () => [...$('dkGrid').querySelectorAll(':scope>.tile')];

/** Show the cards of these tiles (made the first time, then only hidden by .wait). */
function fillTiles(list) {
  for (const b of list) {
    if (!b.firstChild) b.innerHTML = `${cardHTML(byId(+b.dataset.id), { mode: 'flat' })}<span class="dk-check">${ICONS.owned}</span>`;
    b.classList.remove('wait');
  }
  watchShine($('dkGrid'));
  shade();
}

/** The next n waiting tiles: from the first row on the screen down, then those above it, then the filtered out. */
function nextTiles(n) {
  const grid = $('dkGrid'), all = allTiles(), seen = all.filter(b => !b.hidden);
  const row = Math.max(0, Math.floor(grid.scrollTop / grid.scrollHeight * Math.ceil(seen.length / 3)));
  return [...seen.slice(row * 3), ...seen.slice(0, row * 3).reverse(), ...all.filter(b => b.hidden)]
    .filter(b => b.classList.contains('wait')).slice(0, n);
}

function fillStep() {
  const next = nextTiles(STEP);
  fillFrame = 0;
  if (!next.length) return;
  fillTiles(next);
  fillFrame = requestAnimationFrame(fillStep);
}
/** Start now, without waiting for the end of the fade (the grid was scrolled or filtered). */
function fillNow() {
  if (!fillTimer) return;
  clearTimeout(fillTimer);
  fillTimer = 0;
  fillStep();
}
function stopFill() {
  clearTimeout(fillTimer);
  cancelAnimationFrame(fillFrame);
  fillTimer = fillFrame = 0;
}

function openDeck(i) {
  const g = state.game, d = duel();
  editing = i;
  pick = new Set(i === null ? [] : d.decks[i]);
  wname = i === null ? '' : d.names[i] || '';
  bar.reset();
  showName();
  $('dkDel').hidden = i === null;
  // Owned cards, rarest and strongest first. The tiles are made again only when they change.
  const owned = ownedIds(g), gk = owned.join();
  stopFill();
  if (gk !== gridKey) {
    gridKey = gk;
    const cards = owned.map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity || b.score - a.score || a.id - b.id);
    $('dkGrid').innerHTML = cards.map(c => `<button class="tile" data-id="${c.id}" aria-label="${esc(c.name)}"></button>`).join('');
  }
  const all = allTiles();
  all.forEach((b, k) => {
    b.setAttribute('aria-pressed', pick.has(+b.dataset.id));
    b.hidden = false;
    b.classList.remove('now', 'late'); // left by a filter (showTiles)
    b.classList.toggle('wait', k >= FIRST);
  });
  fillTiles(all.slice(0, FIRST));
  deckState();
  $('deckDlg').showModal();
  if (all.length > FIRST) fillTimer = setTimeout(fillNow, FILL_AFTER);
  openedAt = performance.now();
  $('dkGrid').scrollTop = 0;
  if (!d.seen.deck) $('deckIntroDlg').showModal();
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

/** Show only the cards the filters let through (the grid is not rebuilt: the picks stay). */
function filter() {
  showTiles($('dkGrid'), allTiles(), b => { const c = byId(+b.dataset.id); return bar.match(c, pick.has(c.id)); }, true);
  shade();
  fillNow();
}

/** The cards' shadows under the grid (sun.js): one under each card shown, not under a picked one (it is pressed
 *  down, in the accent's glow) nor under a tile still waiting for its card. */
const shade = () => shadeGrid($('dkGrid'), b => b.getAttribute('aria-pressed') !== 'true' && !b.classList.contains('wait'));

function deckState() {
  const full = pick.size >= DECK_SIZE;
  // As wide as the full count (an invisible copy in the same cell): the pill never changes size.
  $('dkCount').innerHTML = `<span aria-hidden="true">${t('deck.count', { n: DECK_SIZE, max: DECK_SIZE })}</span><span>${t('deck.count', { n: pick.size, max: DECK_SIZE })}</span>`;
  $('dkCount').classList.toggle('full', full);
  $('dkPower').innerHTML = powerHTML(deckPower([...pick], byId), { big: true });
  $('dkGrid').classList.toggle('full', full);
  $('dkSave').disabled = !validDeck(state.game, [...pick]);
}

/** A card tapped with the deck full: the count flashes. A flash already running is left to finish, so taps one after
 *  the other give a regular blink (B3). The class goes at the end, or it would restart when shown again. */
function bump() {
  const c = $('dkCount');
  if (c.getAnimations().some(a => a.animationName === 'dkBump')) return;
  c.classList.remove('bump');
  void c.offsetWidth; // ended, or cut by the editor closing: from the start
  c.classList.add('bump');
  c.onanimationend = () => c.classList.remove('bump');
}

function toggleCard(b) {
  const id = +b.dataset.id;
  if (pick.has(id)) pick.delete(id);
  else if (pick.size < DECK_SIZE) pick.add(id);
  else return bump();
  b.setAttribute('aria-pressed', pick.has(id));
  deckState();
  shade();
}

function askDelete() {
  if (editing === null) return;
  renameEnd(); // a name still being typed counts too
  $('dkDelTxt').textContent = t('deck.delText', { name: wname || deckName(duel(), editing) });
  $('dkDelDlg').showModal();
}

/* ---- the sheet before a battle ---- */
let chosen = -1, tick = 0;

/** Today's boss pack already taken: the time to midnight, only its largest unit ("5H", "59M"; at the end "1M"). */
const leftText = () => { const { n, u } = leftUnit(nextMidnight(Date.now()) - Date.now()); return t('pre.left.' + u, { n }); };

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
  const ready = d.decks[d.sel];
  const foe = deckPower(en.cards, byId);
  // The enemy's power in the top right corner, coloured by the same tiers as the decks.
  $('preBody').innerHTML = `<div class="grab"></div>${powerHTML(foe, { big: true, label: t('pre.foePower', { n: foe }) }).replace('dk-pw', 'dk-pw pre-pw')}
<div class="pre-step">${t('pre.step', { n: i + 1, max: BATTLES })}</div>
<h3>${enemyName(en)}</h3>
<p class="pre-fam">${t('enemy.' + en.id + '.family')}</p>
<div class="pre-pair">${ready ? deckCard(d, d.sel, { pick: false }) : noDeckCard()}${prizeCard(r, i === BOSS)}</div>
<div class="row"><button class="btn" data-act="close">${t('common.cancel')}</button>${ready ? `<button class="btn pri" data-act="go">${t('pre.go')}</button>` : `<button class="btn pri" data-act="deck">${t('pre.makeDeck')}</button>`}</div>`;
  if (!$('preDlg').open) $('preDlg').showModal();
  fitTitle();
  // The time left is updated every 30 s while the sheet is open (no need to be exact); after midnight the pack is there again: the sheet is redrawn.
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
  if (!ids || !validDeck(g, ids)) return;
  $('preDlg').close();
  // The first battle is the tutorial, until it has been played to the end once.
  const i = chosen, en = enemyOf(i, today());
  fight.start({ index: i, enemy: en, deck: ids, tutorial: i === 0 && !d.seen.learn, onAgain: () => openPre(i) });
}

export function init(cat, { goPacks }) {
  catalog = cat;
  const m = new Map(cat.map(c => [c.id, c]));
  byId = id => m.get(id);
  fight.init(cat, { goPacks });
  pvp.init(cat, { deckCard, onClose: render });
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
  $('deckIntroOk').addEventListener('click', () => $('deckIntroDlg').close());
  $('deckIntroDlg').addEventListener('close', () => duelSeen('deck'));
  // deck editor
  $('dkGrid').addEventListener('click', e => { if (performance.now() - openedAt < SETTLE) return; const b = e.target.closest('[data-id]:not(.wait)'); if (b) toggleCard(b); });
  $('dkGrid').addEventListener('scroll', () => { if ($('dkGrid').scrollTop > 0) fillNow(); }, { passive: true });
  bar = filterBar($('dkBar'), { tick: t('deck.inDeck'), change: filter });
  $('deckDlg').addEventListener('close', () => bar.close());
  // The pencil opens the name field; tapping it again (or Enter, or leaving the field) closes it.
  $('dkRen').addEventListener('pointerdown', e => { if (!$('dkName').hidden) e.preventDefault(); });
  $('dkRen').addEventListener('click', () => $('dkName').hidden ? renameStart() : renameEnd());
  $('dkName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); renameEnd(); } });
  $('dkName').addEventListener('blur', renameEnd);
  $('dkCancel').addEventListener('click', () => $('deckDlg').close());
  $('dkSave').addEventListener('click', () => { renameEnd(); if (saveDeck(editing, [...pick], wname) >= 0) $('deckDlg').close(); });
  $('dkDel').addEventListener('click', askDelete);
  $('dkDelNo').addEventListener('click', () => $('dkDelDlg').close());
  $('dkDelYes').addEventListener('click', () => {
    $('dkDelDlg').close();
    if (editing !== null) deleteDeck(editing);
    $('deckDlg').close();
  });
  $('preDlg').addEventListener('close', () => clearInterval(tick));
  $('deckDlg').addEventListener('close', () => { stopFill(); editing = null; $('dkName').hidden = true; $('dkTitle').hidden = false; });
  // before a battle
  $('preBody').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') $('preDlg').close();
    if (act === 'go') go();
    if (act === 'deck') { $('preDlg').close(); openDeck(null); }
  });
}
