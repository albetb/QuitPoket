// Reveal effects shared by pack opening and crafting: Legendary charge-up, Epic/Legendary shine.
import { RARITIES } from '../cards.js';
import { buzz } from '../util.js';

export const EPIC = 3, LEGEND = 4;
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const fx = (cls, color, items) => `<span class="fx ${cls}" style="--c:${color}" aria-hidden="true">${items.join('')}</span>`;

// Gentle twinkles around the edges of a just revealed card, so they do not cover the molecule.
function twinkles(color, n) {
  return fx('twinkle', color, Array.from({ length: n }, () => {
    const side = Math.floor(Math.random() * 4), along = rnd(-4, 104), off = rnd(-7, 9);
    const [x, y] = [[along, off], [100 - off, along], [along, 100 - off], [off, along]][side];
    return `<i style="--x:${x}%;--y:${y}%;--s:${rnd(7, 15).toFixed(1)}px;--d:${rnd(1.8, 2.9).toFixed(2)}s;--t:${rnd(0, 2.6).toFixed(2)}s"></i>`;
  }));
}

// Sparks flying out from the centre (burst) or drawn into it (gather).
function sparks(cls, color, n, dist, dur) {
  return fx(cls, color, Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rnd(-.25, .25), d = dist * rnd(.55, 1);
    return `<i style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;--s:${rnd(6, 14).toFixed(1)}px;--d:${rnd(dur * .7, dur).toFixed(2)}s;--t:${rnd(0, dur * .35).toFixed(2)}s"></i>`;
  }));
}

/** Does this card get the charge-up before turning? */
export const charges = card => card.rarity === LEGEND && !still();

/**
 * Legendary charge-up on the card element `el`: it shakes and glows while sparks gather (1.1 s), then a flash
 * and a burst, then `then()` (the caller flips the card). Nothing happens after the wait if `el` left the page.
 * The flash goes into the open dialog if there is one (the top layer would hide it in the body).
 */
export function chargeUp(el, then) {
  const c = RARITIES[LEGEND].color;
  el.style.setProperty('--c', c);
  el.insertAdjacentHTML('afterbegin', '<span class="aura" aria-hidden="true"></span>');
  el.insertAdjacentHTML('beforeend', sparks('gather', c, 18, 190, .8));
  el.classList.add('charge');
  buzz([30, 90, 30, 90, 30, 90, 60]);
  setTimeout(() => {
    if (!el.isConnected) return then(false);
    el.classList.remove('charge');
    el.querySelector('.gather')?.remove();
    const f = document.createElement('div');
    f.className = 'flash'; f.style.setProperty('--c', c);
    (el.closest('dialog') || document.body).append(f);
    setTimeout(() => f.remove(), 800);
    el.insertAdjacentHTML('beforeend', sparks('burst', c, 26, 230, 1));
    setTimeout(() => el.querySelector('.burst')?.remove(), 1600);
    then(true);
  }, 1100);
}

/** A just turned Epic or Legendary: pulsing aura and twinkles in the rarity colour. */
export function shine(el, card) {
  if (card.rarity < EPIC || still()) return;
  const color = RARITIES[card.rarity].color;
  el.style.setProperty('--c', color);
  if (!el.querySelector('.aura')) el.insertAdjacentHTML('afterbegin', '<span class="aura" aria-hidden="true"></span>');
  el.classList.add('shine');
  el.insertAdjacentHTML('beforeend', twinkles(color, card.rarity === LEGEND ? 14 : 9));
}

/** Vibration on reveal, stronger for rarer cards. */
export const revealBuzz = card => buzz(card.rarity >= 3 ? [40, 60, 80] : card.rarity >= 2 ? 50 : 20);
