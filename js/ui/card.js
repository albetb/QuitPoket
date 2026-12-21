// Card markup: front, info back, opening cover, missing silhouette.
import { RARITIES, STATS, STAT_MAX } from '../cards.js';
import { esc } from '../util.js';
import { t } from '../i18n.js';
import { moleculeSVG } from './molecule.js';

const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;

export const ICONS = {
  owned: svg('<path d="M4.5 12.5l5 5 10-11"/>'),
  cancer: svg('<path d="M12 3c-2 0-3.2 1.6-3.2 3.6 0 2.6 3.2 6.6 3.2 6.6s3.2-4 3.2-6.6C15.2 4.6 14 3 12 3z"/><path d="M10.3 11.6 6.5 20.5l3-.8 1.6 2.3 2.4-6"/><path d="M13.7 11.6l3.8 8.9-3-.8-1.6 2.3"/>'),
  lungs: svg('<path d="M12 3v7"/><path d="M12 10c-.8 1.2-2 1.6-3 1.4M12 10c.8 1.2 2 1.6 3 1.4"/><path d="M8.5 6.5C5.5 6.5 3 12 3 16.5c0 2.2 1 3.5 3 3.5 2.2 0 3.5-1.3 3.5-3.5V7.5a1 1 0 0 0-1-1z"/><path d="M15.5 6.5c3 0 5.5 5.5 5.5 10 0 2.2-1 3.5-3 3.5-2.2 0-3.5-1.3-3.5-3.5V7.5a1 1 0 0 1 1-1z"/>'),
  heart: svg('<path d="M12 20.5s-7.5-4.6-9.2-9.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.2 4.5c-1.7 4.8-9.2 9.4-9.2 9.4z"/><path d="M6 12h3l1.5-2.5 2 5 1.5-2.5h4"/>'),
  repro: svg('<circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V22M8.5 18.5h7"/>'),
  addict: svg('<path d="M9.5 14.5l5-5"/><path d="M11 6.5l1.6-1.6a4 4 0 0 1 5.6 5.6L16.6 12"/><path d="M13 17.5l-1.6 1.6a4 4 0 0 1-5.6-5.6L7.4 12"/>'),
  dust: svg('<path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>', ' fill="currentColor" stroke-width="1"'),
  hex: svg('<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2.8v6.6M20 16.6l-5.7-3.3M4 16.6l5.7-3.3"/>'),
};

/** Rarity symbol: one diamond per level; the Legendary (top level) is a single rounded star with a light facet. */
const STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.8 14.47 9.4 20.56 10.02 15.99 14.1 17.29 20.08 12 17 6.71 20.08 8.01 14.1 3.44 10.02 9.53 9.4Z" fill="var(--rc)" stroke="var(--rc)" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 3.8 9.53 9.4 3.44 10.02 8.01 14.1 6.71 20.08 12 17Z" fill="#fff" opacity=".28"/></svg>';
export const rarMark = r => r === RARITIES.length - 1 ? STAR : '<i></i>'.repeat(r + 1);

const pad3 = n => String(n).padStart(3, '0');

export const rarityName = r => t('rarity.' + RARITIES[r].id);
export const statName = id => t('stat.' + id);
export const familyName = id => t('family.' + id);

const bar = (v, est) => `<b class="sbar${est ? ' est' : ''}" style="--v:${v / STAT_MAX}"></b>`;

// The stat icons on a card are one masked element each (the drawing of ICONS as an image, one rule per stat
// added once here): an inline SVG is 3-5 nodes, five on every card, and grids of cards were made of them for a third.
if (typeof document !== 'undefined') {
  const url = id => `url("data:image/svg+xml,${encodeURIComponent(ICONS[id].replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}")`;
  const css = STATS.map(st => `.si-${st.id}{-webkit-mask-image:${url(st.id)};mask-image:${url(st.id)}}`).join('');
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
}

function statsRow(c) {
  return STATS.map(st => {
    const v = c.stats[st.id] || 0, est = c.est?.includes(st.id);
    return `<span class="${v ? '' : 'off'}" title="${t(est ? 'card.statEst' : 'card.stat', { stat: statName(st.id), v, max: STAT_MAX })}"><i class="si si-${st.id}"></i>${bar(v, est)}</span>`;
  }).join('');
}

// Names longer than this go on two lines (sized on their longest word) instead of shrinking on one.
const ONE_LINE = 15;
// The longest piece of a name that cannot break: words, and the parts after a hyphen.
const longestWord = name => Math.max(...name.split(/\s+|(?<=-)/).map(w => [...w].length));

/** Front: number and rarity; molecule with the formula in its corner; name, family; statistics. */
export function front(c, total) {
  const len = [...c.name].length, two = len > ONE_LINE;
  return `<div class="face front"><div class="c-top"><span>${pad3(c.id)} / ${total}</span><span class="c-rar" title="${rarityName(c.rarity)}">${rarMark(c.rarity)}</span></div>
<div class="c-art">${moleculeSVG(c.mol, 'var(--art)')}<span class="c-form">${esc(c.formula)}</span></div>
<div class="c-name${two ? ' two' : ''}" style="--len:${two ? longestWord(c.name) : len}">${esc(c.name)}</div><div class="c-fam">${familyName(c.family)}</div>
<div class="c-stats">${statsRow(c)}</div></div>`;
}

export function info(c) {
  return `<div class="face b info"><h4>${esc(c.full || c.name)}</h4><p>${esc(c.desc)}</p>
<h5>${t('card.where')}</h5><p>${esc(c.where)}</p></div>`;
}

export const cover = () => `<div class="face b cover">${ICONS.hex}</div>`;

/**
 * Full card. mode 'album': front + info back. mode 'deal': cover first, front on flip.
 * mode 'flat': the front only, with no 3D turn, for grids of cards that never turn (no compositing layer each).
 */
export function cardHTML(c, total, { mode = 'album', tag = 'div', attrs = '' } = {}) {
  const R = RARITIES[c.rarity];
  if (mode === 'flat') return `<${tag} class="tcard flat r-${c.rarity}" style="--rc:${R.color}" ${attrs}>${front(c, total)}</${tag}>`;
  const faces = mode === 'deal'
    ? front(c, total).replace('face front', 'face b front') + cover().replace('face b cover', 'face cover')
    : front(c, total) + info(c);
  return `<${tag} class="tcard r-${c.rarity}" style="--rc:${R.color}" ${attrs}><div class="in">${faces}</div></${tag}>`;
}

/** Missing card. With `rarity` (detail carousel) it also shows the rarity's border and symbol, faded. */
export const missingHTML = (c, rarity = false) => rarity
  ? `<div class="miss rar" style="--rc:${RARITIES[c.rarity].color}">${ICONS.hex}<b>${pad3(c.id)}</b><span class="c-rar">${rarMark(c.rarity)}</span></div>`
  : `<div class="miss">${ICONS.hex}<b>${pad3(c.id)}</b></div>`;

export const packHTML = (label = '') =>
  `<div class="pack">${ICONS.hex}${label ? `<span class="band">${label}</span>` : ''}</div>`;
