// The filter bar of the collection and of the deck editor: one row with the tick ("Ottenute" / "Nel mazzo") and the
// Rarità and Effetti menus. In a menu the choices add up (Comune or Rara; Cancro or Cuore), the three filters
// combine; nothing chosen = no filter. A menu stays open while you pick, and closes with a tap on its button or
// outside it (that tap only closes it). A button with something chosen shows the symbols chosen instead of its name.
// A chosen item has its whole row in a rounded box of the accent's tint, with a thin edge; the menu is as wide as its
// longest name. The bar is built once: the 30 s re-render never touches it, so an open menu stays open.
import { RARITIES, STATS } from '../cards.js';
import { t } from '../i18n.js';
import { ICONS, rarGem, rarityName, statName } from './card.js';

const KINDS = {
  rar: { label: 'filter.rarity', aria: 'album.filterRarity', items: RARITIES.map((_, i) => i), sym: i => rarGem(i), name: rarityName, val: Number },
  stat: { label: 'filter.stat', aria: 'album.filterStat', items: STATS.map(s => s.id), sym: id => ICONS[id], name: statName, val: String },
};

/**
 * Build the bar in el. tick: the tick's name; change(): called after every change of the filters.
 * Returns { match(card, ticked), reset(), close() }: match says whether a card passes, ticked whether it is one the
 * tick keeps (owned, in the deck).
 */
export function filterBar(el, { tick, change }) {
  const f = { on: false, rar: new Set(), stat: new Set() };
  let menu = null, kind = null;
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
  }

  function open(k) {
    const K = KINDS[k];
    kind = k;
    el.insertAdjacentHTML('beforeend', `<div class="fmenu ${k}" role="menu" aria-label="${t(K.aria)}">` +
      K.items.map(v => `<button class="fmi" role="menuitemcheckbox" data-v="${v}" aria-checked="${f[k].has(v)}"><span class="fic">${K.sym(v)}</span><span class="fnm">${K.name(v)}</span></button>`).join('') +
      '</div>');
    menu = el.lastElementChild;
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

  // A tap outside the menu and its button only closes it: the click it makes does nothing else (a card is not
  // opened, a tab is not changed). A tap that turns into a scroll makes no click: the catch goes away by itself.
  function outside(e) {
    if (menu.contains(e.target) || btn(kind).contains(e.target)) return;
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
      draw(); change();
      return;
    }
    const k = e.target.closest('[data-f]')?.dataset.f;
    if (!k) return;
    if (k === 'on') { f.on = !f.on; draw(); change(); }
    else if (kind === k) close();
    else { close(); open(k); }
  });
  draw();

  return {
    match: (c, ticked) => (!f.on || ticked) && (!f.rar.size || f.rar.has(c.rarity)) &&
      (!f.stat.size || [...f.stat].some(s => (c.stats[s] || 0) > 0)),
    reset() { close(); f.on = false; f.rar.clear(); f.stat.clear(); draw(); },
    close,
  };
}
