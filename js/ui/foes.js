// The drawings of the bosses: each its own headgear, white on their gold tile (.foe-ic, and the tile of the battles' list:
// duel.css). The other opponents have none (''): the number of the battle in the list, and only the name elsewhere.

// Plain shapes, told apart by their outline, to be read at 24px too. 64x64; .cut: the tile's dark colour.
const ART = {
  // Don Ciminiera: a fedora, with its pinched crown
  chimney: '<path d="M13.5 46 18 19.5C19.5 11 23 7.5 27 8.5c2.3.6 3.3 2 5 2s2.7-1.4 5-2c4-1 7.5 2.5 9 11L50.5 46z"/><path class="cut" d="M15.7 33c5 1.8 10.3 2.6 16.3 2.6S43.3 34.8 48.3 33L50.5 46h-37z"/><path d="M4.3 40.5C10 44.3 20 46 32 46s22-1.7 27.7-5.5c1.5-1 3.3.2 3 2C61.3 51 49.5 56.5 32 56.5S2.7 51 1.3 42.5c-.3-1.8 1.5-3 3-2z"/>',
  // Baronessa Nicotina: a tiara with its pearls
  nicotine: '<path d="M8 24.5 18 35l3-16 7 14.5L32 15l4 18.5L43 19l3 16 10-10.5L51.5 45h-39z"/><circle cx="7.5" cy="21.5" r="4"/><circle cx="20.5" cy="15.5" r="4"/><circle cx="32" cy="10.5" r="4.5"/><circle cx="43.5" cy="15.5" r="4"/><circle cx="56.5" cy="21.5" r="4"/><rect class="cut" x="11.5" y="48" width="41" height="8.5" rx="4"/>',
  // Lord Posacenere: a bowler, with its curled brim
  ashtray: '<path d="M13 46V29.5C13 16.5 21 8 32 8s19 8.5 19 21.5V46z"/><path class="cut" d="M13 34h38v11H13z"/><path d="M3 40.5c0-3.4 4.7-4 6-.8 1.1 2.7 2.8 4.3 6 4.3h34c3.2 0 4.9-1.6 6-4.3 1.3-3.2 6-2.6 6 .8C61 49.5 55.5 55 47 55H17C8.5 55 3 49.5 3 40.5z"/>',
  // the Count of Montecicco: a top hat
  count: '<path d="M15 10.5c0-2.5 2-4.5 4.5-4.5h25c2.5 0 4.5 2 4.5 4.5L46.8 48H17.2z"/><path class="cut" d="M16.6 35h30.8l-.6 9.5H17.2z"/><rect x="3" y="46.5" width="58" height="10.5" rx="5.25"/>',
};

/** The drawing of opponent `id`, or '' (its name is always beside it: hidden from screen readers). */
export const foeArt = id => ART[id] ? `<svg class="foe-art" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${ART[id]}</svg>` : '';
/** The same on its small gold tile, for the end of a battle. */
export const foeTile = id => ART[id] ? `<i class="foe-ic">${foeArt(id)}</i>` : '';
