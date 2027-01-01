// The drawings of the opponents, in the colour of the text around them. The bosses: each its own headgear, in the battles' list and
// behind the scoreboard at the end of a battle (fight.css .es). The other nine: a sign of their family, only in the list (duel.css .bt).

// One flat shape each, told apart by its outline, to be read at 24px too and cut off in the list: what tells it is in the middle.
// 64x64, round corners, one colour. The details are holes (fill-rule evenodd) or gaps, never a second colour: behind there is a gradient.
const ART = {
  // Don Ciminiera: a fedora, with its pinched crown
  chimney: '<path stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" d="M17 34 19.6 19.5C21 12 24 9 27.2 9.9c1.9.5 2.9 1.8 4.8 1.8s2.9-1.3 4.8-1.8c3.2-.9 6.2 2.1 7.6 9.6L47 34c-4.7 1.4-9.7 2-15 2s-10.3-.6-15-2z"/><path d="M4.8 38.3C12 42.6 21 44.6 32 44.6s20-2 27.2-6.3c1.9-1.1 4.1.5 3.5 2.7C60.3 50.2 48.6 56 32 56S3.7 50.2 1.3 41c-.6-2.2 1.6-3.8 3.5-2.7z"/>',
  // Baronessa Nicotina: a tiara with its pearls
  nicotine: '<path stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" d="M13 41.5 9.5 27 19 33.5l2.5-13.5L28.5 30.5 32 17l3.5 13.5L42.5 20 45 33.5 54.5 27 51 41.5z"/><circle cx="7.5" cy="20.5" r="4"/><circle cx="20.5" cy="13" r="4"/><circle cx="32" cy="9" r="4.8"/><circle cx="43.5" cy="13" r="4"/><circle cx="56.5" cy="20.5" r="4"/><rect x="11" y="47.5" width="42" height="8.5" rx="4.2"/>',
  // Lord Posacenere: a bowler, with its curled brim
  ashtray: '<path stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" d="M15.3 35.5V29C15.3 18 22.3 10.8 32 10.8S48.7 18 48.7 29v6.5c-5.2 1.3-10.8 1.9-16.7 1.9s-11.5-.6-16.7-1.9z"/><path d="M4.5 37.5c1.8-1.7 4.3-1.3 5.7.7 1.5 2.2 3 3.6 5.8 4.4 4.8 1.4 10 2 16 2s11.2-.6 16-2c2.8-.8 4.3-2.2 5.8-4.4 1.4-2 3.9-2.4 5.7-.7 1.7 1.6 1.8 4 .8 6C57 50 48 54.5 32 54.5S7 50 3.7 43.5c-1-2-.9-4.4.8-6z"/>',
  // the Count of Montecicco: a top hat
  count: '<path stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" d="M15 10.5c-.2-1.3.7-2.3 2-2.3h30c1.3 0 2.2 1 2 2.3-1.1 8-2 16-2.4 25-4.6 1-9.5 1.5-14.6 1.5s-10-.5-14.6-1.5c-.4-9-1.3-17-2.4-25z"/><path d="M8 40.3c7.5 2.4 15.5 3.6 24 3.6s16.5-1.2 24-3.6c3-1 5.8 1.2 5.8 4.2 0 2.2-1.2 4-3.2 4.9C51.5 52.5 42.5 54.5 32 54.5S12.5 52.5 5.4 49.4c-2-.9-3.2-2.7-3.2-4.9 0-3 2.8-5.2 5.8-4.2z"/>',
};

const SIGNS = {
  // La Griglia: a flame
  grill: '<path fill-rule="evenodd" d="M36.5 4.3c1.3 11.7 16.3 18.2 16.3 34.7C52.8 52 43.8 60.5 32 60.5S11.2 52 11.2 39.3c0-8.8 4.6-13.8 8.2-19.5.8-1.3 2.7-1.1 3.2.3 1 2.9 2.1 5 3.9 6.1 2.9-6.6 2.3-14.6 6.8-22.8.9-1.6 3-1 3.2.9zM33.2 33c-1.2 3.6-.6 6.2-2.7 9.2-1.5-.5-2.5-1.5-3.3-2.9-2.5 2.6-4.4 5-4.4 8.3 0 4.9 4 8 9.2 8s9.2-3.2 9.2-8.3c0-6.3-5.8-8.5-8-14.3z"/>',
  // Il Catrame: thick, dripping
  tar: '<path fill-rule="evenodd" d="M9 5h46a4 4 0 0 1 4 4v19a6 6 0 0 1-12 0v-1a2.5 2.5 0 0 0-5 0v22a8.5 8.5 0 0 1-17 0V31a2.5 2.5 0 0 0-5 0v6a7.5 7.5 0 0 1-15 0V9a4 4 0 0 1 4-4zM28.6 38A1.9 1.9 0 0 1 32.4 38L32.4 48A1.9 1.9 0 0 1 28.6 48z"/><path d="M54.5 41.8c2.4 3.7 4.5 6 4.5 9.2a5.5 5.5 0 0 1-11 0c0-3.2 2.1-5.5 4.5-9.2a1.2 1.2 0 0 1 2 0z"/>',
  // I Profumieri: a bottle and its spray
  perfume: '<path fill-rule="evenodd" d="M23 25h20c7.5 0 13 5.5 13 13v7.5c0 7-5 12-12 12H22c-7 0-12-5-12-12V38c0-7.5 5.5-13 13-13zM23 30.5c-4.4 0-7.5 3.1-7.5 7.5v2.8c5.8-3.6 11.7-3.6 17.5 0s11.7 3.6 17.5 0V38c0-4.4-3.1-7.5-7.5-7.5z"/><rect x="27" y="19" width="12" height="4.5" rx="1.5"/><rect x="23.5" y="9.5" width="19" height="8" rx="3"/><circle cx="16.5" cy="13.5" r="2.5"/><circle cx="9" cy="9.5" r="2.5"/><circle cx="9" cy="17.5" r="2.5"/>',
  // Le Aldeidi: a sweet, of burnt sugar
  aldehydes: '<path fill-rule="evenodd" d="M32 15.5a16.5 16.5 0 1 1 0 33 16.5 16.5 0 0 1 0-33zM25.2 36.7A2.1 2.1 0 0 1 21.8 34.3L31.3 20.8A2.1 2.1 0 0 1 34.7 23.2zM32.7 43.2A2.1 2.1 0 0 1 29.3 40.8L38.8 27.3A2.1 2.1 0 0 1 42.2 29.7z"/><path stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M13 32 4 21.5c-1.2 3.8-1 7.2.3 10.5-1.3 3.3-1.5 6.7-.3 10.5z"/><path stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M51 32l9-10.5c1.2 3.8 1 7.2-.3 10.5 1.3 3.3 1.5 6.7.3 10.5z"/>',
  // La Famiglia N: nitrogen with its atoms
  nitro: '<path fill-rule="evenodd" d="M29 17a17 17 0 1 1 0 34 17 17 0 0 1 0-34zM22 42.5h4.6V33.6l6.2 8.9H36.5V25.5H31.9v8.9l-6.2-8.9H22z"/><path fill="none" stroke="currentColor" stroke-width="5" d="M40 23 52 13M43 42l10 7M18 22 10 12"/><circle cx="53" cy="12" r="7.5"/><circle cx="54.5" cy="50" r="6.5"/><circle cx="9" cy="11" r="6"/>',
  // Il Gruppo 1: the danger sign
  group1: '<path fill-rule="evenodd" d="M25.5 9.3c2.9-5 10.1-5 13 0l21.2 36.9c2.9 5-.7 11.3-6.5 11.3H10.8c-5.8 0-9.4-6.3-6.5-11.3zM32 18.5c-2.6 0-4.4 2-4.2 4.5l1.2 13.2c.1 1.6 1.4 2.8 3 2.8s2.9-1.2 3-2.8L36.2 23c.2-2.5-1.6-4.5-4.2-4.5zM32 42.8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
  // La Fabbrica: the building, its chimney and the smoke
  factory: '<path fill-rule="evenodd" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M5.5 57.5V36L18 26.5V36l12.5-9.5V36H41l1.8-18h8.4L53 36h5.5v21.5zM10.5 41.5v10h9.5v-10zM27 41.5v10h9.5v-10zM43.5 41.5v10h9.5v-10z"/><path d="M49 4.5a5 5 0 0 1 3.2 8.8c-.9.8-2 1.2-3.2 1.2H32.5a4 4 0 0 1-.8-7.9 6 6 0 0 1 10-1.6A5 5 0 0 1 49 4.5z"/>',
  // I Metalli Pesanti: an anvil
  metals: '<path fill-rule="evenodd" d="M22 12h36a3 3 0 0 1 3 3v5.5a3 3 0 0 1-2.6 3C51 24.5 46 28.5 46 34.5c0 4.5 2.8 7.2 6.8 9 2.7 1.2 4.2 3.2 4.2 6V52a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3v-2.5c0-2.8 1.5-4.8 4.2-6 4-1.8 6.8-4.5 6.8-8.5 0-2.3-1.3-3.7-3.8-4.2C14.5 28.8 6.7 24.5 3 17.3 2.1 15.6 3.2 14 5 14h14c1 0 1.5-2 3-2zM28 20.9A1.9 1.9 0 0 1 28 17.1L42 17.1A1.9 1.9 0 0 1 42 20.9z"/>',
  // La Nube: a cloud of smoke and its puffs
  cloud: '<path fill-rule="evenodd" d="M17 48.5C8.7 48.5 2.5 42.7 2.5 35.3c0-6.8 4.9-12 11.6-13C15.8 12.8 23.5 6 33 6c8.6 0 15.7 5.4 18.3 13.2 6 1.4 10.2 6.6 10.2 13.1 0 9-7.3 16.2-16.5 16.2zM11.5 34A12 12 0 0 1 27.6 23.7A2 2 0 0 1 26.2 27.5A8 8 0 0 0 15.5 34.3A2 2 0 0 1 11.5 34zM31.1 26.6A11.5 11.5 0 0 1 50.9 24.9A2 2 0 0 1 47.6 27.2A7.5 7.5 0 0 0 34.7 28.3A2 2 0 0 1 31.1 26.6z"/><circle cx="14.5" cy="56" r="4"/><circle cx="25" cy="57" r="2.8"/>',
};

const draw = d => `<svg class="foe-art" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${d}</svg>`;

/** The drawing of any opponent, for the battles' list. */
export const foeSign = id => draw(ART[id] || SIGNS[id]);
/** The drawing of boss `id`, or '' for the others (its name is always beside it: hidden from screen readers). */
export const foeArt = id => ART[id] ? draw(ART[id]) : '';

// Two people, one behind the other: full shapes, as the signs above ("Sfida un amico", ui/duel.js, and its end). The one behind is paler, and the line of
// the colour behind it (--card) around the one in front keeps them apart.
export const FRIENDS = '<svg viewBox="0 2.5 64 64" fill="currentColor" aria-hidden="true"><g opacity=".5"><circle cx="43" cy="20" r="9"/><path d="M24.5 54C24.5 41 32.6 33 43 33S61.5 41 61.5 54a4 4 0 0 1-4 4H28.5a4 4 0 0 1-4-4z"/></g>'
  + '<g stroke="var(--card)" stroke-width="7" stroke-linejoin="round" paint-order="stroke"><circle cx="23" cy="21.5" r="10.5"/><path d="M2 54C2 43.4 11.2 36.5 23 36.5S44 43.4 44 54a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z"/></g></svg>';
