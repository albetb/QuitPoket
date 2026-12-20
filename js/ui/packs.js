// Packs widget on the tracker and the full-screen pack opening.
import { state } from '../store.js';
import { $, fmtDur, buzz } from '../util.js';
import { pending, hoursToNext, MAX_PENDING, BASE_H } from '../packs.js';
import { RARITIES, CARDS_PER_PACK } from '../cards.js';
import { openPack, onTimerJump } from '../actions.js';
import { cardHTML, packHTML } from './card.js';

let catalog = null;

export function render() {
  const g = state.game; if (!g) return;
  const n = pending(g), h = hoursToNext(g);
  $('pkN').textContent = n;
  $('openPack').disabled = n === 0 || !catalog;
  $('openPack').setAttribute('aria-label', n ? `Apri un pacchetto (${n} in attesa)` : 'Nessun pacchetto da aprire');
  const num = $('pkTime');
  if (h === null) {
    $('pkLbl').textContent = 'Timer in pausa';
    num.textContent = 'Apri un pacchetto';
    num.classList.remove('debt');
    $('pkBar').style.width = '100%';
  } else {
    $('pkLbl').textContent = 'Prossimo pacchetto tra';
    num.innerHTML = fmtDur(h) + (g.prog < 0 ? `<small>di cui ${fmtDur(-g.prog)} di debito</small>` : '');
    num.classList.toggle('debt', g.prog < 0);
    $('pkBar').style.width = Math.max(0, Math.min(1, g.prog / BASE_H)) * 100 + '%';
  }
  $('pkDots').innerHTML = Array.from({ length: MAX_PENDING }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('') + `<span>${n} / ${MAX_PENDING} in attesa</span>`;
}

function showJump(d) {
  const el = $('pkPen');
  el.textContent = d < 0 ? '+' + fmtDur(-d) : '−' + fmtDur(d);
  el.classList.toggle('gain', d > 0);
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}

/* ---- opening ---- */
let res = null, idx = 0, flipped = false;
const dlg = () => $('openDlg');
const stage = () => $('stage');

function showPack() {
  res = null;
  const n = pending(state.game);
  stage().innerHTML = `<div class="step">${n} ${n === 1 ? 'pacchetto' : 'pacchetti'} da aprire</div>
<button class="bigpack" id="bigPack" aria-label="Apri il pacchetto">${packHTML(CARDS_PER_PACK + ' carte')}</button>
<div class="hint">Tocca per aprire</div>
<div class="row"><button class="btn" data-act="close">Più tardi</button></div>`;
  $('bigPack').querySelector('.pack').style.setProperty('--pw', 'min(52vw,220px)');
}

function tear() {
  const r = openPack(catalog);
  if (!r) { dlg().close(); return; }
  buzz(40);
  res = r; idx = 0;
  const p = $('bigPack'); p.classList.add('tear'); p.disabled = true;
  setTimeout(showCard, 420);
}

function showCard() {
  flipped = false;
  const { card } = res[idx];
  stage().innerHTML = `<div class="step">Carta ${idx + 1} di ${res.length}</div>
${cardHTML(card, catalog.length, { mode: 'deal', tag: 'button', attrs: 'id="dealt" aria-label="Gira la carta"' })}
<div class="rname" id="rname">&nbsp;</div>
<div class="tag" id="tag"></div>
<div class="hint" id="hint">Tocca per girare</div>`;
  $('glow').style.setProperty('--glow', 'transparent');
}

function flip() {
  const r = res[idx], R = RARITIES[r.card.rarity];
  flipped = true;
  $('dealt').classList.add('flipped');
  $('dealt').setAttribute('aria-label', 'Carta successiva');
  $('rname').textContent = R.name;
  $('rname').style.color = R.color;
  $('glow').style.setProperty('--glow', r.card.rarity >= 2 ? R.color : 'transparent');
  const tag = $('tag');
  tag.className = 'tag ' + (r.isNew ? 'new' : 'dup');
  tag.textContent = r.isNew ? 'Nuova!' : `Doppia · +${r.dust} polvere`;
  requestAnimationFrame(() => tag.classList.add('show'));
  $('hint').textContent = idx < res.length - 1 ? 'Tocca per la prossima' : 'Tocca per il riepilogo';
  buzz(r.card.rarity >= 3 ? [40, 60, 80] : r.card.rarity >= 2 ? 50 : 20);
}

function summary() {
  $('glow').style.setProperty('--glow', 'transparent');
  const n = pending(state.game);
  const news = res.filter(r => r.isNew).length, dust = res.reduce((s, r) => s + r.dust, 0);
  stage().innerHTML = `<div class="step">${news ? `${news} ${news === 1 ? 'carta nuova' : 'carte nuove'}` : 'Nessuna carta nuova'}${dust ? ` · +${dust} polvere` : ''}</div>
<div class="summary">${res.map((r, i) => `<div class="tile" style="animation-delay:${i * 60}ms">${r.isNew ? '<span class="new-dot">NUOVA</span>' : ''}${cardHTML(r.card, catalog.length)}</div>`).join('')}</div>
<div class="row"><button class="btn" data-act="album">Vai all'album</button>${n ? `<button class="btn pri" data-act="again">Apri un altro (${n})</button>` : '<button class="btn pri" data-act="close">Fatto</button>'}</div>`;
}

export function init(cat, { goAlbum }) {
  catalog = cat;
  onTimerJump(showJump);
  $('openPack').addEventListener('click', () => {
    if (!pending(state.game)) return;
    showPack();
    dlg().showModal();
  });
  stage().addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') return dlg().close();
    if (act === 'again') return showPack();
    if (act === 'album') { dlg().close(); return goAlbum(); }
    if (e.target.closest('#bigPack')) return tear();
    if (e.target.closest('#dealt')) {
      if (!flipped) return flip();
      idx++;
      return idx < res.length ? showCard() : summary();
    }
  });
  dlg().addEventListener('close', () => { $('glow').style.setProperty('--glow', 'transparent'); render(); });
}
