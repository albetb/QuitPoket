// Packs: the timer row on the tracker, and the Pacchetti tab where packs are opened.
import { state } from '../store.js';
import { $, fmtDur, buzz } from '../util.js';
import { pending, toOpen, hoursToNext, progress as share } from '../packs.js';
import { MAX_PENDING, MAX_EXTRA, OPEN_MANY } from '../appsettings.js';
import { CARDS_PER_PACK } from '../cards.js';
import { openPacks, onTimerJump } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS } from './card.js';
import { deal, swap, glowIn } from './reveal.js';
import { explode, popper, prepare } from './burst.js';
import { grab, still } from './drag.js';
import { aim, SUN } from './sun.js';
import { roll, stop } from './roll.js';

// The pack held rises less than the default (drag.js RISE): with 1.8 its shadow, larger than a card's, came off too far.
const PACK_RISE = 1.1;

let catalog = null;

// Opening state: null when idle, else the drawn cards (with `pack`: which of the packs opened together), how many
// packs, where we are and the card being turned (reveal.js).
let res = null, packs = 1, idx = 0, done = false, dealt = null;
// The pack waiting to be opened: the stage as last drawn (redrawn only when it changes, so the 30 s render does not
// restart its floating nor drop it from under the finger) and its drag (drag.js).
let idleHTML = null, packGrab = null;

/** The big pack: its shadow on the ground, the pack floating over it. The grey one (none to open) stays still. */
const bigPackHTML = (label = '') => label
  ? `<button class="bigpack" id="bigPack" aria-label="${t('packs.open')}"><span class="pk-shade" aria-hidden="true"></span><span class="pk-float">${packHTML(label)}</span></button>`
  : `<div class="bigpack empty"><span class="pk-shade" aria-hidden="true"></span><span class="pk-float">${packHTML()}</span></div>`;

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
    ? `${bigPackHTML(t('packs.band', { n: CARDS_PER_PACK }))}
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

/** The pictures of the pack's burst, made ahead while it waits (nothing if they are ready or the tab is hidden:
 *  route() calls it when it opens). */
export function ready() {
  const p = stage().querySelector('#bigPack .pack');
  if (p && !still()) prepare(p, t('packs.band', { n: CARDS_PER_PACK }));
}

/** Open `count` packs (each one by itself, with its own guarantees: actions.openPacks) and start dealing the cards. */
function unpack(count = 1) {
  idleHTML = null;
  stage().classList.remove('locked');
  res = [];                       // opening: keep render() from redrawing the stage while saving
  res = openPacks(catalog, count).flatMap((r, p) => r.map(c => ({ ...c, pack: p })));
  if (!res.length) { res = null; return showIdle(); }
  packs = res.at(-1).pack + 1; idx = 0; done = false;
  navHidden();
  const label = t('packs.band', { n: CARDS_PER_PACK }), first = () => showCard('burst');
  if (still()) { busy(true); buzz(40); return showCard(); }
  if (packs === 1) {
    // The timer card goes away, so the pack's place changes: it goes there while it charges.
    const p = $('bigPack'), y = p.offsetTop - stage().scrollTop + stage().offsetTop;
    busy(true);
    p.disabled = true;
    stage().querySelector('.pk-tap').style.visibility = 'hidden';
    const many = stage().querySelector('.pk-many');
    if (many) many.style.visibility = 'hidden';
    return explode(p, label, first, { dy: y - (p.offsetTop - stage().scrollTop + stage().offsetTop) });
  }
  busy(true);
  stage().classList.remove('many');
  // Many packs: a stack of them, blown up one after the other, faster and faster, each with a short buzz; the last one
  // as a pack opened by itself. The stack slides so that the pack on top is always in the middle.
  stage().innerHTML = `<div class="bigpack pkstack">${Array.from({ length: packs }, (_, i) => packs - 1 - i)
    .map(i => `<span class="pk-one" style="--i:${i}">${packHTML(label)}</span>`).join('')}</div>
<div class="hint">&nbsp;</div>`;
  const pile = stage().querySelector('.pkstack'), one = [...pile.children].reverse(), last = packs - 1, pop = popper(one.slice(0, last), label);
  prepare(one[last].querySelector('.pack'), label);
  let at = MANY_WAIT;
  for (let i = 0; i < last; i++) {
    setTimeout(() => { buzz(25); pop(i); }, at);
    at += MANY_GAP[0] + (MANY_GAP[1] - MANY_GAP[0]) * i / last;
  }
  pile.animate([{ transform: 'none' }, { transform: `translate(${-STACK * last}px,${STACK * last}px)` }], { duration: at - MANY_WAIT, delay: MANY_WAIT, fill: 'both' });
  setTimeout(() => explode(one[last], label, first, { ms: 460 }), at);
}
// The stack: how long before the first pack goes, the time from one to the next, from the first to the last (ms), and
// how far each pack lies from the one over it (px, as in packs.css .pk-one).
const MANY_WAIT = 160, MANY_GAP = [135, 65], STACK = 4;

function showCard(from = 'left') {
  stage().classList.remove('many');
  const r = res[idx], i = idx - res.findIndex(c => c.pack === r.pack), n = res.filter(c => c.pack === r.pack).length;
  const step = packs > 1 ? t('packs.stepMany', { p: r.pack + 1, np: packs, i: i + 1, n }) : t('packs.step', { i: i + 1, n });
  dealt = deal(stage(), r.card, { step, glow, from });
}

/** A tap on the card: turn it, or (already turned) go to the next card or the summary. */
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

/* Holding the card down deals the cards by itself, as fast as they can turn, up to the summary (which needs another
   tap). The tap that ends the hold is not a tap on the card. */
const HOLD_MS = 350, HOLD_FLIP = 120, HOLD_NEXT = 320, HOLD_LEGEND = 1800; // a Legendary stays, to be looked at
let holdT = null, held = false, swallow = 0, legend = false;
function holdTick() {
  if (!res || done || !dealt) return stopHold();
  const st = dealt.state();
  if (st === 'charging') { legend = true; holdT = setTimeout(holdTick, 100); return; }
  if (legend) { legend = false; holdT = setTimeout(holdTick, HOLD_LEGEND); return; }
  tapCard();
  holdT = setTimeout(holdTick, st === 'down' ? HOLD_NEXT : HOLD_FLIP);
}
function stopHold() { clearTimeout(holdT); holdT = null; legend = false; }

function tile(r, i, flat) {
  const card = flat ? cardHTML(r.card, { mode: 'flat' }) : cardHTML(r.card);
  return `<div class="tile" style="animation-delay:${i * 60}ms">${r.isNew ? `<span class="new-dot">${t('reveal.newBadge')}</span>` : ''}${card}</div>`;
}

function summary() {
  done = true; glow(); navHidden();
  const n = toOpen(state.game);
  const news = res.filter(r => r.isNew).length, dust = res.reduce((s, r) => s + r.dust, 0);
  // Many packs: one row per pack, scrolling (the buttons stay below); the cards only with their front.
  const body = packs === 1 ? `<div class="summary">${res.map((r, i) => tile(r, i)).join('')}</div>`
    : `<div class="sum-many">${Array.from({ length: packs }, (_, p) => {
      const mine = res.filter(r => r.pack === p), k = mine.filter(r => r.isNew).length;
      return `<section class="sum-pack" style="animation-delay:${Math.min(p, 6) * 60}ms"><h3>${t('packs.sumPack', { p: p + 1 })}${k ? `<span>${t('packs.sumNew', { n: k })}</span>` : ''}</h3><div class="summary five">${mine.map(r => tile(r, 0, true)).join('')}</div></section>`;
    }).join('')}</div>`;
  swap(stage(), `<div class="step">${news ? t('packs.sumNew', { n: news }) : t('packs.sumNone')}${dust ? ' · ' + t('packs.sumDust', { dust }) : ''}</div>
${body}
<div class="row"><button class="btn" data-act="album">${t('tab.album')}</button>${n ? `<button class="btn pri" data-act="again">${t('packs.again', { n })}</button>` : `<button class="btn pri" data-act="close">${t('packs.done')}</button>`}</div>`);
}

function finish() { stopHold(); res = null; dealt?.cancel(); dealt = null; navHidden(); render(); }

/* While a pack is being opened the bottom navigation is hidden, so the user cannot change tab mid-reveal; the info
   button fades out for the whole opening, summary included, and comes back with the idle pack. */
const navHidden = () => {
  document.body.classList.toggle('opening', opening());
  document.body.classList.toggle('unpacking', !!res);
};

export function init(cat, { goAlbum }) {
  catalog = cat;
  onTimerJump(showJump);
  stage().addEventListener('click', e => {
    if (Date.now() < swallow) return;
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close' || act === 'again') return finish();
    if (act === 'album') { finish(); return goAlbum(); }
    if (act === 'many') return unpack(OPEN_MANY);
    if (e.target.closest('#bigPack')) return unpack();
    if (e.target.closest('[data-deal]')) tapCard();
  });
  stage().addEventListener('pointerdown', e => {
    held = false;
    if (!e.isPrimary || !e.target.closest('[data-deal]')) return;
    stopHold();
    holdT = setTimeout(() => { held = true; holdTick(); }, HOLD_MS);
  });
  // The click that follows the release of a hold is dropped (only that one: a click the browser does not send then
  // must not swallow a later tap).
  for (const ev of ['pointerup', 'pointercancel']) stage().addEventListener(ev, () => {
    stopHold();
    if (held) { held = false; swallow = Date.now() + 400; }
  });
  stage().addEventListener('contextmenu', e => { if (res) e.preventDefault(); });
}

/** A pack is being opened (cards still to reveal): no pop-up should cover it. */
export const opening = () => !!res && !done;

/** Leaving the tab after the summary resets the stage; mid-reveal it is kept. */
export function leave() { if (res && done) finish(); }
