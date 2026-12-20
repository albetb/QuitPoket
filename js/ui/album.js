// Album: numbered grid of the collection, filters, card detail with flip, crafting with dust.
import { state } from '../store.js';
import { $, esc } from '../util.js';
import { RARITIES, STATS, craftCost, ownedCount } from '../cards.js';
import { craft, markSeen } from '../actions.js';
import { cardHTML, missingHTML, ICONS } from './card.js';
import { infoSheetHTML } from './cardinfo.js';

let catalog = [];
// Filters: within a row the selected buttons add up (OR), no button selected = no filter; the rows combine (AND).
// "Possedute" sits in the rarity row and keeps only the cards you have.
let fOwned = false, open = null;
const fRar = new Set(), fStat = new Set();
const toggle = (set, v) => set.has(v) ? set.delete(v) : set.add(v);

const pad3 = n => String(n).padStart(3, '0');
const hasStat = (c, s) => (c.stats[s] || 0) > 0;

/** Number of cards obtained and not yet looked at, for the tab badge. */
export const newCount = () => Object.keys(state.game?.seen || {}).length;

function chips() {
  $('fRar').innerHTML = `<button data-r="own" aria-pressed="${fOwned}">${ICONS.owned}Possedute</button>` +
    RARITIES.map((R, i) => `<button data-r="${i}" aria-pressed="${fRar.has(i)}"><i style="background:${R.color}"></i>${R.name}</button>`).join('');
  $('fStat').innerHTML = STATS.map(s => `<button data-s="${s.id}" aria-pressed="${fStat.has(s.id)}">${ICONS[s.id]}${s.name}</button>`).join('');
}

/** The cards the filters let through, in catalogue order (the grid and the detail carousel). */
const visible = () => catalog.filter(c =>
  (!fOwned || (state.game.coll[c.id] || 0) > 0) &&
  (!fRar.size || fRar.has(c.rarity)) &&
  (!fStat.size || [...fStat].some(s => hasStat(c, s))));

export function render() {
  const g = state.game; if (!g || !catalog.length) return;
  const own = ownedCount(g, catalog);
  $('alOwned').innerHTML = `${own}<small> / ${catalog.length}</small>`;
  $('alBar').style.width = own / catalog.length * 100 + '%';
  $('alDust').lastChild.textContent = ' ' + g.dust;
  chips();
  const list = visible();
  $('agrid').innerHTML = list.length ? list.map(c => {
    const n = g.coll[c.id] || 0;
    const inner = n ? cardHTML(c, catalog.length) : missingHTML(c, g.dust >= craftCost(c.rarity));
    const isNew = g.seen && c.id in g.seen;
    return `<button class="tile" data-id="${c.id}" aria-label="${n ? esc(c.name) : 'Carta ' + pad3(c.id) + ' mancante'}">${isNew ? '<span class="new-dot">NUOVA</span>' : ''}${n > 1 ? `<span class="cnt">×${n}</span>` : ''}${inner}</button>`;
  }).join('') : '<p class="empty">Nessuna carta con questi filtri</p>';
  if (open) renderCard();
}

// Card detail: a carousel over the cards the filters show (frozen while it is open). The track is built once
// on opening; the 30 s re-render only redraws a slide whose content changed, keeping its flip and the scroll.
let deck = [], cur = -1, sigs = [], seenT = 0;

const slideSig = c => { const g = state.game, n = g.coll[c.id] || 0; return `${n}:${n ? '' : g.dust >= craftCost(c.rarity)}`; };

function slideHTML(c) {
  return (state.game.coll[c.id] || 0)
    ? cardHTML(c, catalog.length, { tag: 'button', attrs: 'aria-label="Gira la carta"' })
    : missingHTML(c, false);
}

function buildTrack(i) {
  const t = $('cvBody');
  sigs = deck.map(slideSig);
  t.innerHTML = deck.map((c, k) => `<div class="cv-slide" data-i="${k}">${slideHTML(c)}</div>`).join('');
  cur = -1;
  setCur(i);
}

const step = () => { const s = $('cvBody').children; return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : 1; };
const scrollTo = (i, smooth) => $('cvBody').scrollTo({ left: i * step(), behavior: smooth ? 'smooth' : 'instant' });

function setCur(i) {
  if (i === cur) return;
  const s = $('cvBody').children;
  s[cur]?.classList.remove('cur');
  cur = i; open = deck[i];
  s[i].classList.add('cur');
  renderCard();
  // Mark as seen once the carousel settles on it (markSeen saves and re-renders everything).
  clearTimeout(seenT);
  seenT = setTimeout(() => { if (open) markSeen(open.id); }, 300);
}

function renderCard() {
  const g = state.game, s = $('cvBody').children;
  deck.forEach((c, k) => {
    const sig = slideSig(c);
    if (sig === sigs[k]) return;
    sigs[k] = sig;
    const flipped = s[k].querySelector('.tcard.flipped');
    s[k].innerHTML = slideHTML(c);
    if (flipped) s[k].querySelector('.tcard')?.classList.add('flipped');
  });
  const c = open, n = g.coll[c.id] || 0, R = RARITIES[c.rarity], cost = craftCost(c.rarity);
  const pos = deck.length > 1 ? ` · ${cur + 1}/${deck.length}` : '';
  $('cvHint').innerHTML = n
    ? `${n > 1 ? `Ne hai ${n} · ` : ''}Tocca la carta per girarla${pos}`
    : `Carta ${pad3(c.id)} · <span style="color:${R.color}">${R.name}</span> · non ancora trovata${pos}`;
  $('cvInfo').hidden = !n;
  const b = $('cvCraft');
  b.hidden = !!n;
  if (!n) {
    b.disabled = g.dust < cost;
    b.textContent = g.dust < cost ? `Servono ${cost} polvere (ne hai ${g.dust})` : `Crea con ${cost} polvere`;
  }
}

export function init(cat) {
  catalog = cat;
  $('alDust').innerHTML = ICONS.dust + '<span> 0</span>';
  $('fRar').addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    if (b.dataset.r === 'own') fOwned = !fOwned; else toggle(fRar, +b.dataset.r);
    render();
  });
  $('fStat').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    toggle(fStat, b.dataset.s); render();
  });
  const dlg = $('cardDlg');
  $('agrid').addEventListener('click', e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const id = +b.dataset.id;
    deck = visible();
    const i = deck.findIndex(c => c.id === id);
    buildTrack(i);
    dlg.showModal();
    scrollTo(i, false);
  });
  const track = $('cvBody');
  track.addEventListener('scroll', () => {
    const i = Math.max(0, Math.min(deck.length - 1, Math.round(track.scrollLeft / step())));
    if (open) setCur(i);
  }, { passive: true });
  track.addEventListener('click', e => {
    const sl = e.target.closest('.cv-slide'); if (!sl) return;
    const i = +sl.dataset.i;
    if (i !== cur) return scrollTo(i, true); // a neighbour's edge: bring it to the centre
    sl.querySelector('.tcard')?.classList.toggle('flipped');
  });
  dlg.addEventListener('keydown', e => {
    if (!open || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    scrollTo(Math.max(0, Math.min(deck.length - 1, cur + (e.key === 'ArrowRight' ? 1 : -1))), true);
  });
  $('cvCraft').addEventListener('click', () => { if (open && craft(open)) markSeen(open.id); });
  $('cvClose').addEventListener('click', () => dlg.close());
  // Statistics and sources: built once when opened (static per card, so the 30 s re-render doesn't touch it).
  const info = $('infoDlg');
  $('cvInfo').addEventListener('click', () => {
    if (!open) return;
    $('ifBody').innerHTML = infoSheetHTML(open);
    info.showModal();
    info.scrollTop = 0;
  });
  $('ifClose').addEventListener('click', () => info.close());
  dlg.addEventListener('close', () => {
    if (dlg.open) return; // already reopened on another card
    clearTimeout(seenT);
    if (open) markSeen(open.id);
    open = null; deck = []; cur = -1; $('cvBody').innerHTML = '';
  });
}
