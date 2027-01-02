// The filter bar of the collection and of the deck editor: one row with the tick ("Ottenute" / in the deck, the cards that fit) and the
// Rarità and Effetti menus. In a menu the choices add up (Comune or Rara; Cancro or Cuore), the three filters
// combine; nothing chosen = no filter. A menu stays open while you pick, and closes with a tap on its button, on
// another button of the bar (which also does its own work) or outside the bar (that tap only closes it). A button
// with something chosen shows the symbols chosen instead of its name.
// A chosen item has its whole row in a rounded box of the accent's tint, with a thin edge; the menu is as wide as its
// longest name. The bar is built once: the 30 s re-render never touches it, so an open menu stays open.
// Beside every choice, how many cards there are of it among those the other filters let through (filterCounts):
// written when the menu opens, then only the numbers that change (refresh()).
import { RARITIES, STATS } from '../cards.js';
import { t } from '../i18n.js';
import { ICONS, rarGem, rarityName, statName } from './card.js';

const KINDS = {
  rar: { label: 'filter.rarity', aria: 'album.filterRarity', items: RARITIES.map((_, i) => i), sym: i => rarGem(i), name: rarityName, val: Number },
  stat: { label: 'filter.stat', aria: 'album.filterStat', items: STATS.map(s => s.id), sym: id => ICONS[id], name: statName, val: String },
};

/** The places [from, to) of the tiles on the screen, among `count` shown three to a row: `row` a row's height with its
 *  gap, `top` how far the grid is scrolled past the top of its view, `height` the view's (px). */
export function onScreen(count, row, top, height) {
  const past = Math.max(0, Math.ceil(count / 3) * row - height); // fewer rows: the browser scrolls back to the last
  const from = Math.floor(Math.min(Math.max(0, top), past) / row);
  return [from * 3, Math.min(count, (from + Math.ceil(height / row) + 1) * 3)];
}

/** How many cards of a grid just opened are on the screen (w × h), whole or in part, with `taken` px of its height over and
 *  under the grid: whole rows of three, cards 5:7. The columns are taken a little narrow (the sides, the gaps of 10 px): at
 *  worst a row too many, never one missing. */
export const firstTiles = (w, h, taken) => 3 * Math.max(1, Math.ceil((h - taken) / ((Math.min(w, 560) - 56) / 3 * 7 / 5 + 10)));

/** Of the first n cards, those drawn at once: the upper half of the rows. The others come after the first frame (filler start()),
 *  as the grid is only starting to come in: all in one go they held the tap back twice as long. */
export const firstHalf = n => 3 * Math.ceil(n / 6);

/** How many rows down (up: negative) a tile goes when the tiles shown, three to a row, are no longer `was` but `now`. */
export const rowsMoved = (was, now, tile) => Math.floor(now.indexOf(tile) / 3) - Math.floor(was.indexOf(tile) / 3);

/** Whether a card passes the filters f ({ on, rar: Set, stat: Set }); ticked: it is one the tick keeps. */
export const passes = (f, c, ticked) => (!f.on || ticked) && (!f.rar.size || f.rar.has(c.rarity)) &&
  (!f.stat.size || [...f.stat].some(s => (c.stats[s] || 0) > 0));

/** For each choice of the menu `kind` ('rar', 'stat'), in the menu's order: how many of the cards pass with that
 *  choice alone in its menu and the other filters as they are. ticked(card): as in passes. */
export const filterCounts = (f, kind, cards, ticked) => KINDS[kind].items.map(v => {
  const only = { ...f, [kind]: new Set([v]) };
  return cards.filter(c => passes(only, c, ticked(c))).length;
});

const STEP = 6;             // cards drawn at a frame after those on the screen: two rows
const filling = new WeakMap(); // grid → { row: its last row height, id: of the filter being drawn }

/**
 * Show only the tiles that pass, with the cards on the screen first: they are drawn at once (.now, album.css), the
 * others wait (.late) and get drawn from the next frame, two rows at a time, going down and then from above. Left to
 * content-visibility:auto alone, the browser drew three times the cards on the screen, and showed them empty for a
 * frame. `own`: the grid scrolls in its own box (the deck's), not with the page. `keep` (only with `own`): a tile, shown
 * before and after, whose row stays where it is on the screen: the grid scrolls by the rows come or gone above it.
 */
export function showTiles(grid, tiles, pass, own = false, keep = null) {
  const on = tiles.map(pass);
  if (tiles.every((b, i) => b.hidden === !on[i])) return;
  const st = filling.get(grid) || { row: 0, id: 0 };
  filling.set(grid, st);
  // Everything is read before anything is written.
  const one = tiles.find(b => !b.hidden), y = grid.getBoundingClientRect().top;
  if (one?.offsetHeight) st.row = one.offsetHeight + (parseFloat(getComputedStyle(grid).rowGap) || 0);
  const shown = tiles.filter((b, i) => on[i]), moved = keep ? rowsMoved(tiles.filter(b => !b.hidden), shown, keep) * st.row : 0;
  const top = own ? grid.scrollTop + moved : -y, over = own ? parseFloat(getComputedStyle(grid).paddingTop) || 0 : 0; // over: the room before its first row
  const [a, z] = st.row ? onScreen(shown.length, st.row, top - over, own ? grid.clientHeight : Math.max(0, innerHeight - Math.max(0, y))) : [0, shown.length];
  tiles.forEach((b, i) => { b.hidden = !on[i]; if (!on[i]) b.classList.remove('now', 'late'); });
  shown.forEach((b, i) => { const now = i >= a && i < z; b.classList.toggle('now', now); b.classList.toggle('late', !now); });
  if (moved) grid.scrollTop = top;
  const wait = [...shown.slice(z), ...shown.slice(0, a).reverse()], id = ++st.id;
  const step = () => {
    if (st.id !== id) return; // another filter since
    for (const b of wait.splice(0, STEP)) b.classList.remove('late');
    if (wait.length) requestAnimationFrame(step);
  };
  if (wait.length) requestAnimationFrame(() => requestAnimationFrame(step)); // once the first ones are on the screen
}

/**
 * Gives the tiles of `grid` their cards a little at a time: laying out all the cards at once held the opening back, also
 * with the cards already made. A grid opens with a tile for every card, so it scrolls to the end at once, but those
 * after the first ones wait empty (.wait, album.css). start(ms): they get theirs from `ms` on (the opening's animation, and a
 * little more; `soon`: the tiles that get theirs already after the first frame, see firstHalf()), from the row being looked at, step(done) at a frame (done:
 * how many it has given already); now(): from the next frame, if some still wait (the grid was scrolled or filtered);
 * fill(tiles): these, now; stop(); due(): start() still waits
 * (to be asked before reading the scroll, which at every event is a layout). make(tile): what goes in it, made the first time, then only
 * hidden by .wait; done(): after each fill. `own`: as for showTiles().
 */
export function filler(grid, { make, done, step = () => STEP, own = false }) {
  let timer = 0, frame = 0, given = 0, early = null;
  const fill = list => {
    for (const b of list) {
      if (!b.firstChild) b.innerHTML = make(b);
      b.classList.remove('wait');
    }
    done();
  };
  /** The next waiting tiles: from the first row on the screen down, then those above it, then the filtered out. */
  const next = n => {
    const all = [...grid.querySelectorAll(':scope>.tile')], seen = all.filter(b => !b.hidden);
    const at = own ? grid.scrollTop / grid.scrollHeight : -grid.getBoundingClientRect().top / grid.offsetHeight;
    const row = Math.max(0, Math.floor((at || 0) * Math.ceil(seen.length / 3)));
    return [...seen.slice(row * 3), ...seen.slice(0, row * 3).reverse(), ...all.filter(b => b.hidden)].filter(b => b.classList.contains('wait')).slice(0, n);
  };
  const go = () => {
    const l = next(step(given));
    frame = 0;
    if (!l.length) return;
    fill(l);
    given += l.length;
    frame = requestAnimationFrame(go);
  };
  const stop = () => { clearTimeout(timer); cancelAnimationFrame(frame); timer = frame = 0; early = null; };
  const now = () => { if (timer) { clearTimeout(timer); timer = 0; frame = requestAnimationFrame(go); } };
  return { fill, stop, now, due: () => timer > 0, start(ms, soon = []) {
    stop();
    given = 0;
    timer = setTimeout(now, ms);
    if (!soon.length) return;
    const mine = early = {};
    requestAnimationFrame(() => setTimeout(() => { if (early === mine) fill(soon); }));
  } };
}

/**
 * Build the bar in el. tick: the tick's name; cards(): the cards of the grid, shown or not; ticked(card): whether the
 * tick keeps it (owned, in the deck); change(): called after a change of the filters, once the bar has been
 * drawn: the cards take several frames, and the tapped button or row waited for them to look tapped.
 * Returns { match(card), refresh(), reset(), close() }: match says whether a card passes; refresh brings the open
 * menu's numbers up to date, to be called when the cards or what the tick keeps change.
 */
export function filterBar(el, { tick, cards, ticked, change }) {
  const f = { on: false, rar: new Set(), stat: new Set() };
  let menu = null, kind = null, due = false;
  const changed = () => {
    draw();
    if (due) return; // several quick taps: the cards once
    due = true;
    requestAnimationFrame(() => setTimeout(() => { due = false; change(); }));
  };
  el.innerHTML = `<button class="fb" data-f="on" aria-pressed="false" aria-label="${tick}">${ICONS.owned}</button>` +
    Object.entries(KINDS).map(([k, K]) => `<button class="fb" data-f="${k}" aria-haspopup="menu" aria-expanded="false" aria-label="${t(K.aria)}"></button>`).join('');
  const btn = k => el.querySelector(`[data-f="${k}"]`);

  function draw() {
    const on = btn('on');
    on.setAttribute('aria-pressed', f.on);
    on.classList.toggle('on', f.on);
    for (const [k, K] of Object.entries(KINDS)) {
      const b = btn(k), set = f[k];
      b.classList.toggle('on', set.size > 0);
      b.innerHTML = set.size
        ? `<span class="fsyms">${K.items.filter(v => set.has(v)).map(v => `<span class="fsym"><b>${K.sym(v)}</b></span>`).join('')}</span>`
        : `<span class="flabel">${t(K.label)}</span>`;
    }
    if (menu) for (const r of menu.children) r.setAttribute('aria-checked', f[kind].has(KINDS[kind].val(r.dataset.v)));
    refresh();
  }

  // The numbers of the open menu; a row is written only if its number changed.
  function refresh() {
    if (!menu) return;
    const K = KINDS[kind];
    filterCounts(f, kind, cards(), ticked).forEach((n, i) => {
      const r = menu.children[i], num = r.lastElementChild;
      if (num.textContent === String(n)) return;
      num.textContent = n;
      r.classList.toggle('none', !n);
      r.setAttribute('aria-label', t('filter.count', { name: K.name(K.items[i]), n }));
    });
  }

  function open(k) {
    const K = KINDS[k];
    kind = k;
    el.insertAdjacentHTML('beforeend', `<div class="fmenu ${k}" role="menu" aria-label="${t(K.aria)}">` +
      K.items.map(v => `<button class="fmi" role="menuitemcheckbox" data-v="${v}" aria-checked="${f[k].has(v)}"><span class="fic">${K.sym(v)}</span><span class="fnm">${K.name(v)}</span><span class="fcn" aria-hidden="true"></span></button>`).join('') +
      '</div>');
    menu = el.lastElementChild;
    refresh(); // before the menu is laid out: it is as wide as its longest name and number
    btn(k).setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', onKey, true);
  }

  function close() {
    if (!menu) return;
    btn(kind).setAttribute('aria-expanded', 'false');
    menu.remove();
    menu = kind = null;
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey, true);
  }

  // A tap outside the menu and the bar's buttons (their own click closes it, below) only closes it: the click it
  // makes does nothing else (a card is not opened, a tab is not changed). A tap that turns into a scroll makes no click: the catch goes away by itself.
  function outside(e) {
    if (menu.contains(e.target) || el.contains(e.target.closest('[data-f]'))) return;
    close();
    const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
    document.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', swallow, true), 500);
  }

  // Escape closes the menu only, not the dialog the bar is in.
  function onKey(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    close();
  }

  el.addEventListener('click', e => {
    const r = e.target.closest('.fmi');
    if (r) {
      const v = KINDS[kind].val(r.dataset.v), set = f[kind];
      set.has(v) ? set.delete(v) : set.add(v);
      changed();
      return;
    }
    const k = e.target.closest('[data-f]')?.dataset.f;
    if (!k) return;
    if (k === 'on') { close(); f.on = !f.on; changed(); }
    else if (kind === k) close();
    else { close(); open(k); }
  });
  draw();

  return {
    match: c => passes(f, c, ticked(c)),
    refresh,
    reset() { close(); f.on = false; f.rar.clear(); f.stat.clear(); draw(); },
    close,
  };
}
