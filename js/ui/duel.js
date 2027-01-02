// Sfida tab: the decks, the list of battles with their packs and the sheet before a battle. A deck's card and its editor
// are in deck.js, the battle itself in fight.js. Rules in docs/modalita-sfida.md.
import { state } from '../store.js';
import { $, dayOf, nextDayStart, HOUR, leftUnit } from '../util.js';
import { cardIndex } from '../cards.js';
import { DECK_SIZE, BATTLE_PACKS, RUN } from '../appsettings.js';
import { deckable, validDeck, rewardState, battleDeck, deckPower, battleCatalysts, deckCatalysts } from '../duel.js';
import { BATTLES, BOSS, enemyOf, catalystsOf } from '../enemies.js';
import { duel, selectDeck, duelSeen, runs } from '../actions.js';
import { t } from '../i18n.js';
import { packHTML, heldPackHTML, ICONS } from './card.js';
import { svg, plus } from './icons.js';
import * as deck from './deck.js';
import { makeMinis } from './minis.js';
import { whenCovered } from './sheet.js';
import { holdPacks } from './drag.js';
import { foeArt, foeSign, FRIENDS } from './foes.js';
import * as fight from './fight.js';
import * as pvp from './pvp.js';
import * as cats from './catalysts.js';
import * as run from './run.js';
import { SIGN } from './runart.js';

let catalog = [], byId = () => null, html = '', decksNow = '';

const LOCK = svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const CARDS = svg('<rect x="3.6" y="5.5" width="10" height="14" rx="2.2" transform="rotate(-12 8.6 12.5)"/><rect x="10.4" y="5" width="10" height="14" rx="2.2" transform="rotate(8 15.4 12)"/>');
const CLOCK = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>');

const enemyName = en => t('enemy.' + en.id);
const today = () => dayOf(Date.now());
const canPlay = g => deckable(g) >= DECK_SIZE;

/** The Sfida tab stays disabled until the collection has DECK_SIZE different cards. */
export const locked = () => !state.game || !canPlay(state.game);
/** "Sfida un amico", a slanted button of the cards' colour with its sign cut off behind: locked until the first battle is won (the reason inside the button),
 *  then ready, or resuming. small: a line under the name, only where there is something to do first. */
function pvpHTML(d) {
  const btn = (small, { on = false, lock = false } = {}) => `<button class="bt pvp${lock ? ' locked' : ''}"${on ? ' data-pvp' : ' disabled'}>
<span class="bt-in">${FRIENDS}</span><span class="bt-up"><span class="bt-t"><b>${t('duel.pvp')}</b>${small ? `<small>${small}</small>` : ''}</span>${lock ? `<span class="bt-mark lock">${LOCK}</span>` : ''}</span></button>`;
  if (!d.won) return btn(t('duel.pvpLocked'), { lock: true });
  if (pvp.saved()) return btn(t('duel.pvpResume'), { on: true });
  if (!battleDeck(state.game, byId)) return btn(t('duel.pvpNoDeck'));
  return btn('', { on: true });
}

/** The run (ui/run.js), a prototype: its button is there only for who has a deck named RUN.gate; locked as the one over it. */
function runHTML(d) {
  if (RUN.gate && !d.names.some((n, i) => d.decks[i] && String(n).trim().toLowerCase() === RUN.gate)) return '';
  const lock = !d.won, now = runs().now, small = lock ? t('run.locked') : now ? t('run.resume', { n: now.floor + 1, max: RUN.floors.length }) : t('run.try');
  return `<button class="bt pvp${lock ? ' locked' : ''}"${lock ? ' disabled' : ' data-run'}><span class="bt-in">${SIGN}</span><span class="bt-up"><span class="bt-t"><b>${t('run.name')}</b><small>${small}</small></span>${lock ? `<span class="bt-mark lock">${LOCK}</span>` : ''}</span></button>`;
}

/** The mark on the right of a battle: pack still to win, done, locked, or today's boss pack already taken. */
function markHTML(r) {
  if (r === 'locked') return `<span class="bt-mark lock" title="${t('duel.locked')}">${LOCK}</span>`;
  if (r === 'first' || r === 'daily') return `<span class="bt-mark pk" title="${t('duel.reward', { n: BATTLE_PACKS })}">${heldPackHTML()}</span>`;
  if (r === 'none') return `<span class="bt-mark ok" title="${t('duel.won')}">${ICONS.owned}</span>`;
  // 'done': the grey pack; the hours left (rounded up) are in the title.
  const now = Date.now(), h = Math.ceil((nextDayStart(now) - now) / HOUR);
  return `<span class="bt-mark wait" title="${t('duel.nextPack', { n: h })}">${packHTML()}</span>`;
}

function battlesHTML(d) {
  const day = today();
  // A banner with the opponent's sign behind its name. The hardest unlocked battle is the big one (.big): its pack is the next to win,
  // or it is the boss. The ones with no more packs are pale (.won).
  const top = Math.min(d.won, BOSS);
  const row = i => {
    const en = enemyOf(i, day), r = rewardState(d, i, day), lock = r === 'locked', boss = i === BOSS, big = i === top;
    const cls = [boss && 'boss', lock && 'locked', big && 'big', r === 'none' && 'won'].filter(Boolean).map(c => ' ' + c).join('');
    const prize = r === 'first' || r === 'daily';
    // The big boss has its sign large behind: not a second time in the place of the number.
    const num = boss ? (big ? '' : foeArt(en.id)) : i + 1;
    return `<button class="bt${cls}" data-b="${i}"${lock ? ' aria-disabled="true"' : ''}><span class="bt-in">${foeSign(en.id)}${big && prize ? '<i></i>' : ''}</span>
<span class="bt-up">${num ? `<span class="bt-n">${num}</span>` : ''}<span class="bt-t"><b>${enemyName(en)}</b>${big ? `<small>${t(boss ? 'duel.bossToday' : 'enemy.' + en.id + '.family')}</small>` : ''}</span>${markHTML(r)}</span></button>`;
  };
  // The hardest unlocked battle on top (in the end the boss, without scrolling), then the locked
  // ones, grey, from the next to unlock to the last.
  const all = Array.from({ length: BATTLES }, (_, i) => i);
  const open = all.filter(i => rewardState(d, i, day) !== 'locked').reverse();
  const locked = all.filter(i => rewardState(d, i, day) === 'locked');
  return `<h2 class="duel-h">${t('duel.battles')}</h2><div class="bt-list">${[...open, ...locked].map(row).join('')}</div>`;
}

let minis = null; // the chosen deck's tiny cards, to play with (minis.js)
/** The tab is opened: the tiny cards moved or turned the last time are as the deck has them, and its catalysts closed. */
export const fresh = () => { tidy(); readCats(false); };
const tidy = () => minis?.reset();
/** The same for a full-screen dialog that opens over the tab: the cards go back to their places once it covers them, not before its eyes. */
const freshUnder = () => { whenCovered(tidy); readCats(false); };

/** What the chosen deck's catalysts do, as in a battle (catalysts.js readIn): under the line with its name, over the rest. */
function readCats(on) {
  const pop = $('duelPop'), btn = $('duelMain').querySelector('[data-cats]');
  if (!pop || cats.isRead(pop) === on) return;
  btn?.setAttribute('aria-expanded', on);
  if (on) pop.style.height = `${btn.parentElement.getBoundingClientRect().bottom - pop.parentElement.getBoundingClientRect().top}px`;
  cats.readIn(pop, on ? deckCatalysts(state.game, duel().sel) : null);
}

export function render() {
  const g = state.game;
  if ($('view-sfida').hidden) return;
  if (!g || !catalog.length) {
    const msg = `<section class="soft duel-need"><p>${t(g ? 'packs.noCards' : 'packs.noGame')}</p></section>`;
    if (msg !== html) { $('duelMain').innerHTML = html = msg; decksNow = ''; }
    return;
  }
  const d = duel();
  // The tab is locked until there are enough cards for a deck (locked()): here there always are.
  // Redrawn every 30 s (the boss timer): only touch the page when something changed, and the decks apart from the rest: the hours left to the
  // next pack or a new day's boss must not put back the tiny cards turned over or moved (minis.js).
  const decks = `<h2 class="duel-h">${t('duel.decks')}</h2>${deck.pickerHTML(d)}`, rest = pvpHTML(d) + runHTML(d) + battlesHTML(d);
  if (!$('duelDecks')) $('duelMain').innerHTML = '<div class="dx-top"><div id="duelDecks"></div><div class="ft-pop" id="duelPop" hidden></div></div><div id="duelRest"></div>', html = decksNow = '';
  if (decks !== decksNow) $('duelDecks').innerHTML = decksNow = decks;
  if (rest === html) return;
  $('duelRest').innerHTML = html = rest;
  holdPacks($('duelRest'));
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
  // The enemy's sign inlaid in the top left corner, its power in the right one, coloured by the same tiers as the decks.
  $('preBody').innerHTML = `<div class="grab"></div><span class="pre-in${i === BOSS ? ' boss' : ''}">${foeSign(en.id)}</span>${deck.powerHTML(power, { big: true, label: t('pre.foePower', { n: power }) }).replace('dk-pw', 'dk-pw pre-pw')}
<div class="pre-step">${t('pre.step', { n: i + 1, max: BATTLES })}</div>
<h3>${enemyName(en)}</h3>
<p class="pre-fam">${t('enemy.' + en.id + '.family')}</p>
${foeCats.length ? cats.listHTML(foeCats, true) : ''}<div class="pre-pair">${prizeCard(r, i === BOSS)}${ready ? deck.deckCard(d, d.sel) : noDeckCard()}</div>
<div class="row"><button class="btn" data-act="close">${t('common.cancel')}</button>${ready ? `<button class="btn pri" data-act="go">${t('pre.go')}</button>` : `<button class="btn pri" data-act="deck">${t('pre.makeDeck')}</button>`}</div>`;
  if (!$('preDlg').open) $('preDlg').showModal();
  holdPacks($('preBody'));
  fitTitle();
  cats.fitBanners($('preBody'));
  // The time left is updated every 30 s while the sheet is open (no need to be exact); when the day changes the pack is there again: the sheet is redrawn.
  clearInterval(tick);
  if (r === 'done') tick = setInterval(() => {
    if (rewardState(duel(), i, today()) !== 'done') return openPre(i);
    const el = $('preBody').querySelector('.pp-left');
    if (el) el.textContent = leftText();
  }, 30000);
}

/** No deck yet: in the deck's place a grey card of the same size that says so (the button beside makes one). */
const noDeckCard = () => `<div class="dk pre-prize off"><span class="dk-name">${t('pre.deck')}</span><span class="pp-body"><span class="pp-ic">${CARDS}</span><b>${t('pre.noDeckCard')}</b></span></div>`;

/** The card beside the deck, the same size: the packs this battle gives, or that its reward is already taken. */
function prizeCard(r, boss) {
  const prize = r === 'first' || r === 'daily';
  // The boss's first win is also its pack of the day: it reads as daily, like every day after.
  const tag = boss && r === 'first' ? 'daily' : r;
  const icon = prize ? heldPackHTML() : `<span class="pp-ic">${r === 'done' ? CLOCK : ICONS.owned}</span>`;
  const main = prize ? t('pre.prize.packs', { n: BATTLE_PACKS }) : r === 'done' ? leftText() : t('pre.prize.' + r);
  return `<div class="dk pre-prize ${prize ? 'win' : 'off'}"><span class="dk-name">${t('pre.prize')}</span><span class="pp-body">${icon}<b${r === 'done' ? ' class="pp-left"' : ''}>${main}</b></span>${r === 'none' ? '' : `<span class="pp-tag">${t('pre.prize.tag.' + tag)}</span>`}</div>`;
}

function go() {
  const g = state.game, d = duel(), ids = d.decks[d.sel];
  if (!ids || !validDeck(g, ids, byId)) return;
  $('preDlg').close();
  freshUnder();
  // The first battle is the tutorial, until it has been played to the end once.
  const i = chosen;
  fight.start({ index: i, enemy: foe, deck: ids, cats: battleCatalysts(g), tutorial: i === 0 && !d.seen.learn, onAgain: () => openPre(i) });
}

function pickDeck(i) {
  if (i === duel().sel) return;
  selectDeck(i);
  deck.dealDeck($('duelMain'));
}

export function init(cat, { goPacks }) {
  catalog = cat;
  byId = cardIndex(cat);
  fight.init(cat, { goPacks });
  deck.init(cat);
  minis = makeMinis($('duelMain'), byId); // before the clicks below: it takes those on the tiny cards
  pvp.init(cat, { onClose: render });
  cats.init(cat);
  run.init(cat, { onClose: render });
  $('duelMain').addEventListener('click', e => {
    if (e.target.closest('[data-pvp]')) { freshUnder(); return pvp.open(); }
    if (e.target.closest('[data-run]')) { freshUnder(); return run.open(); }
    const sel = e.target.closest('[data-sel]');
    if (sel) return pickDeck(+sel.dataset.sel);
    if (e.target.closest('.ct-veil')) return readCats(false);
    if (e.target.closest('[data-cats]')) return readCats(!cats.isRead($('duelPop')));
    const ed = e.target.closest('[data-edit]');
    if (ed) freshUnder();
    if (ed) return deck.openDeck(ed.dataset.edit === 'new' ? null : +ed.dataset.edit);
    const b = e.target.closest('[data-b]');
    if (b) openPre(+b.dataset.b);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') readCats(false); });
  addEventListener('scroll', () => readCats(false), { passive: true }); // they are over the page: they do not follow it
  $('duelIntroOk').addEventListener('click', () => $('duelIntroDlg').close());
  $('duelIntroDlg').addEventListener('close', () => {
    duelSeen('tab');
    if (!duel().decks.length) deck.openDeck(null);
  });
  // The rules changed: "Gioca" opens the first battle (its sheet: with no deck, it asks for one), "Più tardi" only
  // closes; either way the message is not shown again, and the pack stays there.
  $('redoGo').addEventListener('click', () => { $('redoDlg').close(); openPre(0); });
  $('redoLater').addEventListener('click', () => $('redoDlg').close());
  $('redoDlg').addEventListener('close', () => duelSeen('redo'));
  $('preDlg').addEventListener('close', () => clearInterval(tick));
  // before a battle
  $('preBody').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') $('preDlg').close();
    if (act === 'go') go();
    if (act === 'deck') { $('preDlg').close(); deck.openDeck(null); }
  });
}
