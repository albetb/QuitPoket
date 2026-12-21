// Packs: the timer row on the tracker, and the Pacchetti tab where packs are opened.
import { state } from '../store.js';
import { $, fmtDur, buzz } from '../util.js';
import { pending, toOpen, hoursToNext, progress as share } from '../packs.js';
import { MAX_PENDING, MAX_EXTRA } from '../appsettings.js';
import { CARDS_PER_PACK } from '../cards.js';
import { openPack, onTimerJump } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML } from './card.js';
import { deal } from './reveal.js';

let catalog = null;

// Opening state: null when idle, else the drawn cards, where we are and the card being turned (reveal.js).
let res = null, idx = 0, done = false, dealt = null;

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
    stage().innerHTML = `<div class="bigpack empty">${packHTML()}</div><div class="hint">${t('packs.noGame')}</div>`;
    return;
  }
  const n = toOpen(g), p = pending(g), x = g.extra || 0, tm = timerText(g);

  // Tracker row: grey pack when there is nothing to open, green when there is, number from 2 up.
  $('rowN').textContent = n;
  $('rowN').hidden = n < 2;
  $('rowPack').classList.toggle('empty', !n);
  $('rowTxt').innerHTML = hoursToNext(g) === null ? t('packs.pausedRow')
    : `${tm.lbl} <b>${tm.num}</b>`;
  $('rowBar').style.width = progress(g) * 100 + '%';

  // Tab badge
  $('pkBadge').hidden = !n;
  $('pkBadge').textContent = n;

  // Packs tab timer
  $('pkLbl').textContent = tm.lbl;
  $('pkTime').textContent = tm.num;
  $('pkBar').style.width = progress(g) * 100 + '%';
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
const glow = c => $('view-pacchetti').style.setProperty('--glow', c || 'transparent');
const busy = on => $('pkTimer').hidden = on;

function showIdle() {
  busy(false); glow();
  const n = toOpen(state.game);
  if (!catalog?.length) { stage().innerHTML = `<div class="hint">${t('packs.noCards')}</div>`; return; }
  stage().innerHTML = n
    ? `<button class="bigpack" id="bigPack" aria-label="${t('packs.open')}">${packHTML(t('packs.band', { n: CARDS_PER_PACK }))}</button>
<div class="hint">${t('packs.tapOpen')}</div>`
    : `<div class="bigpack empty">${packHTML()}</div>
<div class="hint">${t('packs.none')}</div>`;
}

function tear() {
  const p = $('bigPack');
  res = [];                       // opening: keep render() from redrawing the stage while saving
  const r = openPack(catalog);
  if (!r) { res = null; return showIdle(); }
  buzz(40);
  res = r; idx = 0; done = false;
  navHidden();
  busy(true);
  p.classList.add('tear'); p.disabled = true;
  setTimeout(showCard, 420);
}

function showCard() {
  dealt = deal(stage(), res[idx].card, catalog.length, { step: t('packs.step', { i: idx + 1, n: res.length }), glow });
}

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

function summary() {
  done = true; glow(); navHidden();
  const n = toOpen(state.game);
  const news = res.filter(r => r.isNew).length, dust = res.reduce((s, r) => s + r.dust, 0);
  stage().innerHTML = `<div class="step">${news ? t('packs.sumNew', { n: news }) : t('packs.sumNone')}${dust ? ' · ' + t('packs.sumDust', { dust }) : ''}</div>
<div class="summary">${res.map((r, i) => `<div class="tile" style="animation-delay:${i * 60}ms">${r.isNew ? `<span class="new-dot">${t('reveal.newBadge')}</span>` : ''}${cardHTML(r.card, catalog.length)}</div>`).join('')}</div>
<div class="row"><button class="btn" data-act="album">${t('tab.album')}</button>${n ? `<button class="btn pri" data-act="again">${t('packs.again', { n })}</button>` : `<button class="btn pri" data-act="close">${t('packs.done')}</button>`}</div>`;
}

function finish() { res = null; dealt?.cancel(); dealt = null; navHidden(); render(); }

/* While a pack is being torn open the bottom navigation is hidden, so the user cannot change tab mid-reveal; the info
   button fades out for the whole opening, summary included, and comes back with the idle pack. */
const navHidden = () => {
  document.body.classList.toggle('opening', opening());
  document.body.classList.toggle('unpacking', !!res);
};

export function init(cat, { goAlbum }) {
  catalog = cat;
  onTimerJump(showJump);
  stage().addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close' || act === 'again') return finish();
    if (act === 'album') { finish(); return goAlbum(); }
    if (e.target.closest('#bigPack')) return tear();
    if (e.target.closest('[data-deal]')) tapCard();
  });
}

/** A pack is being opened (cards still to reveal): no pop-up should cover it. */
export const opening = () => !!res && !done;

/** Leaving the tab after the summary resets the stage; mid-reveal it is kept. */
export function leave() { if (res && done) finish(); }
