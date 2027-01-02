// The line icons: how each one is drawn, and those that more than one module uses. An icon of one module only is there,
// drawn with svg(); the icons of the cards (statistics, dust, tick) are ICONS in card.js.

/** An icon from its shapes `d`, on a 24 × 24 box, in the colour of the text around it. w: the width of its line. */
export const svg = (d, w = 2.2, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;

export const X = svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.6);
export const UNDO = svg('<path d="M5.33 8.36A7.7 7.7 0 1 1 5.52 19.05"/><path d="M11 10.31 5.33 8.36 7.28 2.69"/>', 2.4);
/** The "+", with its line as wide as the place asks. */
export const plus = w => svg('<path d="M12 5v14M5 12h14"/>', w);

/** The arrow of a collection's name that closes and opens its box (turned by the CSS when closed). */
export const DOWN = svg('<path d="M6 9.5l6 6 6-6"/>', 2.8);
