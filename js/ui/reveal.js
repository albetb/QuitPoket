// Turning a card, shared by pack opening and crafting: the stage with the face-down card, the Legendary
// charge-up, the Epic/Legendary shine, the rarity name, the tag and the vibration.
import { RARITIES } from '../cards.js';
import { buzz } from '../util.js';
import { t } from '../i18n.js';
import { cardHTML, rarityName } from './card.js';
import { rise, deal as dealIn, leave, hop, turnShade, AFTER_LEAVE } from './flight.js';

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

/**
 * The coloured glow behind a screen (the .glow inside `host`): glowIn(host)(color) lights it, (…)() puts it out.
 * It fades in and out by its opacity only, keeping its last colour while it fades: changing the colour inside the
 * full-screen gradient would redraw the whole screen at every frame of the fade.
 */
export const glowIn = host => c => {
  if (c) host.style.setProperty('--glow', c);
  host.classList.toggle('glowing', !!c);
};

/** Does this card get the charge-up before turning? */
export const charges = card => card.rarity === LEGEND && !still();

/**
 * Legendary charge-up on the card element `el`: it shakes and glows while sparks gather (1.1 s), then a flash
 * and a burst, then `then()` (the caller flips the card). Nothing happens after the wait if `el` left the page.
 * The glow, the sparks and the flash are not inside the card: the stage scrolls, so it would cut them at its edges.
 * They go in a fixed layer over the card, in the open dialog if there is one (the top layer would hide the body).
 */
export function chargeUp(el, then) {
  const c = RARITIES[LEGEND].color, host = el.closest('dialog') || document.body;
  const r = el.getBoundingClientRect(), fxl = document.createElement('div');
  fxl.className = 'fxlayer charge';
  fxl.style.cssText = `--c:${c};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  // The glow grows: a small aura and a wide halo, both drawn once, fade in one after the other (an animated box-shadow
  // would be drawn again at every frame).
  fxl.innerHTML = '<span class="aura" aria-hidden="true"></span><span class="aura halo" aria-hidden="true"></span>' + sparks('gather', c, 18, 190, .8);
  host.append(fxl);
  el.classList.add('charge');
  buzz([30, 90, 30, 90, 30, 90, 60]);
  setTimeout(() => {
    el.classList.remove('charge');
    if (!el.isConnected) { fxl.remove(); return then(false); }
    fxl.innerHTML = sparks('burst', c, 26, 230, 1);
    const f = document.createElement('div');
    f.className = 'flash'; f.style.setProperty('--c', c);
    host.append(f);
    setTimeout(() => f.remove(), 800);
    setTimeout(() => fxl.remove(), 1600);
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

/**
 * Replace what is on `stage` with `html`, sending the card that was on it (its .rv-lift) off to the right instead of
 * making it vanish. The card is not copied nor moved elsewhere in the page (its floating would start over with a
 * jump): it stays where it is, pinned there out of the layout, and everything else around it is replaced. The new
 * content goes before it, so the stage's queries find the new card first; the leaving card is drawn over it (it is
 * picked up). Returns whether a card is leaving.
 */
export function swap(stage, html) {
  const old = still() ? null : stage.querySelector(':scope>.rv-lift:not(.rv-gone)');
  if (!old) { stage.innerHTML = html; return false; }
  // Pinned where it stands (the stage is its containing block; offsets are in its scrolled content, like the pin).
  Object.assign(old.style, { position: 'absolute', left: old.offsetLeft + 'px', top: old.offsetTop + 'px', width: getComputedStyle(old).width });
  old.classList.add('rv-gone');
  old.inert = true;
  old.querySelector('[data-deal]')?.removeAttribute('data-deal');
  for (const n of [...stage.childNodes]) if (n !== old && !n.classList?.contains('rv-gone')) n.remove();
  old.insertAdjacentHTML('beforebegin', html);
  leave(old, 1, () => old.remove());
  return true;
}

/**
 * Deal `card` face down on `stage` (above it the `step` text, below it the rarity name, the tag and the hint)
 * and return its controller. glow(color) colours the backdrop; glow() clears it.
 * tap(o) is the tap on the card: it turns it (after the charge-up for a Legendary) and returns true, or returns
 * false when the card is already turned, so the caller moves on. o = { tag: [class, text], hint, label },
 * the texts shown once it is turned (label: the card's new aria-label).
 * cancel() stops a charge-up from turning the card (the stage was closed meanwhile). state() says where it is.
 * from: 'below' (it comes up out of the pack: crafting) or 'left' (it comes in from the left, as in a battle, and the
 * card before it, if still on the stage, leaves to the right: pack opening).
 */
export function deal(stage, card, total, { step, glow, from = 'below' }) {
  // The card floats over its shadow, as in a battle (flight.js), and jumps as it turns.
  const leaving = swap(stage, `<div class="step">${step}</div>
<div class="rv-lift"><span class="rv-shade" aria-hidden="true"></span><div class="rv-float">${cardHTML(card, total, { mode: 'deal', tag: 'button', attrs: `data-deal aria-label="${t('reveal.flip')}"` })}</div></div>
<div class="rname">&nbsp;</div>
<div class="tag"></div>
<div class="hint">${t('reveal.tapFlip')}</div>`);
  const el = stage.querySelector('[data-deal]'), $s = sel => stage.querySelector(sel);
  const R = RARITIES[card.rarity];
  let st = 'down';   // down | charging | up | gone
  glow();
  // From the left, a moment after the card before it started leaving, so it comes in under it, not through it.
  if (from === 'left') dealIn(stage.querySelector('.rv-lift'), -1, leaving ? AFTER_LEAVE : 0); else rise(stage);

  function flip(o) {
    st = 'up';
    el.classList.add('flipped');
    hop(stage);
    turnShade(el, $s('.rv-shade'));
    shine(el, card);
    el.setAttribute('aria-label', o.label);
    const name = $s('.rname');
    name.textContent = rarityName(card.rarity);
    name.style.color = R.color;
    glow(card.rarity >= 2 ? R.color : '');
    const tag = $s('.tag');
    tag.className = 'tag ' + o.tag[0];
    tag.textContent = o.tag[1];
    requestAnimationFrame(() => tag.classList.add('show'));
    $s('.hint').textContent = o.hint;
    revealBuzz(card);
  }

  return {
    tap(o) {
      if (st === 'up' || st === 'gone') return false;
      if (st === 'charging') return true;
      if (!charges(card)) { flip(o); return true; }
      st = 'charging';
      $s('.hint').innerHTML = '&nbsp;';
      glow(R.color);
      chargeUp(el, alive => { if (alive && st === 'charging') flip(o); });
      return true;
    },
    cancel() { st = 'gone'; },
    /** down | charging | up | gone: holding the card (packs.js) waits for a charge-up, then goes on. */
    state: () => st,
  };
}
