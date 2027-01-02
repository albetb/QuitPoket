// The drawings of the opponents, in the colour of the text around them. The bosses: each its own headgear. The other nine: a sign
// of their family. Both in the battles' list (duel.css .bt) and behind the scoreboard at the end of a battle (fight.css .es).

// One flat shape each, told apart by its outline, to be read at 24px too and cut off in the list: what tells it is in the middle.
// 64x64, round corners, one colour. The details are holes (fill-rule evenodd) or gaps, never a second colour: behind there is a gradient.
const ART = {
  // Every hat in two or three full pieces, the brim a little apart from the crown, and the crown in the middle of it.
  // Don Ciminiera: a fedora, with its pinched crown
  chimney: '<path d="M16.6 32.5C17.3 24 18.6 17.5 20.6 12.6C22.2 8.7 25.4 7.8 28.5 9.4C30.9 10.6 33.1 10.6 35.5 9.4C38.6 7.8 41.8 8.7 43.4 12.6C45.4 17.5 46.7 24 47.4 32.5C42.6 34.3 37.5 35.2 32 35.2S21.4 34.3 16.6 32.5z"/><path d="M4.6 36.2C12.5 39.6 21.5 41 32 41S51.5 39.6 59.4 36.2C62.2 35 64 37.2 62.5 39.7C58 46.9 46.5 51.5 32 51.5S6 46.9 1.5 39.7C0 37.2 1.8 35 4.6 36.2z"/>',
  // Baronessa Nicotina: a tiara with three points, over its arched band
  nicotine: '<path stroke="currentColor" stroke-linejoin="round" stroke-width="3.6" d="M11.2 41.5L6.5 20C10.5 26 15.5 28 20.5 25.8C26 23.3 29.8 17.5 32 10.5C34.2 17.5 38 23.3 43.5 25.8C48.5 28 53.5 26 57.5 20L52.8 41.5C46.5 38.4 39.5 37 32 37S17.5 38.4 11.2 41.5z"/><path d="M11.5 48C17.5 45.4 24.5 44.2 32 44.2S46.5 45.4 52.5 48C56.5 49.7 54.4 55.9 50.1 54.4C44.6 52.3 38.5 51.4 32 51.4S19.4 52.3 13.9 54.4C9.6 55.9 7.5 49.7 11.5 48z"/>',
  // Lord Posacenere: a top hat
  ashtray: '<path d="M14.8 10.2C14.6 8.6 15.6 7.5 17.2 7.3C22 6.7 27 6.5 32 6.5S42 6.7 46.8 7.3C48.4 7.5 49.4 8.6 49.2 10.2C47.9 18 47.3 26 47.2 35C42.5 36.6 37.4 37.4 32 37.4S21.5 36.6 16.8 35C16.7 26 16.1 18 14.8 10.2z"/><path d="M7.6 39.5C14.5 42.1 22.5 43.2 32 43.2S49.5 42.1 56.4 39.5C59.4 38.4 62 40.2 61.4 43.2C60.2 49 48 53 32 53S3.8 49 2.6 43.2C2 40.2 4.6 38.4 7.6 39.5z"/>',
  // the Count of Montecicco: a hat with a plume
  count: '<path d="M18.5 33.4C17.7 21 22.8 14 32 14S46.3 21 45.5 33.4C41 34.9 36.7 35.4 32 35.4S23 34.9 18.5 33.4z"/><path d="M4.6 36.2C12.5 39.6 21.5 41 32 41S51.5 39.6 59.4 36.2C62.2 35 64 37.2 62.5 39.7C58 46.9 46.5 51.5 32 51.5S6 46.9 1.5 39.7C0 37.2 1.8 35 4.6 36.2z"/><path d="M48.6 32.6C46.2 23 46.6 11.5 53 6C56.6 2.9 61.6 3.6 63.4 7.6C63.9 9 63 10.2 61.6 10.3C59.8 10.5 59.4 12 59.6 14.4C60.2 22 56 29.3 48.6 32.6z"/>',
  // The bosses of the run (js/run.js). Madama Brace: a fan, its ribs apart
  ember: '<path d="M32 55.5a4 4 0 0 1-3.8-2.7L24.7 42.5a23 23 0 0 1 14.6 0L35.8 52.8A4 4 0 0 1 32 55.5z"/><path d="M21.2 38.8L8.9 24.5c-1.7-2-1.5-5.1.7-6.7C12 16 14.5 14.3 17.2 13c2.4-1.2 5.2-.1 6.2 2.4l6.3 19.5a27 27 0 0 0-8.5 3.9z"/><path d="M34.3 34.9l6.3-19.5c1-2.5 3.8-3.6 6.2-2.4 2.7 1.3 5.2 3 7.6 4.8 2.2 1.6 2.4 4.7.7 6.7L42.8 38.8a27 27 0 0 0-8.5-3.9z"/><path d="M27.5 11.8c-.4-2.3 1.3-4.3 3.6-4.3h1.8c2.3 0 4 2 3.6 4.3L32.7 30h-1.4z"/>',
  // Mastro Cenere: a heap, and what still smokes
  heap: '<path fill-rule="evenodd" d="M27.3 22.5c2.2-3.6 7.2-3.6 9.4 0l22.5 28.3C62 54.5 59.3 58.5 55 58.5H9c-4.3 0-7-4-4.2-7.7zM31.5 29.5c-.8-.9-2.3-.8-2.9.2l-8 11.8c-1 1.5.8 3.3 2.3 2.3l4.2-2.8 4.3 4a2 2 0 0 0 2.7 0l3.8-3.5 4.7 3.1c1.5 1 3.3-.9 2.2-2.4z"/><circle cx="33" cy="11" r="4.5"/><circle cx="41.5" cy="5.8" r="3"/><circle cx="24.5" cy="7.5" r="2.5"/>',
  // Contessa Catramina: a crown, dripping
  tarlady: '<path d="M6.5 12.5c0-2.3 2.7-3.5 4.4-1.9L21.5 20l8-13.3c1.1-1.9 3.9-1.9 5 0l8 13.3 10.6-9.4c1.7-1.6 4.4-.4 4.4 1.9V40a5 5 0 0 1-10 0v-1.5a2.2 2.2 0 0 0-4.4 0V52a5.5 5.5 0 0 1-11 0V38.5a2.2 2.2 0 0 0-4.4 0V44a5 5 0 0 1-10 0v-5.5a2.2 2.2 0 0 0-4.4 0A3.4 3.4 0 0 1 6.5 38z"/><path d="M53.8 47.5c1.9 3 3.7 4.8 3.7 7.4a4.4 4.4 0 0 1-8.8 0c0-2.6 1.8-4.4 3.7-7.4.3-.5 1.1-.5 1.4 0z"/>',
  // Dottor Condensa: the square hat of who has studied
  dew: '<path d="M29.8 11.6a5 5 0 0 1 4.4 0l25.6 12.5c2.3 1.1 2.3 4.4 0 5.5L34.2 42a5 5 0 0 1-4.4 0L4.2 29.6c-2.3-1.1-2.3-4.4 0-5.5z"/><path d="M14 38.5l13.8 6.7a9.6 9.6 0 0 0 8.4 0L50 38.5v8.3C50 52 42 56 32 56s-18-4-18-9.2z"/><path d="M55.7 34.5l3-1.5v10.5c1.9 2.8 2.8 4.7 2.8 6.7a4.3 4.3 0 0 1-8.6 0c0-2 .9-3.9 2.8-6.7z"/>',
  // Re Mozzicone: a king's crown, closed on top
  butt: '<path fill-rule="evenodd" d="M29.5 4h5v4h4v4.8h-4v3.4C45 17.2 58 22 58 33c0 4.5-2.2 8.3-4.5 11.5-6-2.3-13.5-3.5-21.5-3.5s-15.5 1.2-21.5 3.5C8.2 41.3 6 37.5 6 33c0-11 13-15.8 23.5-16.8v-3.4h-4V8h4zM26.5 22c-7 1.6-14.5 5-14.5 11 0 1.5.3 2.8.8 4.1 3.6-1.1 7.5-1.8 11.7-2.2-.3-4.6.2-9 2-12.9zM37.5 22c1.8 3.9 2.3 8.3 2 12.9 4.2.4 8.1 1.1 11.7 2.2.5-1.3.8-2.6.8-4.1 0-6-7.5-9.4-14.5-11z"/><path d="M11.5 50.5C17.5 47.5 24.5 46 32 46s14.5 1.5 20.5 4.5c4 1.7 1.9 7.9-2.4 6.4C44.6 54.8 38.5 53.5 32 53.5s-12.6 1.3-18.1 3.4c-4.3 1.5-6.4-4.7-2.4-6.4z"/>',
  // L'Ultima Boccata: smoke that curls up
  lastpuff: '<path fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" d="M9 55c13 3.5 41 4.5 46-13 3.5-13-7.5-22.5-18.5-20.5-9 1.7-13.5 11-8.5 17 4 4.7 11.5 2.5 12-2.5"/><circle cx="22" cy="12" r="5.5"/><circle cx="12" cy="24" r="3.8"/><circle cx="35.5" cy="6.5" r="3"/>',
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

/** The drawing of any opponent. */
export const foeSign = id => draw(ART[id] || SIGNS[id]);
/** The drawing of boss `id`, or '' for the others (its name is always beside it: hidden from screen readers). */
export const foeArt = id => ART[id] ? draw(ART[id]) : '';

// Two people, one behind the other: full shapes, as the signs above ("Sfida un amico", ui/duel.js, and its end). The one behind is paler, and the line of
// the colour behind it (--card) around the one in front keeps them apart.
export const FRIENDS = '<svg viewBox="0 2.5 64 64" fill="currentColor" aria-hidden="true"><g opacity=".5"><circle cx="43" cy="20" r="9"/><path d="M24.5 54C24.5 41 32.6 33 43 33S61.5 41 61.5 54a4 4 0 0 1-4 4H28.5a4 4 0 0 1-4-4z"/></g>'
  + '<g stroke="var(--card)" stroke-width="7" stroke-linejoin="round" paint-order="stroke"><circle cx="23" cy="21.5" r="10.5"/><path d="M2 54C2 43.4 11.2 36.5 23 36.5S44 43.4 44 54a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z"/></g></svg>';
