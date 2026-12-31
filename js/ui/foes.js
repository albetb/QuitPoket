// The drawings of the opponents: white symbols on their gold tile (.foe-ic, and the tile of the battles' list: duel.css).
// Only the Count has one: whoever has none ('') keeps the number of the battle in the list, and only the name
// elsewhere. A new drawing: 64x64, .cut for the tile's dark parts.

// The Count is a cigarette end himself: its filter band, top hat, domino mask and cloak. .cut: the tile's dark colour.
const ART = {
  count: '<path class="cut" opacity=".6" d="M19 30.5 5.5 39c2.8 7 2.3 15-2 22.5h57c-4.3-7.5-4.8-15.5-2-22.5L45 30.5z"/>'
    + '<path d="M19 27h26v30.5c0 2.2-1.8 4-4 4H23c-2.2 0-4-1.8-4-4z"/><path class="cut" opacity=".5" d="M19 50.5h26v3H19z"/>'
    + '<path class="cut" d="M16.5 31h31v3.2c0 5-3.2 8.3-7.6 8.3-4.6 0-5.4-3.8-7.9-3.8s-3.3 3.8-7.9 3.8c-4.4 0-7.6-3.3-7.6-8.3z"/><circle cx="24.7" cy="36" r="2.7"/><circle cx="39.3" cy="36" r="2.7"/>'
    + '<g transform="rotate(-9 32 24)"><path d="M19.5 7.5c-.1-1.9 1.4-3.5 3.3-3.5h18.4c1.9 0 3.4 1.6 3.3 3.5L43.5 22h-23z"/><path class="cut" d="M20.2 15.5h23.6l-.4 6.5H20.6z"/><rect x="9.5" y="20.5" width="45" height="7" rx="3.5"/></g>',
};

/** The drawing of opponent `id`, or '' (its name is always beside it: hidden from screen readers). */
export const foeArt = id => ART[id] ? `<svg class="foe-art" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${ART[id]}</svg>` : '';
/** The same on its small gold tile, for the battle and its end. */
export const foeTile = id => ART[id] ? `<i class="foe-ic">${foeArt(id)}</i>` : '';
