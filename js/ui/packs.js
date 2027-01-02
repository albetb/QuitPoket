// Packs: the timer row on the tracker, and the Pacchetti tab where packs are opened.
import { state } from '../store.js';
import { $, fmtDur, buzz, esc } from '../util.js';
import { pending, toOpen, hoursToNext, progress as share } from '../packs.js';
import { MAX_PENDING, MAX_EXTRA, OPEN_MANY } from '../appsettings.js';
import { CARDS_PER_PACK, EPIC, LEGEND } from '../cards.js';
import { openPacks, onTimerJump } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, cardName, packHTML, packLabelOf, watchShine, ICONS } from './card.js';
import { deal, swap, gather, glowIn } from './reveal.js';
import { explode, hitOf, prepare, layerOver } from './burst.js';
import { volley, prepareVolley } from './volley.js';
import { logoDue } from './paint.js';
import { grab, still } from './drag.js';
import { aim, SUN } from './sun.js';
import { roll, stop } from './roll.js';
import { enlarge, drop, init as initZoom } from './zoom.js';

// The pack held rises less than the default (drag.js RISE): with 1.8 its shadow, larger than a card's, came off too far.
const PACK_RISE = 1.1;

let catalog = null;

// Opening state: null when idle, else the drawn cards (with `pack`: which of the packs opened together), how many
// packs, where we are and the card being turned (reveal.js).
let res = null, packs = 1, idx = 0, done = false, dealt = null;
// The last tap came from the keyboard (or a screen reader): the focus goes along with the cards.
let keyed = false;
// The pack waiting to be opened: the stage as last drawn (redrawn only when it changes, so the 30 s render does not
// restart its floating nor drop it from under the finger) and its drag (drag.js).
let idleHTML = null, packGrab = null;

/** What is written on the big pack: how many cards, and the name of the collection (card.js packLabelOf). */
const packLabel = () => packLabelOf(1, t('packs.band', { n: CARDS_PER_PACK }));
/** The big pack: its shadow on the ground, the pack floating over it. The grey one (none to open) stays still. */
const bigPackHTML = on => on
  ? `<button class="bigpack" id="bigPack" aria-label="${t('packs.open')}"><span class="pk-shade" aria-hidden="true"></span><span class="pk-float">${packHTML(packLabel())}</span></button>`
  : `<div class="bigpack empty"><span class="pk-shade" aria-hidden="true"></span><span class="pk-float" aria-hidden="true">${packHTML(packLabel())}</span></div>`;

const timerText = g => {
  const h = hoursToNext(g);
  // The time left already includes the penalty on this pack (never more than 12 h in all); the
  // penalty waiting for the next packs is never shown, so smoking more does not feel like a punishment.
  if (h === null) return { lbl: t('packs.paused'), num: t('packs.pausedOpen') };
  return { lbl: t('packs.next'), num: fmtDur(h) };
};
const progress = g => hoursToNext(g) === null ? 1 : share(g);

export function render() {
  const g = state.game;
  $('pkRow').hidden = !g;
  if (!g) {
    // Before the first settings are saved there is no game yet.
    $('pkBadge').hidden = true;
    busy(true);
    idleHTML = null;
    stage().classList.remove('locked');
    stage().innerHTML = `${bigPackHTML()}<div class="hint">${t('packs.noGame')}</div>`;
    return;
  }
  const n = toOpen(g), p = pending(g), x = g.extra || 0, tm = timerText(g);

  // Tracker row: grey pack when there is nothing to open, green when there is, number from 2 up.
  $('rowN').textContent = n;
  $('rowN').hidden = n < 2;
  $('rowPack').classList.toggle('empty', !n);
  // The time and the bars roll with the savings (roll.js): a cigarette takes them back in the same time.
  const h = hoursToNext(g);
  if (h === null) {
    stop('next');
    $('rowTxt').textContent = t('packs.pausedRow');
    $('pkTime').textContent = tm.num;
  } else {
    if (!$('rowTxt').querySelector('b')) $('rowTxt').innerHTML = `${tm.lbl} <b></b>`;
    else $('rowTxt').firstChild.textContent = `${tm.lbl} `;
    const b = $('rowTxt').querySelector('b');
    roll('next', h, v => { b.textContent = $('pkTime').textContent = fmtDur(v); }, fmtDur);
  }
  roll('bar', progress(g), v => { $('rowBar').style.width = $('pkBar').style.width = v * 100 + '%'; });

  // Tab badge
  $('pkBadge').hidden = !n;
  $('pkBadge').textContent = n;

  // Packs tab timer
  $('pkLbl').textContent = tm.lbl;
  // Timer packs as 4 squares (a box in games saved before the extra packs, which could hold more);
  // extra packs, when there are some, in a small box on the left of the squares.
  const xbox = x ? `<b class="xbox${x >= MAX_EXTRA ? ' max' : ''}" title="${t('packs.extra', { n: x })}">${x}</b>` : '';
  $('pkDots').innerHTML = p > MAX_PENDING
    ? `<span class="pk-row">${xbox}<b class="box">${p}</b></span><span>${t('packs.toOpenBox')}</span>`
    : `<span class="pk-row">${xbox}<span class="slots">${Array.from({ length: MAX_PENDING }, (_, i) => `<b class="${i < p ? 'on' : ''}"></b>`).join('')}</span></span><span>${t('packs.toOpen', { n })}</span>`;

  if (!res) showIdle();
}

function showJump(d) {
  const el = $('rowPen');
  el.textContent = d < 0 ? '+' + fmtDur(-d) : '−' + fmtDur(d);
  el.classList.toggle('gain', d > 0);
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  // Drop the class once the bubble has faded (animation: 1.8 s), or it would replay whenever
  // the tab is shown again.
  clearTimeout(jumpTimer);
  jumpTimer = setTimeout(() => el.classList.remove('go'), 1900);
}
let jumpTimer;

/* ---- the opening stage ---- */
const stage = () => $('stage');
const glow = c => glowIn($('view-pacchetti'))(c);
const busy = on => $('pkTimer').hidden = on;

function showIdle() {
  busy(false); glow();
  const n = toOpen(state.game);
  if (!catalog?.length) { idleHTML = null; stage().classList.remove('locked'); stage().innerHTML = `<div class="hint">${t('packs.noCards')}</div>`; return; }
  // Held or going home: left as it is; redrawn when it is back (onSettle).
  if (packGrab?.active()) return;
  // With OPEN_MANY packs or more, a button under the pack opens that many in a row (the pack gets smaller: .many).
  stage().classList.toggle('many', n >= OPEN_MANY);
  // None to open (the grey pack, at rest): on a screen too short for it, it rises over the timer card (.locked).
  stage().classList.toggle('locked', !n);
  const html = n
    ? `${bigPackHTML(true)}
<div class="hint pk-tap">${t('packs.tapOpen')}</div>${n >= OPEN_MANY ? `<button class="btn pk-many" data-act="many">${ICONS.hex}${t('packs.openMany', { n: OPEN_MANY })}</button>` : ''}`
    : `${bigPackHTML()}
<div class="hint"></div>`;
  if (html === idleHTML) return ready();
  idleHTML = html;
  stage().innerHTML = html;
  // Pressed and moved, the pack follows the finger and goes back when let go, without opening.
  const p = stage().querySelector('.bigpack');
  if (p) aim(p); // its shadow, from where it stands (sun.js)
  packGrab = p?.id ? grab(p, { tilt: p.querySelector('.pack'), shade: p.querySelector('.pk-shade'), sun: SUN.pack, rise: PACK_RISE, onSettle: () => { if (!res) showIdle(); } }) : null;
  ready();
}

/** The pictures of the pack's burst, and of the many it can be opened with, made ahead while it waits (nothing if they are
 *  ready or the tab is hidden: route() calls it when it opens). */
export function ready() {
  const p = stage().querySelector('#bigPack .pack'), label = packLabel();
  if (!p || still() || logoDue(label, ready)) return; // without its logo the pack would blow up with another name on
  prepare(p, label);
  // The timer card goes away when they are opened: the stage grows as much, upward.
  if (stage().querySelector('.pk-many')) prepareVolley($('bigPack'), OPEN_MANY, label, stage().getBoundingClientRect().top - $('pkTimer').getBoundingClientRect().top);
}

/** Open `count` packs (each one by itself, with its own guarantees: actions.openPacks) and start dealing the cards.
 *  `hit`: where the pack was touched (burst.js hitOf), where it breaks from. */
function unpack(count = 1, hit = null) {
  idleHTML = null;
  stage().classList.remove('locked');
  res = [];                       // opening: keep render() from redrawing the stage while saving
  res = openPacks(catalog, count).flatMap((r, p) => r.map(c => ({ ...c, pack: p })));
  if (!res.length) { res = null; return showIdle(); }
  packs = res.at(-1).pack + 1; idx = 0; done = false;
  navHidden();
  const label = packLabel(), first = r => showCard('burst', r);
  // Nor is there anything to blow up on a screen so low (a phone on its side) that the pack has no room.
  if (still() || !stage().querySelector('.pack').offsetWidth) { busy(true); buzz(40); return showCard(); }
  // The timer card goes away, so the pack's place changes: it goes there while it charges.
  const p = $('bigPack'), y = p.offsetTop - stage().scrollTop + stage().offsetTop;
  busy(true);
  p.disabled = true;
  stage().querySelector('.pk-tap').style.visibility = 'hidden';
  const many = stage().querySelector('.pk-many');
  if (many) many.style.visibility = 'hidden';
  const dy = y - (p.offsetTop - stage().scrollTop + stage().offsetTop);
  if (packs === 1) explode(p, label, first, { at: hit, dy });
  else volley(p, packs, label, first, { dy });
}

/** The card at `idx`, face down, those after it in its own pack in a pile under it. `at`: for the first one, where the pack was. */
function showCard(from = 'pile', at = null) {
  stage().classList.remove('many');
  const r = res[idx], i = idx - res.findIndex(c => c.pack === r.pack), n = res.filter(c => c.pack === r.pack).length;
  const step = packs > 1 ? t('packs.stepMany', { p: r.pack + 1, np: packs, i: i + 1, n }) : t('packs.step', { i: i + 1, n });
  // The first of the next pack: under the card before it there was no pile left, so it comes up with its own.
  if (from === 'pile' && !i) from = 'below';
  dealt = deal(stage(), r.card, { step, glow, from, at, rest: n - 1 - i });
  if (keyed) stage().querySelector('[data-deal]').focus({ preventScroll: true });
  if (packs > 1 && idx === res.length - 1 && !still()) setTimeout(rowAhead, 800);
}
/** The last card of many packs is waiting: a row of the summary is drawn a first time, unseen, for a moment. That first time (cards
 *  this small, the only ones in the game) left a hole of some 80 ms just as the rows came in. */
function rowAhead() {
  if (!opening()) return;
  const r = stage().getBoundingClientRect(), once = layerOver({ left: r.left + 16, top: r.top, width: r.width - 32, height: 0 }, document.body, 'wait');
  once.innerHTML = `<div class="summary five">${res.slice(0, CARDS_PER_PACK).map(tile).join('')}</div>`;
  setTimeout(() => once.remove(), 400);
}

/** A tap, anywhere on the screen: turn the card, or (already turned) go to the next one or the summary. */
function tapCard() {
  const r = res[idx];
  const turned = dealt.tap({
    tag: r.isNew ? ['new', t('reveal.new')] : ['dup', t('reveal.dup', { dust: r.dust })],
    hint: t(idx < res.length - 1 ? 'packs.tapNext' : 'packs.tapSummary'),
    label: t('packs.nextCard'),
  });
  if (turned) return;
  idx++;
  if (idx < res.length) showCard(); else summary();
}

/* Holding the finger down, anywhere, deals the cards by itself, as fast as they can turn, up to the summary (which needs another
   tap). The tap that ends the hold is not a tap. */
const HOLD_MS = 350, HOLD_FLIP = 120, HOLD_NEXT = 320, HOLD_EPIC = 1000, HOLD_LEGEND = 1800; // an Epic or a Legendary stays, to be looked at
let holdT = null, held = false, swallow = 0, legend = false, rested = -1;
/* How long a turned card stays, by rarity (so the other versions of Epics and Legendaries stay too). */
const restFor = card => card.rarity === LEGEND ? HOLD_LEGEND : card.rarity === EPIC ? HOLD_EPIC : 0;
function holdTick() {
  if (!res || done || !dealt) return stopHold();
  const st = dealt.state();
  if (st === 'charging') { legend = true; holdT = setTimeout(holdTick, 100); return; }
  if (legend) { legend = false; rested = idx; holdT = setTimeout(holdTick, HOLD_LEGEND); return; }
  const rest = st !== 'down' && rested !== idx ? restFor(res[idx].card) : 0; // once per card, after it has turned
  if (rest) { rested = idx; holdT = setTimeout(holdTick, rest); return; }
  tapCard();
  holdT = setTimeout(holdTick, st === 'down' ? HOLD_NEXT : HOLD_FLIP);
}
function stopHold() { clearTimeout(holdT); holdT = null; legend = false; rested = -1; }

// Only the front: a summary's cards do not turn. Tapped, a card is looked at large (zoom.js).
function tile(r) {
  return `<button class="tile" data-r="${res.indexOf(r)}" aria-label="${esc(cardName(r.card))}${r.isNew ? `, ${t('reveal.newBadge')}` : ''}">${r.isNew ? `<span class="new-dot">${t('reveal.newBadge')}</span>` : ''}${cardHTML(r.card, { mode: 'flat' })}</button>`;
}
/** A card of the summary still on its way to its place (alone, or with its row) cannot be taken. */
const coming = el => el.classList.contains('homing') || [el, el.closest('.sum-pack')].some(e => e?.getAnimations().length);

function summary() {
  done = true; glow(); navHidden();
  const n = toOpen(state.game);
  const news = res.filter(r => r.isNew).length, dust = res.reduce((s, r) => s + r.dust, 0);
  // Many packs: one row per pack, scrolling (the buttons stay below). Its cards come after (dealRows).
  const body = packs === 1 ? `<div class="summary">${res.map(tile).join('')}</div>`
    : `<div class="sum-many">${Array.from({ length: packs }, (_, p) => {
      const mine = res.filter(r => r.pack === p), k = mine.filter(r => r.isNew).length;
      return `<section class="sum-pack wait"><h3>${t('packs.sumPack', { p: p + 1 })}${k ? `<span>${t('packs.sumNew', { n: k })}</span>` : ''}</h3><div class="summary five">${mine.map(() => '<div class="tile"></div>').join('')}</div></section>`;
    }).join('')}</div>`;
  // One pack: its cards fly to their places. The buttons come where the finger has just been going on: not at once.
  settledAt = Date.now() + BUTTONS_MS;
  (packs === 1 ? gather : swap)(stage(), `<div class="step">${news ? t('packs.sumNew', { n: news }) : t('packs.sumNone')}${dust ? ' · ' + t('packs.sumDust', { dust }) : ''}</div>
${body}
<div class="row"><button class="btn" data-act="album">${t('tab.album')}</button>${n ? `<button class="btn pri" data-act="again">${t('packs.again', { n })}</button>` : `<button class="btn pri" data-act="close">${t('packs.done')}</button>`}</div>`);
  if (packs > 1) dealRows(stage().querySelector('.sum-many'), Array.from({ length: packs }, (_, p) => res.filter(r => r.pack === p)));
  if (keyed) stage().querySelector('.row .pri').focus({ preventScroll: true });
}
const ROW_MS = 70, ROW_IN = 460;
/**
 * The rows of the summary of many packs, empty at first (.wait), get their cards (`cards`: of each) one at a time: all of them
 * at once held up the frames of the tap. Those in sight come in from the left, one after the other (the one of which only the
 * top edge is seen just fades in); the rest, below, are there when that is over, or as soon as the list scrolls.
 */
function dealRows(list, cards) {
  const rows = [...list.children], sight = rows.map(r => (list.offsetTop + list.clientHeight - r.offsetTop) / r.offsetHeight), seen = sight.filter(v => v > 0).length;
  let i = 0;
  const fill = () => {
    rows[i].lastElementChild.innerHTML = cards[i].map(tile).join('');
    rows[i++].classList.remove('wait');
  };
  const all = () => { while (i < rows.length) fill(); watchShine(list); };
  if (still()) return all();
  const next = () => {
    if (!list.isConnected || i >= rows.length) return;
    fill();
    const row = rows[i - 1], part = sight[i - 1];
    if (part > .4) watchShine(row); // the others when the list scrolls
    if (part > .4) row.animate([
      { transform: 'translateX(calc(-100% - 30px)) rotate(-4deg)', easing: 'cubic-bezier(.16,.72,.32,1)' },
      { transform: 'translateX(5px) rotate(.4deg)', offset: .72, easing: 'ease-in-out' }, { transform: 'none' },
    ], { duration: ROW_IN });
    else if (part > 0) row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    setTimeout(next, i === seen ? ROW_IN : ROW_MS);
  };
  next();
  list.addEventListener('scroll', all, { once: true });
}
const BUTTONS_MS = 450;
let settledAt = 0;

function finish() { drop(); stopHold(); keyed = false; res = null; dealt?.cancel(); dealt = null; navHidden(); render(); }

/* While a pack is being opened the bottom navigation is hidden, so the user cannot change tab mid-reveal; the info
   button fades out for the whole opening, summary included, and comes back with the idle pack. */
const navHidden = () => {
  document.body.classList.toggle('opening', opening());
  document.body.classList.toggle('unpacking', !!res);
  $('pkAll').hidden = !opening();
};

export function init(cat, { goAlbum }) {
  catalog = cat;
  onTimerJump(showJump);
  initZoom();
  // While a pack is being opened the whole screen is the card: a tap anywhere goes on, a finger held anywhere deals the
  // cards by itself. Only the summary has buttons, and there only they and its cards count.
  document.addEventListener('click', e => {
    if (Date.now() < swallow || e.target.closest?.('dialog')) return;
    const act = stage().contains(e.target) ? e.target.closest('[data-act]')?.dataset.act : null, key = e.detail === 0;
    if (act === 'many') { keyed = key; return unpack(OPEN_MANY); }
    if (act) {
      if (Date.now() < settledAt) return;
      finish();
      if (act === 'album') goAlbum(); else if (key) stage().querySelector('#bigPack')?.focus({ preventScroll: true });
      return;
    }
    const el = done && e.target.closest?.('#stage .summary .tile[data-r]');
    if (el) { if (Date.now() >= settledAt && !coming(el)) enlarge(el, res[el.dataset.r].card, key); return; }
    const pack = e.target.closest?.('#bigPack');
    if (pack && !res) { keyed = key; return unpack(1, hitOf(e, pack.querySelector('.pack'))); }
    if (opening() && dealt) { keyed = key; tapCard(); }
  });
  document.addEventListener('pointerdown', e => {
    held = false;
    if (!e.isPrimary || e.button > 0 || !opening() || !dealt || e.target.closest?.('dialog')) return;
    stopHold();
    holdT = setTimeout(() => { held = true; holdTick(); }, HOLD_MS);
  });
  // The click that follows the release of a hold is dropped (only that one: a click the browser does not send then
  // must not swallow a later tap).
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => {
    if (holdT) stopHold();
    if (held) { held = false; swallow = Date.now() + 400; }
  });
  document.addEventListener('contextmenu', e => { if (res) e.preventDefault(); });
  // A key held down is one press: repeated, it would run through the cards and press the button that comes after them.
  document.addEventListener('keydown', e => { if (e.repeat && res && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
}

/** A pack is being opened (cards still to reveal): no pop-up should cover it. */
export const opening = () => !!res && !done;

/** Leaving the tab after the summary resets the stage; mid-reveal it is kept. */
export function leave() { if (res && done) finish(); }
