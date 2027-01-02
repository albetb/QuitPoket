// The drawings of the run (ui/run.js): the symbols of its catalysts and of the enemies' powers (js/relics.js), as those of the collection
// (ui/catalysts.js SYMBOLS: one line, 24 x 24, told apart at 14 px), its rooms and the coin. The bosses' signs are in foes.js.
import { addSymbols } from './catalysts.js';
import { svg } from './icons.js';

export const RUN_SYMBOLS = {
  // Common
  scintilla: '<path d="M12 2.5v6M12 15.5v6M2.5 12h6M15.5 12h6"/><path d="M5.5 5.5l2.6 2.6M15.9 15.9l2.6 2.6M18.5 5.5l-2.6 2.6M8.1 15.9l-2.6 2.6"/>',
  sedimento: '<path d="M4 4v14.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V4"/><path d="M4 15.5h16M8.5 18.3h.1M12 18.3h.1M15.5 18.3h.1M9 6.5v4M15 4.5v4"/>',
  battito: '<path d="M2.5 12.5h4.3l2.4-6.5 4.3 12 2.7-7.5 1.3 2h4"/>',
  vizio: '<circle cx="8.3" cy="8.3" r="5.3"/><circle cx="15.7" cy="15.7" r="5.3"/>',
  gene: '<path d="M7 2.5c0 7.5 10 7 10 13.5 0 2.3-.8 4-2 5.5M17 2.5c0 7.5-10 7-10 13.5 0 2.3.8 4 2 5.5"/><path d="M8.3 6h7.4M8.3 18h7.4"/>',
  scorza: '<path d="M12 2.8l7.8 2.9v6c0 4.9-3.3 8-7.8 9.5-4.5-1.5-7.8-4.6-7.8-9.5v-6z"/>',
  spiccioli: '<ellipse cx="9.5" cy="6.5" rx="6.5" ry="3"/><path d="M3 6.5v5c0 1.7 2.9 3 6.5 3"/><ellipse cx="14.5" cy="14.5" rx="6.5" ry="3"/><path d="M8 14.5v3.5c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3v-3.5"/>',
  tessera: '<rect x="2.5" y="5" width="19" height="14" rx="2.6"/><path d="M2.5 9.8h19M6.5 15h4"/>',
  // Uncommon
  riscatto: '<path d="M4 7.5v5.5h5.5"/><path d="M4.6 13A8 8 0 1 0 7 6.3L4 9"/>',
  fiato: '<path d="M12 21.2A9.2 9.2 0 1 0 2.8 12"/><path d="M12 6.5V12l3.5 2.5"/><path d="M3.5 16.2h.1M6.2 19.3h.1"/>',
  retrogusto: '<path d="M4 9h16M4 15h16"/><path d="M12 19.5v2M12 2.5v2"/>',
  brace: '<path d="M4 20.5l16-5M4 15.5l16 5"/><path d="M12 2.8c.3 2.7 4 3.9 4 7.2a4 4 0 0 1-8 0c0-1.6 1-2.4 1.6-3.4.9.9 1.7.9 2-.2.2-1.1-.1-2.1.4-3.6z"/>',
  purezza: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M12 8l4 4-4 4-4-4z"/>',
  ruota: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.6"/><path d="M12 10.4V3M13.4 12.8l6.4 3.7M10.6 12.8l-6.4 3.7"/>',
  setaccio: '<path d="M2.8 8.5h18.4a9.2 9.2 0 0 1-18.4 0z"/><path d="M8 8.5v8M12 8.5v9M16 8.5v8M4 13h16"/>',
  doppiofondo: '<path d="M3 8.5l2.2-4h13.6l2.2 4v11H3zM3 8.5h18"/><path d="M3 15h18M10.5 11.7h3"/>',
  interessi: '<path d="M3 20.5h18M6 20.5v-4M12 20.5V12M18 20.5V7"/><path d="M4.5 10.5l5-4.5 3 2 5-5"/>',
  // Rare
  testardo: '<path d="M4 20.5V9.5a3 3 0 0 1 6 0v5.5a2 2 0 0 0 4 0V9.5a3 3 0 0 1 6 0v11"/>',
  antidoto: '<path d="M9 2.8h6v4.4a7 7 0 1 1-6 0z"/><path d="M12 11v6M9 14h6"/>',
  risveglio: '<path d="M2.5 13s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="13" r="2.6"/><path d="M12 1.8V4M5.2 3.6l1.3 2M18.8 3.6l-1.3 2"/>',
  concentrato: '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  reagente: '<path d="M6 2.8h4M7 2.8v14.4a2.6 2.6 0 0 0 5.2 0"/><path d="M14 2.8h4M12 2.8v14.4M17 2.8v14.4a2.6 2.6 0 0 1-5 0"/><path d="M7 11h10"/>',
  stagionatura: '<ellipse cx="12" cy="5" rx="6" ry="2.3"/><path d="M6 5c-1.8 4.5-1.8 9.5 0 14M18 5c1.8 4.5 1.8 9.5 0 14"/><path d="M6 19c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3M4.8 9.5h14.4M4.8 14.5h14.4"/>',
  mantice: '<path d="M3 6.5L14 4v16L3 17.5z"/><path d="M6.7 6v12M10.3 5v14M14 12h7.5M18 8.5l3.5 3.5-3.5 3.5"/>',
  // Epic
  vita: '<path d="M12 20.8S3 15.4 3 9.2A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9 2.6c0 6.2-9 11.6-9 11.6z"/><path d="M12 9.5v6M9 12.5h6"/>',
  insegna: '<rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7 12h10M7 2.5v1.8M12 2.5v1.8M17 2.5v1.8M7 19.7v1.8M12 19.7v1.8M17 19.7v1.8"/>',
  corrosione: '<path d="M3 15.5c2-1.8 3.2-1.8 4.5 0s2.5 1.8 4.5 0 3.2-1.8 4.5 0 2.5 1.8 4.5 0"/><path d="M3 20.5h18M8 3v3.5M12 5.5v4M16 2.8v3.7"/>',
  tuttofare: '<path d="M12 2.8l9 6.6-3.4 10.8H6.4L3 9.4z"/><path d="M12 12.3V2.8M12 12.3l9-2.9M12 12.3l5.6 7.9M12 12.3l-5.6 7.9M12 12.3L3 9.4"/>',
  tiratura: '<rect x="8.5" y="2.8" width="12" height="15.5" rx="2.2"/><path d="M5.6 6.2a2.2 2.2 0 0 0-2.1 2.2v10.4a2.5 2.5 0 0 0 2.5 2.5h8"/><path d="M14.5 7v7M11 10.5h7"/>',
  alchimia: '<circle cx="12" cy="12" r="9.3"/><path d="M12 4.7l6.4 11H5.6z"/><circle cx="12" cy="12.2" r="2.2"/>',
  // Legendary
  corazza: '<path d="M12 2.8l7.8 2.9v6c0 4.9-3.3 8-7.8 9.5-4.5-1.5-7.8-4.6-7.8-9.5v-6z"/><path d="M12 2.8v18.4M4.2 11h15.6"/>',
  freno: '<path d="M8 2.8h8l5.2 5.2v8L16 21.2H8L2.8 16V8z"/><path d="M8 12h8"/>',
  miccia: '<circle cx="9.5" cy="15" r="6.5"/><path d="M14 10.3l2.2-2.2c1.2-1.3 0-2.6.8-3.6.5-.7 1.4-.8 2.2-.4"/><path d="M21.3 2.5v.1M21.5 7v.1M17.8 2v.1"/>',
  clone: '<rect x="2.8" y="5" width="9.4" height="14" rx="2.2"/><rect x="11.8" y="5" width="9.4" height="14" rx="2.2"/><path d="M7.5 9.5v5M16.5 9.5v5"/>',
  filosofale: '<path d="M7 3.5h10l4.3 6L12 21 2.7 9.5z"/><path d="M2.7 9.5h18.6M8.7 9.5L12 21l3.3-11.5L12 3.5z"/>',
  nobilta: '<path d="M3.5 18.5L2.5 7l5.3 4.5L12 4l4.2 7.5L21.5 7l-1 11.5z"/><path d="M7.5 15h9"/>',
  spegnimento: '<path d="M12 2.8v8"/><path d="M6.8 6.2a8.2 8.2 0 1 0 10.4 0"/>',
  // The enemies' powers
  veleno: '<path d="M12 2.8c4.8 0 7.8 3.2 7.8 7.5 0 2.5-1 4.3-2.8 5.4v3a1.8 1.8 0 0 1-1.8 1.8H8.8A1.8 1.8 0 0 1 7 18.7v-3c-1.8-1.1-2.8-2.9-2.8-5.4 0-4.3 3-7.5 7.8-7.5z"/><circle cx="8.8" cy="11" r="1.3"/><circle cx="15.2" cy="11" r="1.3"/><path d="M10.5 20.5v-2.7M13.5 20.5v-2.7"/>',
  furia: '<path d="M13.5 2.5L5 13.5h6L10 21.5l9-11.5h-6.3z"/>',
  vampata: '<path d="M7.5 21c-3-1.3-4.7-3.6-4.7-6.6 0-3.6 2.8-5 3.2-8.4 2 .8 3 2.3 3.1 4.3C11 8.6 11.6 6 10.8 3c4 1.7 6 4.8 6.1 8.3.8-.5 1.2-1.3 1.4-2.3 1.9 1.7 2.9 3.6 2.9 5.9 0 2.8-1.7 4.9-4.4 6.1"/><path d="M12 21.2c-2 0-3.3-1.3-3.3-3.1 0-1.9 1.9-2.7 3-4.8 1.9 1.3 3.6 2.8 3.6 4.9 0 1.8-1.3 3-3.3 3z"/>',
  scorta: '<circle cx="12" cy="7" r="3.4"/><path d="M5.8 20.5c0-4 2.5-6.5 6.2-6.5s6.2 2.5 6.2 6.5"/><path d="M4.8 11.5a2.5 2.5 0 1 1 1-4.8M19.2 11.5a2.5 2.5 0 1 0-1-4.8"/>',
  abitudine: '<path d="M17 2.8l3.5 3.5L17 9.8"/><path d="M20.5 6.3H8a5 5 0 0 0-5 5M7 21.2l-3.5-3.5L7 14.2"/><path d="M3.5 17.7H16a5 5 0 0 0 5-5"/>',
  laccio: '<ellipse cx="12" cy="8.5" rx="8.5" ry="5.7"/><path d="M12 14.2c-2.2 0-3 2-1 3s2.5 3 .5 4"/>',
  valanga: '<path d="M2.8 21L21.2 21M2.8 21V3.5L18.5 18"/><circle cx="14" cy="6.5" r="3.5"/><circle cx="19.7" cy="12.7" r="1.3"/>',
  ruggine: '<path d="M14.8 3.3a5.5 5.5 0 0 0-5 7.6l-6.5 6.5a2.3 2.3 0 0 0 3.3 3.3l6.5-6.5a5.5 5.5 0 0 0 7.3-6.7l-3.2 3.2-3-.8-.8-3z"/>',
  tetto: '<path d="M2.8 11.5L12 3.5l9.2 8"/><path d="M12 21v-9M8.5 15l3.5-3.5 3.5 3.5"/>',
  ladro: '<path d="M2.5 9.5C5 8 8.5 7.5 12 9.3 15.5 7.5 19 8 21.5 9.5c0 4.5-2 7-5 7-2.2 0-3.3-1.5-4.5-1.5s-2.3 1.5-4.5 1.5c-3 0-5-2.5-5-7z"/><path d="M7 12h2.2M14.8 12H17"/>',
};
addSymbols(RUN_SYMBOLS);

/** The coin of the run. */
export const COIN = '<svg class="rn-c" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#c98a12"/><circle cx="12" cy="11.2" r="10" fill="#f4c33c"/><circle cx="12" cy="11.2" r="7.2" fill="none" stroke="#c98a12" stroke-width="1.5"/><path d="M12 6.8l4 2.3v4.4L12 15.8l-4-2.3V9.1z" fill="#c98a12"/></svg>';

/** The life: red, or only its outline when it is lost. */
export const HEART = '<svg class="rn-life" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.8S3 15.4 3 9.2A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9 2.6c0 6.2-9 11.6-9 11.6z"/></svg>';

const full = d => `<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${d}</svg>`;
/** The rooms where nobody fights, in one full shape as the signs of the enemies (foes.js), and the chief's mark. */
export const ROOMS = {
  fire: full('<path fill-rule="evenodd" d="M34 4.5c1 9 12.5 14.5 12.5 27C46.5 40 40 45.5 32 45.5S17.5 40 17.5 31.8c0-6.3 3.3-9.8 5.7-14 .7-1.2 2.3-1 2.7.3.7 2 1.5 3.5 2.7 4.3 2-4.8 1.7-10.8 2.7-17.5.3-1.6 2.4-1.8 2.7-.4zM33 25c-1 2.6-.5 4.5-2 6.7-1.1-.4-1.9-1.1-2.4-2.1-1.8 1.9-3.1 3.6-3.1 6 0 3.4 2.8 5.4 6.4 5.4s6.6-2.3 6.6-5.8c0-4.6-4-6.2-5.5-10.2z"/><path d="M8.3 47.5c.7-2.1 2.9-3.2 5-2.5l42.5 9.8a4 4 0 0 1-2.5 7.6L10.8 52.6a4 4 0 0 1-2.5-5.1z"/><path d="M55.7 47.5c-.7-2.1-2.9-3.2-5-2.5L39.5 47.6l10.7 2.5 3-.7a4 4 0 0 0 2.5-1.9zM24.5 56.3l-10.7-2.5-5.6 1a4 4 0 0 0 2.5 7.6z"/>'),
  chest: full('<path fill-rule="evenodd" d="M15 10h34c6 0 10 4.5 10 10.5V28H39v-2a3 3 0 0 0-3-3h-8a3 3 0 0 0-3 3v2H5v-7.5C5 14.5 9 10 15 10z"/><path fill-rule="evenodd" d="M5 32h20v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5h20v18a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><rect x="29" y="27" width="6" height="9" rx="2"/>'),
  shop: full('<path fill-rule="evenodd" d="M12 6h40a3 3 0 0 1 2.9 2.2L60 26H4L9.1 8.2A3 3 0 0 1 12 6z"/><path d="M4 29h10.5a5.3 5.3 0 0 1-10.5 0zM15.8 29h10.5a5.3 5.3 0 0 1-10.5 0zM26.8 29h10.5a5.3 5.3 0 0 1-10.5 0zM37.8 29h10.5a5.3 5.3 0 0 1-10.5 0zM49.5 29H60a5.3 5.3 0 0 1-10.5 0z"/><path fill-rule="evenodd" d="M9 38h46v17a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4zM15 42v8h16v-8zM37 42v17h11V42z"/>'),
};
/** The small signs of the rooms still to come. */
export const SMALL = {
  fight: svg('<path d="M5 4l11.5 11.5M19 4L7.5 15.5M14 18l4-4M10 18l-4-4M17 17l3 3M7 17l-3 3"/>', 2.2),
  elite: svg('<path d="M4 18L3 7l5 4 4-7 4 7 5-4-1 11z"/>', 2.2),
  fire: svg('<path d="M11.4 3c.5 4 7.4 5.8 7.4 11.3a6.8 6.8 0 0 1-13.6 0c0-1.5.4-2.8 1.2-3.9a2.5 2.5 0 0 0 4.3-1.5c.1-1.9-.8-3.5.7-5.9z"/>', 2.2),
  chest: svg('<path d="M3 11V8.5A3.5 3.5 0 0 1 6.5 5h11A3.5 3.5 0 0 1 21 8.5V11zM3 11v8h18v-8M10 11v3h4v-3"/>', 2.2),
  shop: svg('<path d="M5 8h14l1.5 12.5h-17zM8.5 8V7a3.5 3.5 0 0 1 7 0v1"/>', 2.2),
};
/** The sign of the run: steps going up, and a flag. */
export const SIGN = full('<path d="M4 50a4 4 0 0 1 4-4h10v-8a4 4 0 0 1 4-4h10v-8a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M46 19V5.5c0-1.7 1.8-2.7 3.2-1.8l9 5a2 2 0 0 1 0 3.4L50 16.5V19z"/>');
