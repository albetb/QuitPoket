// Info pop-ups: the pack pull rates (button on the Pacchetti tab) and what dust is for (tap the dust in the
// Collezione). Every number is read from appsettings.js, so the texts follow the config.
import { PITY } from '../appsettings.js';
import { CARDS_PER_PACK, pullGroups, craftCost, dustOf, dustRows, setOf } from '../cards.js';
import { saleLevel } from '../sale.js';
import { state } from '../store.js';
import { t, lang } from '../i18n.js';
import { $ } from '../util.js';
import { rarMark, rarityName } from './card.js';
import { opening } from './packs.js';

const table = (heads, rows, cls = '') =>
  `<table class="bonus ${cls}"><thead><tr>${heads.map(h => `<th>${t(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;

// The symbol, with the rarity's name for who does not see it.
const named = (r, ver) => `<span role="img" aria-label="${rarityName(r, ver)}">${rarMark(r, { ver })}</span>`;

// One row per group of slots: its rarities and chances are stacked lines inside the cells, so every group is a
// single rounded block, and the marks sit in a fixed-width box so they line up across the groups.
function ratesHTML() {
  const pct = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 3 });
  const lines = (g, f) => g.odds.map(o => `<div class="rl">${f(o)}</div>`).join('');
  const rows = pullGroups().map(g =>
    `<tr><td class="grp">${g.from === g.to ? g.from + 1 : `${g.from + 1}-${g.to + 1}`}</td><td><div class="rbox">${lines(g, ([r, , ver]) => named(r, ver))}</div></td><td>${lines(g, ([, p]) => pct.format(p))}</td></tr>`).join('');
  return `<p>${t('rates.text', { n: CARDS_PER_PACK })}</p>${table(['rates.cards', 'rates.rarity', 'rates.chance'], rows, 'rates')}<p class="rates-pity">${t('rates.pity', { n: PITY })}</p>`;
}

/** set: the collection whose dust it is (`catalog`: its cards). */
function dustHTML(catalog, set) {
  // An alternative card comes after its rarity: its duplicate gives more. Then the secret card. Each
  // only once found or once it can be made (sale.js), and only then with its cost: before, only the pull rates say that
  // they are there.
  const sale = saleLevel(state.game, catalog, set);
  const rows = dustRows(state.game, catalog, sale).map(([r, ver]) => `<tr><td>${named(r, ver)}</td><td>${dustOf({ rarity: r, ver })}</td><td>${ver > sale ? '–' : craftCost(r, ver)}</td></tr>`).join('');
  return `<p>${t('dust.text')}</p>${table(['dust.rarity', 'dust.dupe', 'dust.cost'], rows)}`;
}

export function init(catalog) {
  $('openRates').addEventListener('click', () => {
    if (opening()) return; // never over a pack being opened
    $('ratesBody').innerHTML = ratesHTML();
    $('ratesDlg').showModal();
    $('ratesDlg').scrollTop = 0; // on a low screen the button's focus takes it to the end
  });
  $('ratesOk').addEventListener('click', () => $('ratesDlg').close());
  // The dust, in the box of each collection: a tap says what it is for.
  $('agrid').addEventListener('click', e => {
    const box = e.target.closest('.dust')?.closest('[data-set]');
    if (!box) return;
    const set = +box.dataset.set;
    $('dustBody').innerHTML = dustHTML(catalog.filter(c => setOf(c) === set), set);
    $('dustDlg').showModal();
    $('dustDlg').scrollTop = 0;
  });
  $('dustOk').addEventListener('click', () => $('dustDlg').close());
}
