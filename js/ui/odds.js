// Info pop-ups: the pack pull rates (button on the Pacchetti tab) and what dust is for (tap the dust in the
// Collezione). Every number is read from appsettings.js, so the texts follow the config.
import { PITY } from '../appsettings.js';
import { CARDS_PER_PACK, RARITIES, pullGroups, craftCost } from '../cards.js';
import { t, lang } from '../i18n.js';
import { $ } from '../util.js';
import { rarMark } from './card.js';
import { opening } from './packs.js';

const mark = r => `<span class="rmark" style="--rc:${RARITIES[r].color}">${rarMark(r)}</span>`;
const table = (heads, rows, cls = '') =>
  `<table class="bonus ${cls}"><thead><tr>${heads.map(h => `<th>${t(h)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;

// One row per group of slots: its rarities and chances are stacked lines inside the cells, so every group is a
// single rounded block, and the marks sit in a fixed-width box so they line up across the groups.
function ratesHTML() {
  const pct = new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 });
  const lines = (g, f) => g.odds.map(o => `<div class="rl">${f(o)}</div>`).join('');
  const rows = pullGroups().map(g =>
    `<tr><td class="grp">${g.from === g.to ? g.from + 1 : `${g.from + 1}-${g.to + 1}`}</td><td><div class="rbox">${lines(g, ([r]) => mark(r))}</div></td><td>${lines(g, ([, p]) => pct.format(p))}</td></tr>`).join('');
  return `<p>${t('rates.text', { n: CARDS_PER_PACK })}</p>${table(['rates.cards', 'rates.rarity', 'rates.chance'], rows, 'rates')}<p class="rates-pity">${t('rates.pity', { n: PITY })}</p>`;
}

function dustHTML() {
  const rows = RARITIES.map((R, r) => `<tr><td>${mark(r)}</td><td>${R.dust}</td><td>${craftCost(r)}</td></tr>`).join('');
  return `<p>${t('dust.text')}</p>${table(['dust.rarity', 'dust.dupe', 'dust.cost'], rows)}`;
}

export function init() {
  $('openRates').addEventListener('click', () => {
    if (opening()) return; // never over a pack being opened
    $('ratesBody').innerHTML = ratesHTML();
    $('ratesDlg').showModal();
  });
  $('ratesOk').addEventListener('click', () => $('ratesDlg').close());
  // The dust is not drawn as a button: it just answers a tap.
  $('alDust').addEventListener('click', () => {
    $('dustBody').innerHTML = dustHTML();
    $('dustDlg').showModal();
  });
  $('dustOk').addEventListener('click', () => $('dustDlg').close());
}
