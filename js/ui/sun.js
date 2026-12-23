// The light of the game's objects (docs/animazioni.md, "Ombre"): a sun over the screen, in the middle sideways and
// high up (near the top, so that almost every shadow also falls a little down), `high` px over it. An object `z` px above the ground casts its shadow away from the point
// under the sun, further the further it is from it and the higher it is: (p - sun) * z / high. So the shadows of the
// cards on the left lean left, those low on the screen fall further down, and one right under the sun lies under it,
// a halo all around (the shadow is a little larger than the object, as a point light makes it: 1 + z / high).
// Only the game's objects (cards, packs, the Legendary molecule): the interface keeps its straight drop shadows.
//
// The geometry is pure (tests/sun.test.js). In the page, the box holding an object and its shadow gets the direction
// as two custom properties, --sx and --sy (px of shadow per px of height), written once when it is placed and again
// after a resize or an opening, never at every frame (a custom property changed on a card restyles all of it). The CSS
// turns them into the shadow's translate with each object's own height (--z), and the Legendary molecule into its
// shadow on the card (card.css). What moves every frame (a card carried, flying, in the hand) computes its own
// shadow from ray() and writes the translate itself. A grid's cards have their shadows in one layer (shadeGrid()).

/** x, y: where the sun stands over the screen (shares of its width and height); album: its y in the collection's
 *  card detail, lower, so the shadows there are shorter and do not cover the text under the card; pack: its y for
 *  the pack to open (Pacchetti), lower too, so the pack at rest has a short shadow; reveal: its y for the card taken
 *  out of a pack (and made with dust), a little lower than y for the same reason;
 *  high: its height (px); far: the distance (px) past which a shadow grows no longer (softly), so a wide screen does
 *  not stretch them. The same numbers are in base.css (--sun-high) and in the grids' keyframes (card.css):
 *  tests/sun.test.js checks them. */
export const SUN = { x: .5, y: .12, album: .35, pack: .38, reveal: .25, high: 2200, far: 700 };

/** The height (px) of a card on the battle field: .ft-shade's --z (duel.css), for the cards flown to it. */
export const FIELD_Z = 120;

/** The direction of the shadow of an object whose centre is at p, on a screen w × h: px of shadow per px of height.
 *  `sy`: where the sun is up and down (SUN.y, or SUN.album in the collection). */
export function ray(p, w, h, sy = SUN.y) {
  const dx = p.x - w * SUN.x, dy = p.y - h * sy, d = Math.hypot(dx, dy);
  const k = d > 1e-6 ? SUN.far * Math.tanh(d / SUN.far) / d : 1;
  return { x: dx * k / SUN.high, y: dy * k / SUN.high };
}

/** The shadow's size as a share of the object's, `z` px high (a point light makes it larger). */
export const grow = z => 1 + z / SUN.high;

/* ---- in the page ---- */

/** The screen, as the shadows see it. */
export const screen = () => ({ w: document.documentElement.clientWidth, h: innerHeight });

/** The boxes that hold an object standing still and its shadow, aimed by aimAll(). The carousel (rail.js), the pile
 *  (pile.js) and the hand (hand.js) move theirs and aim them themselves. */
export const AIMED = '.bigpack,.ft-lift,.rv-lift,.rv-gm';

/**
 * Where `el` will be once what moves its boxes around it has stopped: its rect, less the way an ancestor is moved now
 * by an animation that ends (a sheet coming up from under the screen, a tab sliding in). Measured while the sheet was
 * coming up, a shadow was aimed from far below and moved to its place when the sheet stopped.
 */
export function restRect(el) {
  const r = el.getBoundingClientRect();
  let dx = 0, dy = 0;
  for (let a = el.parentElement; a; a = a.parentElement) {
    if (!a.getAnimations().some(n => n.playState === 'running' && isFinite(n.effect?.getComputedTiming().endTime))) continue;
    const t = getComputedStyle(a).transform;
    if (t && t !== 'none') { const m = new DOMMatrix(t); dx += m.m41; dy += m.m42; }
  }
  return dx || dy ? new DOMRect(r.x - dx, r.y - dy, r.width, r.height) : r;
}

/** The sun's y for a box: lower for the pack to open and the card taken out of it. */
const sunOf = el => el.matches('.bigpack') ? SUN.pack : el.matches('.rv-lift,.rv-gm') ? SUN.reveal : SUN.y;
const n4 = v => (Math.abs(v) < 5e-5 ? 0 : v).toFixed(4);
/**
 * Give `el` the direction of the light where it stands (its box, or `at` when given: a rect or a centre; `sy` as for
 * ray()). Writes only what changed. Returns the direction. The first time, a shadow with a transition (the field's,
 * which moves in 0.3 s when the card wins or loses: .ft-lift) takes it at once, without it (.sun-new, card.css):
 * measuring the box drew it once with no direction, and it slid from there to its place as the card landed.
 */
export function aim(el, at = restRect(el), sy = sunOf(el)) {
  if ('width' in at && !at.width && !at.height) return null; // not shown (a hidden tab): aimed when it is
  const s = screen(), p = 'x' in at && !('width' in at) ? at : { x: at.left + at.width / 2, y: at.top + at.height / 2 };
  const r = ray(p, s.w, s.h, sy), x = n4(r.x), y = n4(r.y), st = el.style, first = !st.getPropertyValue('--sx');
  if (st.getPropertyValue('--sx') !== x) st.setProperty('--sx', x);
  if (st.getPropertyValue('--sy') !== y) st.setProperty('--sy', y);
  if (first && el.matches('.ft-lift')) { el.classList.add('sun-new'); void el.offsetWidth; el.classList.remove('sun-new'); }
  return r;
}

/** Aim every box in `root` that stands still (not carried: who carries it writes its shadow), and give a grid that
 *  scrolls in its own box (a deck's) where that box is on the screen, so its shadows see the whole screen (card.css). */
export function aimAll(root = document) {
  for (const el of root.querySelectorAll(AIMED)) if (!el.closest('.held')) aim(el);
  for (const g of root.querySelectorAll('.dkgrid')) {
    const r = restRect(g);
    if (!r.height) continue;
    const top = `${Math.round(-r.top)}px`, bot = `${Math.round(r.bottom - innerHeight)}px`;
    if (g.style.getPropertyValue('--vt-top') !== top) g.style.setProperty('--vt-top', top);
    if (g.style.getPropertyValue('--vt-bot') !== bot) g.style.setProperty('--vt-bot', bot);
  }
}

/**
 * The shadows of a grid's cards (card.css .g-sh): a copy of the grid as its last child, under it, a shape where a tile
 * shows a card that casts one (`casts(tile)`), nothing where it shows none, and no cell for a hidden tile. Call it
 * after every change of the grid's tiles; it writes only what changed.
 */
export function shadeGrid(grid, casts) {
  let sh = grid.lastElementChild;
  if (!sh?.classList.contains('g-sh')) { sh = document.createElement('div'); sh.className = 'g-sh'; sh.ariaHidden = 'true'; grid.append(sh); }
  let html = '';
  for (const t of grid.children) if (t !== sh && !t.hidden && t.matches('.tile')) html += casts(t) ? '<i class="on"></i>' : '<i></i>';
  if (sh.innerHTML !== html) sh.innerHTML = html;
}

/** Keep the light right: after a resize or a turn of the phone, and after any CSS animation ends (a sheet or a
 *  dialog that came up moved what is in it). Once a frame at most. */
let queued = 0;
export function watchSun() {
  const soon = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; aimAll(); }); };
  addEventListener('resize', soon);
  document.addEventListener('animationend', soon);
  soon();
}
