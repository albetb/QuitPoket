// Card markup: front, info back, opening cover, missing silhouette.
import { RARITIES, STATS, STAT_MAX, VERSIONS, EPIC, LEGEND } from '../cards.js';
import { esc } from '../util.js';
import { t, lang } from '../i18n.js';
import { moleculeSVG } from './molecule.js';
import { svg as line } from './icons.js';
import { SECRETS } from '../secret.js';

const svg = (d, extra) => line(d, 2, extra);

export const ICONS = {
  owned: svg('<path d="M4.5 12.5l5 5 10-11"/>'),
  // Awareness ribbon: two straight strands crossing at (12,13.2), the loop a circle (r 3.6) tangent to both; the
  // strand underneath stops 0.9 before the other's edge on both sides of the crossing.
  cancer: svg('<path d="M6.6 20.6L14.91 9.21A3.6 3.6 0 1 0 9.09 9.21L10.23 10.78"/><path d="M13.77 15.62L17.4 20.6"/>'),
  lungs: svg('<path d="M12 3v7"/><path d="M12 10c-.8 1.2-2 1.6-3 1.4M12 10c.8 1.2 2 1.6 3 1.4"/><path d="M8.5 6.5C5.5 6.5 3 12 3 16.5c0 2.2 1 3.5 3 3.5 2.2 0 3.5-1.3 3.5-3.5V7.5a1 1 0 0 0-1-1z"/><path d="M15.5 6.5c3 0 5.5 5.5 5.5 10 0 2.2-1 3.5-3 3.5-2.2 0-3.5-1.3-3.5-3.5V7.5a1 1 0 0 1 1-1z"/>'),
  heart: svg('<path d="M12 20.5s-7.5-4.6-9.2-9.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.2 4.5c-1.7 4.8-9.2 9.4-9.2 9.4z"/><path d="M6 12h3l1.5-2.5 2 5 1.5-2.5h4"/>'),
  repro: svg('<circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V22M8.5 18.5h7"/>'),
  // Chain: two links on the diagonal and the middle one seen edge-on, symmetric around the centre.
  addict: svg('<g transform="rotate(-45 12 12)"><rect x="2" y="8.5" width="9" height="7" rx="3.5"/><rect x="13" y="8.5" width="9" height="7" rx="3.5"/><path d="M7.5 12h9"/></g>'),
  dust: svg('<path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>', ' fill="currentColor" stroke-width="1"'),
  hex: svg('<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2.8v6.6M20 16.6l-5.7-3.3M4 16.6l5.7-3.3"/>'),
};

/* ---- the rarity's symbol: the only place it is drawn (style: the .rmark block of base.css) ---- */
// One diamond per level up to the Rare; the Epic is a single star with four points and the Legendary (top level) one
// with five, both rounded and with a light facet. Its colour is --rc:
// a card sets it already, elsewhere the symbol sets it on itself. Another version of a card (cards.js VERSIONS) has the
// same symbol twice, side by side; the secret one has a star of its own, of its own colour (star6).
const star = (attrs = '') => `<svg class="rm-star" viewBox="0 0 24 24" aria-hidden="true"${attrs}><path d="M12 3.8 14.47 9.4 20.56 10.02 15.99 14.1 17.29 20.08 12 17 6.71 20.08 8.01 14.1 3.44 10.02 9.53 9.4Z" fill="var(--rc)" stroke="var(--rc)" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 3.8 9.53 9.4 3.44 10.02 8.01 14.1 6.71 20.08 12 17Z" fill="#fff" opacity=".28"/></svg>`;
// Deep hollows between its points: at 10px it must not pass for the five-pointed one.
const star4 = (attrs = '') => `<svg class="rm-star" viewBox="0 0 24 24" aria-hidden="true"${attrs}><path d="M12 2.6 14.7 9.3 21.4 12 14.7 14.7 12 21.4 9.3 14.7 2.6 12 9.3 9.3Z" fill="var(--rc)" stroke="var(--rc)" stroke-width="2" stroke-linejoin="round"/><path d="M12 2.6 9.3 9.3 2.6 12 9.3 14.7 12 21.4Z" fill="#fff" opacity=".28"/></svg>`;
// Full, nearly a hexagon: with deeper hollows it was the star of David.
const star6 = () => `<svg class="rm-star rm-six" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.7 15.25 6.36 20.05 7.35 18.51 12 20.05 16.65 15.25 17.64 12 21.3 8.75 17.64 3.95 16.65 5.49 12 3.95 7.35 8.74 6.36Z" fill="var(--rc)" stroke="var(--rc)" stroke-width="3.4" stroke-linejoin="round"/><path d="M12 2.7 8.74 6.36 3.95 7.35 5.49 12 3.95 16.65 8.75 17.64 12 21.3Z" fill="#fff" opacity=".28"/></svg>`;
const rc = r => ` style="--rc:${RARITIES[r].color}"`;

/** The whole symbol of rarity r, in version `ver`, in its box (.rmark). cls: classes added (the place's size, --rm). own:
 *  false inside a card, which gives the colour already (one inline style less on every card of a grid). */
export const rarMark = (r, { ver = 0, cls = '', own = true } = {}) =>
  `<span class="rmark${cls ? ' ' + cls : ''}"${own ? rc(r) : ''}>${(LOOKS[ver]?.mark ? LOOKS[ver].mark() : r === LEGEND ? star() : r === EPIC ? star4() : '<i></i>'.repeat(r + 1)).repeat(VERSIONS[ver].marks)}</span>`;

/** One piece of the symbol: a diamond in the rarity's colour, or the star of the Epic or of the Legendary. For the
 *  filters and the deck's gems (one per card, the same in any version, as they are worth the same in a battle: only the secret one has its
 *  own star there too, to show that you have it). */
export const rarGem = (r, ver = 0) => LOOKS[ver]?.mark ? LOOKS[ver].mark() : r < EPIC ? `<i class="rgem"${rc(r)}></i>` : (r === LEGEND ? star : star4)(rc(r));

/** The number of a card, three digits. */
export const pad3 = n => String(n).padStart(3, '0');

/* ---- the look of the other versions ---- */
// One for each version (cards.js VERSIONS), the only place that chooses it. id: its class on the card, whose style is in
// card.css (.v-<id>), and its name, the text 'look.<id>' ("Epica <name>"). Each has a light and a dark
// drawing, as the theme is. Other looks tried for the alternative cards, with their styles and names, ready to be put here
// instead: anteprime/N1-stili-scartati.
// on: the rarities that have it. light: the colour of the light around it once turned (reveal.js), if not the rarity's.
// mark: its own symbol, in the place of the rarity's. color: of its tiny card in a deck, if not the rarity's.
const LOOKS = [null, { id: 'neon', on: [EPIC, LEGEND] }, { id: 'mirror', on: [LEGEND], light: 'var(--mirror)', mark: star6, color: 'var(--unique)' }];

/** A card in version `ver` of each rarity that has it, tiny: only its colours (album.css, .al-alt). */
export const miniHTML = ver => LOOKS[ver].on.map(r => `<i class="r-${r} v-${LOOKS[ver].id}"${rc(r)}></i>`).join('');

/** "Epica", or "Epica neon" for a card in another version. */
export const rarityName = (r, ver = 0) => {
  const name = t('rarity.' + RARITIES[r].id);
  return ver ? t('look.' + LOOKS[ver].id, { rarity: name }) : name;
};
/** The classes of a card's look (card.css): its rarity and its version. */
export const lookOf = c => `r-${c.rarity}${c.ver ? ' v-' + LOOKS[c.ver].id : ''}`;
/** The colour of a card among the tiny ones of a deck (deck.js): its rarity's, unless its look has one of its own. */
export const tinyColor = c => LOOKS[c.ver]?.color || RARITIES[c.rarity].color;
/** The colour of the light around a card just turned (reveal.js): its rarity's, unless its look has one of its own. */
export const lightOf = c => (c.ver && LOOKS[c.ver].light) || RARITIES[c.rarity].color;
/** A card's name for a screen reader: a version other than the normal one says which. */
export const cardName = c => c.ver ? `${c.name}, ${rarityName(c.rarity, c.ver)}` : c.name;
export const statName = id => t('stat.' + id);
export const familyName = id => t('family.' + id);


// A stat on a card is one element: a square that fills from the bottom with the icon over it, all in its ::before (at 0
// only the icon, faint, in the ::after). It was a column, an icon, a bar and the bar's two pseudo-elements, 25 boxes of
// a card's ~45, and some 40% of the time to build a grid of cards.
// One mask per stat and value, added once here, cuts out everything: the gaps between the filled steps (none under the
// empty part), an outline all around the icon, as wide, where the square's own colour is seen through (card.css), and the icon itself. The icon
// must be in the same mask as its outline: as two images, even on the same box, a phone rounds each to the pixel on
// its own, and the outline came out thicker on one side (measured: up to 2 px). Under the mask the icon's colour is a
// drawing of it a little larger, that ends inside the outline: there a pixel more or less is not seen.
if (typeof document !== 'undefined') {
  const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const ICON_W = 2.5, IN = 14.5;            // the icon's stroke (of its 24 units) and its distance from the square's sides (%)
  const K = (100 - 2 * IN) / 24;            // one unit of the icon in hundredths of the square
  const GAP = 4, STEP = (100 + GAP) / STAT_MAX; // the gap, and a step with its gap, in hundredths of the square
  const n = x => +x.toFixed(2);
  // The icon at its place in the square.
  const icon = (id, colour, w) => `<g transform="translate(${IN} ${IN}) scale(${K})" fill="none" stroke="${colour}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round">${ICONS[id].replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">';
  // The holes of an icon too small for an outline inside them (only a speck of the bar would be left): cut whole.
  const holes = {
    cancer: '<circle cx="12" cy="7.1" r="3.6"/>',
    lungs: ICONS.lungs.match(/<path[^>]*z"\/>/g).join(''),
    addict: ICONS.addict.match(/<g.*<\/g>/)[0],
  };
  const cut = (id, v) => {
    const all = 'x="0" y="0" width="100" height="100"', bar = (y, h) => `<rect x="0" y="${n(y)}" width="100" height="${n(h)}"/>`;
    // the last filled step goes on to the top, over the empty part: no cut at its edge, not even a hairline
    const steps = Array.from({ length: v }, (_, i) => { const y = i === v - 1 ? 0 : 100 + GAP - (i + 1) * STEP; return bar(y, 100 - i * STEP - y); }).join('');
    return url(`${SVG}<mask id="m" maskUnits="userSpaceOnUse" ${all}><rect ${all} fill="#fff"/>`
      + `${icon(id, '#000', ICON_W + 2 * GAP / K)}<g transform="translate(${IN} ${IN}) scale(${K})">${holes[id] ?? ''}</g></mask>`
      + `<g mask="url(#m)">${steps}</g>${icon(id, '#000', ICON_W)}</svg>`);
  };
  // The value is a class (.v1 … .vN): the colour of the filled part (--lv1 … --lvN, base.css) and its height, with a
  // pixel more that sticks out below (card.css): rounded, it left a line of the empty colour at the bottom.
  const values = Array.from({ length: STAT_MAX }, (_, i) => i + 1);
  const drawn = (id, colour, w) => url(`${SVG}${icon(id, colour, w)}</svg>`);
  // The bar, or its stripes when the value is estimated, under the icon's colour, dark on the light theme and white on
  // the dark one (an image cannot follow light-dark(): the rules are written once per theme).
  const BAR = 'linear-gradient(currentColor,currentColor)';
  const STRIPES = 'repeating-linear-gradient(-45deg,currentColor 0 1.1cqw,color-mix(in srgb,currentColor 45%,transparent) 1.1cqw 2.2cqw)';
  const paint = (root, colour) => STATS.map(({ id }) => {
    const ic = drawn(id, colour, ICON_W + GAP / K);
    return `${root}.st-${id}::before{background-image:${ic},${BAR}}${root}.st-${id}.est::before{background-image:${ic},${STRIPES}}`;
  }).join('');
  const css = STATS.map(({ id }) => `.st-${id}.off::after{-webkit-mask-image:${drawn(id, '#000', ICON_W)};mask-image:${drawn(id, '#000', ICON_W)}}`
    + values.map(v => `.st-${id}.v${v}::before{-webkit-mask-image:${cut(id, v)};mask-image:${cut(id, v)}}`).join('')).join('')
    + paint('', '#2b1d12') + paint(':root[data-mode=dark] ', '#fff')
    + `@media (prefers-color-scheme:dark){${paint(':root:not([data-mode=light]) ', '#fff')}}`
    + values.map(v => `.st.v${v}::before{color:var(--lv${v});background-size:100% 100%,100% calc(${n(v * STEP - GAP)}% + 1px)}`).join('');
  // At the end of the body, not in the head: the stylesheets are in the body (index.html, after the start screen), and
  // these rules must come after card.css, whose `mask` and `background` shorthands would reset their images.
  document.body.insertAdjacentHTML('beforeend', `<style>${css}${hexRules()}</style>`);
}

/** The hexagons of the Rare and Epic panels (card.css, --hexes), in the rarity's colour as base.css gives it (read
 *  from the page: the colours are written only there; those two are the same in both themes). A bitmap drawn here,
 *  5 times the tile (sharp up to a 350 px card at 3x): an SVG image was drawn again at every frame on the Epic's back
 *  wall, which moves and changes scale with the carried card; a bitmap is only moved. */
function hexRules() {
  const probe = document.createElement('i'), cv = document.createElement('canvas'), k = 5;
  document.documentElement.append(probe);
  cv.width = Math.round(17.32 * k); cv.height = 30 * k;
  const g = cv.getContext('2d');
  const css = [2, 3].map(r => {
    probe.style.color = RARITIES[r].color;
    g.setTransform(cv.width / 17.32, 0, 0, cv.height / 30, 0, 0);
    g.clearRect(0, 0, 17.32, 30);
    g.strokeStyle = getComputedStyle(probe).color;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(8.66, 0); g.lineTo(17.32, 5); g.lineTo(17.32, 15); g.lineTo(8.66, 20); g.lineTo(0, 15); g.lineTo(0, 5); g.closePath();
    g.moveTo(8.66, 20); g.lineTo(8.66, 30);
    g.stroke();
    return `.r-${r}{--hexes:url("${cv.toDataURL('image/png')}")}`;
  }).join('');
  probe.remove();
  return css;
}

/** The square of statistic `id` at value v. more: what else goes in it. */
export const statSquare = (id, v, est = false, more = '', cls = '') => `<b class="st st-${id} v${v}${v ? '' : ' off'}${est ? ' est' : ''}${cls}">${more}</b>`;
/** In the run, the dot on a statistic made stronger at the fire (js/run.js cardOf: c.up), one for each point. */
export const upHTML = (c, id) => { const n = c.up?.filter(k => k === id).length; return n ? `<span class="up-dot">${'<i></i>'.repeat(n)}</span>` : ''; };
const statsRow = c => STATS.map(({ id }) => statSquare(id, c.stats[id] || 0, c.est?.includes(id), upHTML(c, id))).join('');

/** Dust about to be spent: what you have, what it costs, what is left (a card to craft, a catalyst to buy). */
export const costHTML = (have, cost) => `<div><span>${t('craft.have')}</span><b>${ICONS.dust}${have}</b></div><div><span>${t('craft.cost')}</span><b class="neg">−${cost}</b></div><div><span>${t('craft.left')}</span><b>${ICONS.dust}${have - cost}</b></div>`;

const UPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', DOWNS = '₀₁₂₃₄₅₆₇₈₉';
const small = (cls, all) => n => `<span class="${cls}">${[...n].map(x => all.indexOf(x)).join('')}</span>`;
/** A formula (C₂H₅NO, ²³⁵U) with its small digits written as plain ones made small (card.css .f-up, .f-down): of the raised and lowered ones Nunito
 *  only has ¹²³, and the phone took the others from another font. */
export const formulaHTML = s => esc(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, small('f-up', UPS)).replace(/[₀₁₂₃₄₅₆₇₈₉]+/g, small('f-down', DOWNS));

/** Front: the molecule from the top, with the rarity in its upper corner and the formula in the lower one; name,
 *  family; statistics (`stats`: their HTML, if not the card's own bars: the buttons of a battle's pile). No serial
 *  number (docs/decisioni.md): the collection is followed in the binder. */
export function front(c, stats = statsRow(c)) {
  const len = [...c.name].length;
  return `<div class="face front"><div class="c-in">
<div class="c-art">${c.rarity === 2 || c.rarity === 3 ? '<i class="c-wall"></i>' : ''}${moleculeSVG(c.mol, 'var(--art)')}<span class="c-form">${formulaHTML(c.formula)}</span>${rarMark(c.rarity, { ver: c.ver, cls: 'c-rar', own: false })}</div>
<div class="c-name" style="--len:${len}">${esc(c.name)}</div><div class="c-fam">${familyName(c.family)}</div>
<div class="c-stats">${stats}</div></div></div>`;
}

/** A chemical name may break after a hyphen, a comma or a closing bracket, and before an opening one; in the middle of
 *  a word only if it still does not fit (card.css, overflow-wrap). */
const breakable = name => esc(name).replace(/([-,)\]])(?!\s)/g, '$1<wbr>').replace(/(?<=\S)([([])/g, '<wbr>$1');

export function info(c) {
  return `<div class="face b info"><div class="c-in"><h4>${breakable(c.full || c.name)}</h4><p>${esc(c.desc)}</p>
<h5>${t('card.where')}</h5><p>${esc(c.where)}</p></div></div>`;
}

// The back's font size, in cqw (of the card, so what fits at one width fits at all): as card.css has it, and the least
// it shrinks to, about 10 px on the narrowest phone's card (211 px).
const BACK_FONT = 6, BACK_MIN = 4.6;

/** Shrink the text of a card's back until it all shows (it does not scroll). Once for each card drawn, as it is first
 *  turned: it reads the layout, so never while a card moves. */
export function fitBack(card) {
  const box = card?.querySelector('.info .c-in');
  if (!box || box.dataset.fit) return;
  box.dataset.fit = '1';
  const last = box.lastElementChild, end = box.clientHeight - parseFloat(getComputedStyle(box).paddingBottom);
  for (let size = BACK_FONT; size > BACK_MIN && last.offsetTop + last.offsetHeight > end;) {
    size = Math.max(BACK_MIN, size - .2);
    box.style.fontSize = `${size.toFixed(1)}cqw`;
  }
}

/** The sign of a collection (`cards`: its own), inlaid in its banners: the molecule of the card that has a secret version, as the album draws it
 *  (nothing there says that it has one); the packs' hexagon if none has. */
export const signOf = cards => { const c = cards.find(c => SECRETS[c.id]); return c?.mol ? moleculeSVG(c.mol, 'currentColor') : ICONS.hex; };

export const cover = () => `<div class="face b cover">${ICONS.hex}</div>`;

/**
 * Full card. mode 'album': front + info back. mode 'deal': cover first, front on flip.
 * mode 'flat': the front only, with no 3D turn, for cards that never turn (a grid's, the hand's, the pile's, a card
 * face up on a battle's field: no back to lay out, no compositing layer for each face). `stats`: as for front(), flat only.
 */
export function cardHTML(c, { mode = 'album', tag = 'div', attrs = '', stats } = {}) {
  const R = RARITIES[c.rarity], look = lookOf(c);
  if (mode === 'flat') return `<${tag} class="tcard flat ${look}" style="--rc:${R.color}" ${attrs}>${front(c, stats)}</${tag}>`;
  const faces = mode === 'deal'
    ? front(c).replace('face front', 'face b front') + cover().replace('face b cover', 'face cover')
    : front(c) + info(c);
  return `<${tag} class="tcard ${look}" style="--rc:${R.color}" ${attrs}><div class="in">${faces}</div></${tag}>`;
}

/** Missing card. With `rarity` (detail carousel) it also shows the rarity's border and symbol, faded. */
export const missingHTML = (c, rarity = false) => rarity
  ? `<div class="miss rar" style="--rc:${RARITIES[c.rarity].color}">${ICONS.hex}<b>${pad3(c.id)}</b>${rarMark(c.rarity, { cls: 'c-rar', own: false })}</div>`
  : `<div class="miss">${ICONS.hex}<b>${pad3(c.id)}</b></div>`;

/* ---- the collections' names ---- */
/** The collections with a logo of their own instead of a plain name: logos/<set>-<language>.svg on two lines, for the pack, and -line.svg on one (tools/logos.py). */
const LOGOS = [1];
const logoURL = (set, one = false) => LOGOS.includes(set) ? `logos/${set}-${lang}${one ? '-line' : ''}.svg` : '';
/** A collection's name on one line: its logo, or its words. */
export const setNameHTML = set => LOGOS.includes(set) ? `<img class="lg" src="${logoURL(set, true)}" width="352" height="50" alt="${esc(t('set.' + set))}">` : esc(t('set.' + set));
/** What is written on a large pack of a collection, for packText(): the band, the name, the logo. */
export const packLabelOf = (set, band) => `${band}\n${t('set.' + set)}\n${logoURL(set)}`;

/**
 * What is written on the large pack, from its `label` (the band's text and, on the lines after it, the collection's name and the file of its logo, if
 * it has one): { band, lines, size, logo }. The
 * name is on two lines, `small` the short words before the last one ("di"); size: of its letters, in hundredths of the pack's width, smaller for a name
 * that would not fit. For the page (packHTML) and for the picture that breaks (paint.js packArt), which must look the same.
 */
export function packText(label) {
  const [band, name = '', logo = ''] = label.split('\n'), words = name.split(' ').filter(Boolean), last = words.pop(), small = [];
  if (!last) return { band, lines: [], size: 0, logo };
  while (words.length > 1 && words.at(-1).length < 4) small.unshift(words.pop());
  const lines = [...(words.length ? [{ small: '', big: words.join(' ') }] : []), { small: small.join(' '), big: last }];
  const wide = Math.max(...lines.map(l => l.big.length + (l.small ? .6 * l.small.length + .5 : 0)));
  return { band, lines, size: +Math.min(16.6, 145 / wide).toFixed(1), logo };
}
/** A pack; with a `label` (packText), the large one: its symbol inlaid, the collection's name over it and the band. */
export function packHTML(label = '') {
  if (!label) return `<div class="pack">${ICONS.hex}</div>`;
  const { band, lines, size, logo } = packText(label);
  const name = logo ? `<img class="pk-lg" src="${logo}" width="352" height="224" alt="">`
    : `<span class="pk-nm" style="font-size:${size}cqw">${lines.map(l => `<span>${l.small ? `<small>${esc(l.small)}</small> ` : ''}${esc(l.big)}</span>`).join('')}</span>`;
  return `<div class="pack named">${ICONS.hex}<span class="band">${band}</span>${name}</div>`;
}
/** A pack to win, to be carried with the finger (drag.js holdPacks()). shade: with a shadow of its own under it, that parts from it as it rises. */
export const heldPackHTML = (shade = false) => `<span class="pk-hold">${shade ? '<i class="pk-under"></i>' : ''}<span class="pk-lean">${packHTML()}</span></span>`;

/* ---- parallax of the Epic and Legendary molecule (card.css) ---- */
// A plane at height z over a card turned by θ is seen moved by z·tan θ on the card: the molecule (--mol-z) and the
// Epic's back wall (--wall-z), from the card's angles (degrees: ax around the horizontal axis, ay around the
// vertical one). Capped, as a tilt of ~27°: the wall is made that much larger than its window.
const TAN_MAX = .5;
const tanOf = deg => Math.max(-TAN_MAX, Math.min(TAN_MAX, Math.tan(deg * Math.PI / 180)));
const n3 = v => +v.toFixed(3);

/**
 * The inline styles that set the parallax for the angles: { mol: {translate, filter?}, wall: {translate} }. The
 * Legendary's molecule also casts its shadow on the card, which stays on the card's plane: the light's direction where
 * the card is (`light`, sun.js ray(); without it the molecule's own --sx, --sy, from sun.js aim()) less the molecule's
 * own move. Written as plain values from JS, never as custom properties that change: a change of custom property
 * repaints an element with an image (the wall), even on its own layer.
 */
export function leanStyle(legend, ax, ay, light = null) {
  const tx = tanOf(ax), ty = tanOf(ay);
  const mol = { translate: `calc(var(--mol-z) * ${n3(ty)}) calc(var(--mol-z) * ${n3(-tx)})` };
  if (legend) {
    const lx = light ? n3(light.x - ty) : `(var(--sx) + ${n3(-ty)})`, ly = light ? n3(light.y + tx) : `(var(--sy) + ${n3(tx)})`;
    mol.filter = `drop-shadow(0 0 var(--mol-near,2cqw) var(--mol-glow)) drop-shadow(calc(var(--mol-z) * ${lx}) calc(var(--mol-z) * ${ly}) var(--mol-far,1.4cqw) var(--mol-shade))`;
  }
  return { mol, wall: { translate: `calc(var(--wall-z) * ${n3(ty)}) calc(var(--wall-z) * ${n3(-tx)})` } };
}

/** Lean the molecule (and wall) of a card's panel `art` (.c-art of an Epic or Legendary card); 0, 0 puts it back.
 *  `light`: as for leanStyle(). The light counts only by hundredths (the shadow moves by a third of a pixel): it
 *  changes a little with every pixel a card moves, and each change paints the molecule again (its filter). */
const leaning = new WeakMap(); // panel -> the angles' key it was last set to (nothing written when unchanged)
const n2 = v => Math.round(v * 100);
export function lean(art, ax, ay, light = null) {
  const key = `${n3(tanOf(ax))},${n3(tanOf(ay))}${light ? `,${n2(light.x)},${n2(light.y)}` : ''}`;
  if ((leaning.get(art) ?? '0,0') === key) return;
  leaning.set(art, key);
  const L = leanStyle(!!art.closest('.r-4'), ax, ay, light), mol = art.querySelector(':scope>svg'), wall = art.querySelector('.c-wall');
  if (mol) Object.assign(mol.style, L.mol);
  if (wall) Object.assign(wall.style, L.wall);
}

/* ---- the sheen of Epic and Legendary cards in a grid (card.css) ---- */
// Only the cards on screen shine (.lit): the others are paused. Measured: a card laid out just off screen (the margin
// of content-visibility) does not get its sheen on the compositor, and its animation, run by the page instead, drew
// it and split the whole page into layers again at every frame, for as long as the grid was there (even under the
// card detail). A paused animation asks for no frames.
let shineIO = null;
const shining = new WeakSet();
/** Watch the shining cards of a grid just (re)built: call it after every change of its HTML. */
export function watchShine(root) {
  if (typeof IntersectionObserver === 'undefined') return;
  shineIO ??= new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('lit', e.isIntersecting); });
  for (const c of root.querySelectorAll('.tcard.r-3, .tcard.r-4')) if (!shining.has(c)) { shining.add(c); shineIO.observe(c); }
}
