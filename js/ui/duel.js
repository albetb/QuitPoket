// Sfida tab: the decks, the list of battles with their packs, the deck editor and the sheet before a battle.
// The battle itself is in fight.js. Rules in docs/modalita-sfida.md.
import { state } from '../store.js';
import { $, key, esc, nextMidnight, HOUR } from '../util.js';
import { RARITIES } from '../cards.js';
import { DECK_SIZE, MAX_DECKS, BATTLE_PACKS } from '../appsettings.js';
import { ownedIds, validDeck, rewardState } from '../duel.js';
import { BATTLES, BOSS, enemyOf } from '../enemies.js';
import { duel, saveDeck, deleteDeck, selectDeck, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS } from './card.js';
import * as fight from './fight.js';

let catalog = [], byId = () => null, html = '';

const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const LOCK = svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const EDIT = svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>');
const PLUS = svg('<path d="M12 5v14M5 12h14"/>');

const enemyName = en => t('enemy.' + en.id);
const today = () => key(Date.now());
const canPlay = g => ownedIds(g).length >= DECK_SIZE;

/** Ten diamonds in the colours of the deck's rarities, rarest first. */
const gems = ids => ids.map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity)
  .map(c => `<i style="background:${RARITIES[c.rarity].color}"></i>`).join('');

function decksHTML(d) {
  const list = d.decks.map((ids, i) => {
    const name = t('duel.deckN', { n: i + 1 }), on = i === d.sel;
    return `<div class="dk${on ? ' on' : ''}"><button class="dk-pick" data-sel="${i}" aria-pressed="${on}"><span class="dk-name">${name}</span><span class="dk-gems">${gems(ids)}</span><span class="dk-use">${on ? t('duel.inUse') : '&nbsp;'}</span></button><button class="dk-edit" data-edit="${i}" aria-label="${t('duel.edit', { name })}">${EDIT}</button></div>`;
  });
  if (d.decks.length < MAX_DECKS) {
    list.push(d.decks.length
      ? `<button class="dk dk-new" data-edit="new">${PLUS}<span>${t('duel.newDeck')}</span></button>`
      : `<button class="btn pri dk-first" data-edit="new">${t('duel.firstDeck')}</button>`);
  }
  return `<section class="duel-decks soft"><h2>${t('duel.decks')}</h2>${d.decks.length ? `<small>${t('duel.decksHint')}</small>` : ''}<div class="dk-list">${list.join('')}</div></section>`;
}

/** The mark on the right of a battle: pack still to win, done, locked, or today's boss pack already taken. */
function markHTML(r) {
  if (r === 'locked') return `<span class="bt-mark lock" title="${t('duel.locked')}">${LOCK}</span>`;
  if (r === 'first' || r === 'daily') return `<span class="bt-mark pk" title="${t('duel.reward', { n: BATTLE_PACKS })}">${packHTML()}</span>`;
  if (r === 'none') return `<span class="bt-mark ok" title="${t('duel.won')}">${ICONS.owned}</span>`;
  // 'done': grey pack, a ring filling up until midnight and the hours left (rounded up).
  const now = Date.now(), end = nextMidnight(now), h = Math.ceil((end - now) / HOUR);
  const elapsed = 1 - (end - now) / (24 * HOUR);
  return `<span class="bt-mark wait" style="--p:${elapsed.toFixed(3)}" title="${t('duel.nextPack', { n: h })}">${packHTML()}<b>${t('duel.hours', { h })}</b></span>`;
}

function battlesHTML(d) {
  const day = today();
  const rows = Array.from({ length: BATTLES }, (_, i) => {
    const en = enemyOf(i, day), r = rewardState(d, i, day), boss = i === BOSS;
    const sub = boss ? t('duel.bossToday') : t('enemy.' + en.id + '.family');
    return `<button class="bt${boss ? ' boss' : ''}${r === 'locked' ? ' locked' : ''}" data-b="${i}"${r === 'locked' ? ' aria-disabled="true"' : ''}>
<span class="bt-n">${i + 1}</span><span class="bt-t"><b>${enemyName(en)}</b><small>${sub}</small></span>${markHTML(r)}</button>`;
  });
  return `<h2 class="duel-h">${t('duel.battles')}</h2><div class="bt-list">${rows.join('')}</div>
<button class="btn pvp" disabled><span>${t('duel.pvp')}</span><small>${t('duel.soon')}</small></button>`;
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
  const out = canPlay(g)
    ? decksHTML(d) + battlesHTML(d)
    : `<section class="soft duel-need"><p>${t('duel.needCards', { need: DECK_SIZE, n: ownedIds(g).length })}</p></section>` + battlesHTML(d);
  // Redrawn every 30 s (the boss timer): only touch the page when something changed.
  if (out !== html) $('duelMain').innerHTML = html = out;
}

/** The tab was opened: the first time, explain it. */
export function enter() {
  const g = state.game;
  if (!g || duel().seen.tab || $('duelIntroDlg').open) return;
  $('duelIntroOk').textContent = t(canPlay(g) && !duel().decks.length ? 'duel.introMake' : 'duel.introOk');
  $('duelIntroDlg').showModal();
}

/* ---- deck editor ---- */
let editing = null, pick = new Set();

function openDeck(i) {
  const g = state.game, d = duel();
  editing = i;
  pick = new Set(i === null ? [] : d.decks[i]);
  $('dkTitle').textContent = t('deck.title', { n: (i === null ? d.decks.length : i) + 1 });
  $('dkDel').hidden = i === null;
  // Owned cards, rarest and strongest first.
  const cards = ownedIds(g).map(byId).filter(Boolean).sort((a, b) => b.rarity - a.rarity || b.score - a.score || a.id - b.id);
  $('dkGrid').innerHTML = cards.map(c => `<button class="tile" data-id="${c.id}" aria-pressed="${pick.has(c.id)}" aria-label="${esc(c.name)}">${cardHTML(c, catalog.length)}<span class="dk-check">${ICONS.owned}</span></button>`).join('');
  deckState();
  $('deckDlg').showModal();
  $('dkGrid').scrollTop = 0;
  if (!d.seen.deck) $('deckIntroDlg').showModal();
}

function deckState() {
  const full = pick.size >= DECK_SIZE;
  $('dkCount').textContent = t('deck.count', { n: pick.size, max: DECK_SIZE });
  $('dkCount').classList.toggle('full', full);
  $('dkGrid').classList.toggle('full', full);
  $('dkHint').textContent = t(full ? 'deck.full' : 'deck.hint');
  $('dkSave').disabled = !validDeck(state.game, [...pick]);
}

function toggleCard(b) {
  const id = +b.dataset.id;
  if (pick.has(id)) pick.delete(id);
  else if (pick.size < DECK_SIZE) pick.add(id);
  else return;
  b.setAttribute('aria-pressed', pick.has(id));
  deckState();
}

/* ---- the sheet before a battle ---- */
let chosen = -1;

function openPre(i) {
  const d = duel(), day = today(), en = enemyOf(i, day), r = rewardState(d, i, day);
  if (r === 'locked') return;
  chosen = i;
  const reward = r === 'first' || r === 'daily' ? t('pre.reward.' + r, { n: BATTLE_PACKS }) : t('pre.reward.' + r);
  const decks = d.decks.length > 1
    ? `<label>${t('pre.deck')}</label><div class="seg pre-decks" style="grid-template-columns:repeat(${d.decks.length},minmax(0,1fr))">${d.decks.map((_, k) => `<button type="button" data-deck="${k}" aria-pressed="${k === d.sel}">${k + 1}</button>`).join('')}</div>`
    : '';
  const ready = canPlay(state.game) && d.decks.length;
  $('preBody').innerHTML = `<div class="grab"></div>
<div class="pre-step">${t('pre.step', { n: i + 1, max: BATTLES })}</div>
<h3>${enemyName(en)}</h3>
<p class="pre-fam">${t('enemy.' + en.id + '.family')}</p>
${i === BOSS ? `<p class="pre-boss">${t('pre.boss', { name: enemyName(en) })}</p>` : ''}
<div class="pre-reward ${r}">${r === 'first' || r === 'daily' ? packHTML() : ''}<span>${reward}</span></div>
${ready ? decks : `<p class="pre-boss">${t(canPlay(state.game) ? 'pre.noDeck' : 'duel.needCards', { need: DECK_SIZE, n: ownedIds(state.game).length })}</p>`}
<div class="row"><button class="btn" data-act="close">${t('common.cancel')}</button>${ready ? `<button class="btn pri" data-act="go">${t('pre.go')}</button>` : canPlay(state.game) ? `<button class="btn pri" data-act="deck">${t('duel.firstDeck')}</button>` : ''}</div>`;
  $('preDlg').showModal();
}

function go() {
  const g = state.game, d = duel(), ids = d.decks[d.sel];
  if (!ids || !validDeck(g, ids)) return;
  $('preDlg').close();
  const i = chosen, en = enemyOf(i, today());
  fight.start({ index: i, enemy: en, deck: ids, tutorial: !d.seen.tutorial, onAgain: () => openPre(i), onDeck: () => openDeck(d.sel) });
}

export function init(cat, { goPacks }) {
  catalog = cat;
  const m = new Map(cat.map(c => [c.id, c]));
  byId = id => m.get(id);
  fight.init(cat, { goPacks });
  $('duelMain').addEventListener('click', e => {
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
    if (canPlay(state.game) && !duel().decks.length) openDeck(null);
  });
  $('deckIntroOk').addEventListener('click', () => $('deckIntroDlg').close());
  $('deckIntroDlg').addEventListener('close', () => duelSeen('deck'));
  $('dkGrid').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) toggleCard(b); });
  $('dkCancel').addEventListener('click', () => $('deckDlg').close());
  $('dkSave').addEventListener('click', () => { if (saveDeck(editing, [...pick]) >= 0) $('deckDlg').close(); });
  $('dkDel').addEventListener('click', () => { if (editing !== null) deleteDeck(editing); $('deckDlg').close(); });
  $('deckDlg').addEventListener('close', () => { editing = null; $('dkGrid').innerHTML = ''; });
  $('preBody').addEventListener('click', e => {
    const k = e.target.closest('[data-deck]');
    if (k) {
      selectDeck(+k.dataset.deck);
      for (const b of $('preBody').querySelectorAll('[data-deck]')) b.setAttribute('aria-pressed', b === k);
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') $('preDlg').close();
    if (act === 'go') go();
    if (act === 'deck') { $('preDlg').close(); openDeck(null); }
  });
}

