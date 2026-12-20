// Album: numbered grid of the collection, filters, card detail with flip, crafting with dust.
import { state } from '../store.js';
import { $, esc } from '../util.js';
import { RARITIES, STATS, craftCost, ownedCount } from '../cards.js';
import { craft, markSeen } from '../actions.js';
import { cardHTML, missingHTML, ICONS } from './card.js';
import { infoSheetHTML } from './cardinfo.js';

let catalog = [];
let fRar = null, fStat = null, open = null;

const pad3 = n => String(n).padStart(3, '0');
const hasStat = (c, s) => (c.stats[s] || 0) > 0;

/** Number of cards obtained and not yet looked at, for the tab badge. */
export const newCount = () => Object.keys(state.game?.seen || {}).length;

function chips() {
  $('fRar').innerHTML = `<button data-r="" aria-pressed="${fRar === null}">Tutte</button>` +
    RARITIES.map((R, i) => `<button data-r="${i}" aria-pressed="${fRar === i}"><i style="background:${R.color}"></i>${R.name}</button>`).join('');
  $('fStat').innerHTML = STATS.map(s => `<button data-s="${s.id}" aria-pressed="${fStat === s.id}">${ICONS[s.id]}${s.name}</button>`).join('');
}

export function render() {
  const g = state.game; if (!g || !catalog.length) return;
  const own = ownedCount(g, catalog);
  $('alOwned').innerHTML = `${own}<small> / ${catalog.length}</small>`;
  $('alBar').style.width = own / catalog.length * 100 + '%';
  $('alDust').lastChild.textContent = ' ' + g.dust;
  chips();
  const list = catalog.filter(c => (fRar === null || c.rarity === fRar) && (!fStat || hasStat(c, fStat)));
  $('agrid').innerHTML = list.length ? list.map(c => {
    const n = g.coll[c.id] || 0;
    const inner = n ? cardHTML(c, catalog.length) : missingHTML(c, g.dust >= craftCost(c.rarity));
    const isNew = g.seen && c.id in g.seen;
    return `<button class="tile" data-id="${c.id}" aria-label="${n ? esc(c.name) : 'Carta ' + pad3(c.id) + ' mancante'}">${isNew ? '<span class="new-dot">NUOVA</span>' : ''}${n > 1 ? `<span class="cnt">×${n}</span>` : ''}${inner}</button>`;
  }).join('') : '<p class="empty">Nessuna carta con questi filtri</p>';
  if (open) renderCard();
}

// The detail view is redrawn only when what it shows changes (the app re-renders every 30 s),
// and it keeps the side the card was turned to.
let shown = '', flipped = false;

function renderCard() {
  const g = state.game, c = open, n = g.coll[c.id] || 0, R = RARITIES[c.rarity];
  const cost = craftCost(c.rarity);
  const sig = `${c.id}:${n}:${n ? '' : g.dust}`;
  if (sig === shown) return;
  shown = sig;
  if (n) {
    $('cvBody').innerHTML = `${cardHTML(c, catalog.length, { tag: 'button', attrs: 'id="cvCard" aria-label="Gira la carta"' })}
<div class="hint">${n > 1 ? `Ne hai ${n} · ` : ''}Tocca la carta per girarla</div>`;
    $('cvCraft').hidden = true;
    $('cvInfo').hidden = false;
    $('cvCard').classList.toggle('flipped', flipped);
  } else {
    $('cvBody').innerHTML = `<div style="width:min(52vw,220px)">${missingHTML(c, false)}</div>
<div class="hint">Carta ${pad3(c.id)} · <span style="color:${R.color}">${R.name}</span> · non ancora trovata</div>`;
    $('cvInfo').hidden = true;
    const b = $('cvCraft');
    b.hidden = false;
    b.disabled = g.dust < cost;
    b.textContent = g.dust < cost ? `Servono ${cost} polvere (ne hai ${g.dust})` : `Crea con ${cost} polvere`;
  }
}

export function init(cat) {
  catalog = cat;
  $('alDust').innerHTML = ICONS.dust + '<span> 0</span>';
  $('fRar').addEventListener('click', e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    fRar = b.dataset.r === '' ? null : +b.dataset.r; render();
  });
  $('fStat').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    fStat = fStat === b.dataset.s ? null : b.dataset.s; render();
  });
  const dlg = $('cardDlg');
  $('agrid').addEventListener('click', e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    open = catalog.find(c => c.id === +b.dataset.id);
    shown = ''; flipped = false;
    markSeen(open.id);
    renderCard();
    dlg.showModal();
  });
  $('cvBody').addEventListener('click', e => {
    const card = e.target.closest('#cvCard');
    if (card) flipped = card.classList.toggle('flipped');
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
  dlg.addEventListener('close', () => { open = null; shown = ''; });
}
