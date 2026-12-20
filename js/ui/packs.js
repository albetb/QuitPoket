// Packs: the timer row on the tracker, and the Pacchetti tab where packs are opened.
import { state } from '../store.js';
import { $, fmtDur, buzz } from '../util.js';
import { pending, hoursToNext, MAX_PENDING, progress as share } from '../packs.js';
import { RARITIES, CARDS_PER_PACK } from '../cards.js';
import { openPack, onTimerJump } from '../actions.js';
import { cardHTML, packHTML } from './card.js';
import { chargeUp, charges, shine, revealBuzz } from './reveal.js';

let catalog = null;

// Opening state: null when idle, else the drawn cards and where we are.
let res = null, idx = 0, flipped = false, done = false, charging = false;

const timerText = g => {
  const h = hoursToNext(g);
  // The time left already includes the penalty on this pack (never more than 12 h in all); the
  // penalty waiting for the next packs is never shown, so smoking more does not feel like a punishment.
  if (h === null) return { lbl: 'Timer in pausa', num: 'Apri un pacchetto' };
  return { lbl: 'Prossimo pacchetto tra', num: fmtDur(h) };
};
const progress = g => hoursToNext(g) === null ? 1 : share(g);

export function render() {
  const g = state.game;
  $('pkRow').hidden = !g;
  if (!g) {
    // Before the first settings are saved there is no game yet.
    $('pkBadge').hidden = true;
    busy(true);
    stage().innerHTML = '<div class="bigpack empty">' + packHTML() + '</div><div class="hint">Salva le impostazioni nel Tracker<br>per ricevere i pacchetti di benvenuto.</div>';
    return;
  }
  const n = pending(g), t = timerText(g);

  // Tracker row
  // Tracker row: grey pack when there is nothing to open, green when there is, number from 2 up.
  $('rowN').textContent = n;
  $('rowN').hidden = n < 2;
  $('rowPack').classList.toggle('empty', !n);
  $('rowTxt').innerHTML = hoursToNext(g) === null ? 'Timer in pausa: apri un pacchetto'
    : `${t.lbl} <b>${t.num}</b>`;
  $('rowBar').style.width = progress(g) * 100 + '%';

  // Tab badge
  $('pkBadge').hidden = !n;
  $('pkBadge').textContent = n;

  // Packs tab timer
  $('pkLbl').textContent = t.lbl;
  $('pkTime').textContent = t.num;
  $('pkBar').style.width = progress(g) * 100 + '%';
  $('pkDots').innerHTML = n > MAX_PENDING
    ? `<b class="box">${n}</b><span>da aprire</span>`
    : `<span class="slots">${Array.from({ length: MAX_PENDING }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</span><span>${n} da aprire</span>`;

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
  const n = pending(state.game);
  if (!catalog?.length) { stage().innerHTML = '<div class="hint">Carte non disponibili</div>'; return; }
  stage().innerHTML = n
    ? `<button class="bigpack" id="bigPack" aria-label="Apri il pacchetto">${packHTML(CARDS_PER_PACK + ' carte')}</button>
<div class="hint">Tocca per aprire</div>`
    : `<div class="bigpack empty">${packHTML()}</div>
<div class="hint">Nessun pacchetto da aprire.</div>`;
}

function tear() {
  const p = $('bigPack');
  res = [];                       // opening: keep render() from redrawing the stage while saving
  const r = openPack(catalog);
  if (!r) { res = null; return showIdle(); }
  buzz(40);
  res = r; idx = 0; done = false;
  busy(true);
  p.classList.add('tear'); p.disabled = true;
  setTimeout(showCard, 420);
}

function showCard() {
  flipped = false;
  glow();
  stage().innerHTML = `<div class="step">Carta ${idx + 1} di ${res.length}</div>
${cardHTML(res[idx].card, catalog.length, { mode: 'deal', tag: 'button', attrs: 'id="dealt" aria-label="Gira la carta"' })}
<div class="rname" id="rname">&nbsp;</div>
<div class="tag" id="tag"></div>
<div class="hint" id="hint">Tocca per girare</div>`;
}

// A Legendary is not shown at once: the card shakes and glows while sparks gather, then a flash.
function charge() {
  const el = $('dealt');
  charging = true;
  $('hint').innerHTML = '&nbsp;';
  glow(RARITIES[4].color);
  chargeUp(el, alive => {
    charging = false;
    if (alive && res && $('dealt') === el) flip();   // else the stage was redrawn meanwhile
  });
}

function flip() {
  const r = res[idx], R = RARITIES[r.card.rarity];
  flipped = true;
  $('dealt').classList.add('flipped');
  shine($('dealt'), r.card);
  $('dealt').setAttribute('aria-label', 'Carta successiva');
  $('rname').textContent = R.name;
  $('rname').style.color = R.color;
  glow(r.card.rarity >= 2 ? R.color : '');
  const tag = $('tag');
  tag.className = 'tag ' + (r.isNew ? 'new' : 'dup');
  tag.textContent = r.isNew ? 'Nuova!' : `Doppia · +${r.dust} polvere`;
  requestAnimationFrame(() => tag.classList.add('show'));
  $('hint').textContent = idx < res.length - 1 ? 'Tocca per la prossima' : 'Tocca per il riepilogo';
  revealBuzz(r.card);
}

function summary() {
  done = true; glow();
  const n = pending(state.game);
  const news = res.filter(r => r.isNew).length, dust = res.reduce((s, r) => s + r.dust, 0);
  stage().innerHTML = `<div class="step">${news ? `${news} ${news === 1 ? 'carta nuova' : 'carte nuove'}` : 'Nessuna carta nuova'}${dust ? ` · +${dust} polvere` : ''}</div>
<div class="summary">${res.map((r, i) => `<div class="tile" style="animation-delay:${i * 60}ms">${r.isNew ? '<span class="new-dot">NUOVA</span>' : ''}${cardHTML(r.card, catalog.length)}</div>`).join('')}</div>
<div class="row"><button class="btn" data-act="album">Collezione</button>${n ? `<button class="btn pri" data-act="again">Apri un altro (${n})</button>` : '<button class="btn pri" data-act="close">Fatto</button>'}</div>`;
}

function finish() { res = null; render(); }

export function init(cat, { goAlbum }) {
  catalog = cat;
  onTimerJump(showJump);
  stage().addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close' || act === 'again') return finish();
    if (act === 'album') { finish(); return goAlbum(); }
    if (e.target.closest('#bigPack')) return tear();
    if (e.target.closest('#dealt')) {
      if (charging) return;
      if (!flipped) return charges(res[idx].card) ? charge() : flip();
      idx++;
      return idx < res.length ? showCard() : summary();
    }
  });
}

/** Leaving the tab after the summary resets the stage; mid-reveal it is kept. */
export function leave() { if (res && done) finish(); }
