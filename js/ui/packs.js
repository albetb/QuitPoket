// Packs: the timer row on the tracker, and the Pacchetti tab where packs are opened.
import { state } from '../store.js';
import { $, fmtDur, buzz } from '../util.js';
import { pending, hoursToNext, MAX_PENDING, BASE_H } from '../packs.js';
import { RARITIES, CARDS_PER_PACK } from '../cards.js';
import { openPack, onTimerJump } from '../actions.js';
import { cardHTML, packHTML } from './card.js';

let catalog = null;

// Opening state: null when idle, else the drawn cards and where we are.
let res = null, idx = 0, flipped = false, done = false;

const timerText = g => {
  const h = hoursToNext(g);
  if (h === null) return { lbl: 'Timer in pausa', num: 'Apri un pacchetto', debt: '' };
  return { lbl: 'Prossimo pacchetto tra', num: fmtDur(h), debt: g.prog < 0 ? `di cui ${fmtDur(-g.prog)} di debito` : '' };
};
const progress = g => hoursToNext(g) === null ? 1 : Math.max(0, Math.min(1, g.prog / BASE_H));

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
    : `${t.lbl} <b class="${t.debt ? 'debt' : ''}">${t.num}</b>`;
  $('rowBar').style.width = progress(g) * 100 + '%';

  // Tab badge
  $('pkBadge').hidden = !n;
  $('pkBadge').textContent = n;

  // Packs tab timer
  $('pkLbl').textContent = t.lbl;
  $('pkTime').innerHTML = t.num + (t.debt ? `<small>${t.debt}</small>` : '');
  $('pkTime').classList.toggle('debt', !!t.debt);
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
<div class="hint">Nessun pacchetto da aprire.<br>Meno fumi, prima arriva il prossimo.</div>`;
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

function flip() {
  const r = res[idx], R = RARITIES[r.card.rarity];
  flipped = true;
  $('dealt').classList.add('flipped');
  $('dealt').setAttribute('aria-label', 'Carta successiva');
  $('rname').textContent = R.name;
  $('rname').style.color = R.color;
  glow(r.card.rarity >= 2 ? R.color : '');
  const tag = $('tag');
  tag.className = 'tag ' + (r.isNew ? 'new' : 'dup');
  tag.textContent = r.isNew ? 'Nuova!' : `Doppia · +${r.dust} polvere`;
  requestAnimationFrame(() => tag.classList.add('show'));
  $('hint').textContent = idx < res.length - 1 ? 'Tocca per la prossima' : 'Tocca per il riepilogo';
  buzz(r.card.rarity >= 3 ? [40, 60, 80] : r.card.rarity >= 2 ? 50 : 20);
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
      if (!flipped) return flip();
      idx++;
      return idx < res.length ? showCard() : summary();
    }
  });
}

/** Leaving the tab after the summary resets the stage; mid-reveal it is kept. */
export function leave() { if (res && done) finish(); }
