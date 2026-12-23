// Turning a card, shared by pack opening and crafting: the stage with the face-down card, the Legendary
// charge-up, the Epic/Legendary shine, the rarity name, the tag and the vibration.
import { RARITIES } from '../cards.js';
import { buzz } from '../util.js';
import { t } from '../i18n.js';
import { cardHTML, rarityName } from './card.js';
import { rise, deal as dealIn, leave, hop, settle, turnShade, moverOf, AFTER_LEAVE } from './flight.js';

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
 * A card floating over its shadow, on a stage (`inner`: the card). The shadow is not in the card's box (.rv-lift) but
 * beside it, in the ground layer of their place (.rv-spot): when a card leaves over the next one, its shadow goes into
 * the next one's layer, and the layer, drawn at once with one opacity (packs.css), makes their crossing one shadow, as
 * under one sun, instead of two laid one on the other (darker). flight.js moves the shadow's box with the card.
 */
export const liftHTML = inner => `<div class="rv-spot"><div class="rv-ground" aria-hidden="true"><div class="rv-gm"><span class="rv-shade"></span></div></div>
<div class="rv-lift"><div class="rv-float">${inner}</div></div></div>`;

/**
 * The shadow of the card leaving (`shade`) where it falls on the next card (`spot`): a copy of it inside that card,
 * cut to its shape, moved to where the shadow is at each frame while the card leaves (its own place is on the ground,
 * under the next card). Gone with the shadow.
 */
function cast(shade, spot) {
  const float = spot.querySelector('.rv-float');
  if (!float) return;
  float.insertAdjacentHTML('beforeend', '<span class="rv-cast" aria-hidden="true"><i></i></span>');
  const box = float.lastElementChild, sh = box.firstElementChild, w = box.offsetWidth;
  const frame = () => {
    if (!shade.isConnected || !box.isConnected) return box.remove();
    // All read, then written (the opacity read after the transform was written restyled the page again each frame).
    const o = shade.getBoundingClientRect(), b = box.getBoundingClientRect(), k = b.width ? w / b.width : 1, op = getComputedStyle(shade).opacity;
    sh.style.transform = `translate(${((o.left - b.left) * k).toFixed(1)}px,${((o.top - b.top) * k).toFixed(1)}px) scale(${(o.width / (b.width || 1)).toFixed(4)},${(o.height / (b.height || 1)).toFixed(4)})`;
    sh.style.opacity = op;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/**
 * Replace what is on `stage` with `html`, sending the card that was on it (its .rv-spot, liftHTML) off to the right
 * instead of making it vanish. The card is not copied nor moved elsewhere in the page (its floating would start over
 * with a jump): it stays where it is, pinned there out of the layout, and everything else around it is replaced. The
 * new content goes before it, so the stage's queries find the new card first; the leaving card is drawn over it (it
 * is picked up), its shadow under the new card, with the new card's (and on the new card, cast()). Returns whether a
 * card is leaving.
 */
export function swap(stage, html) {
  const old = still() ? null : stage.querySelector(':scope>.rv-spot:not(.rv-gone)');
  if (!old) { stage.innerHTML = html; return false; }
  // Pinned where it stands (the stage is its containing block; offsets are in its scrolled content, like the pin).
  Object.assign(old.style, { position: 'absolute', left: old.offsetLeft + 'px', top: old.offsetTop + 'px', width: getComputedStyle(old).width });
  old.classList.add('rv-gone');
  old.inert = true;
  old.querySelector('[data-deal]')?.removeAttribute('data-deal');
  const m = moverOf(old.querySelector(':scope>.rv-lift')); // read before it leaves its layer
  for (const n of [...stage.childNodes]) if (n !== old && !n.classList?.contains('rv-gone')) n.remove();
  old.insertAdjacentHTML('beforebegin', html);
  const next = stage.querySelector(':scope>.rv-spot:not(.rv-gone)');
  if (m && next) {
    // Its shadow into the new card's layer, where it stood (the old place less the new one); its rocking goes on
    // where it was (moved, a CSS animation starts over).
    const sh = m.firstElementChild, t = sh.getAnimations().find(a => a instanceof CSSAnimation)?.currentTime;
    Object.assign(m.style, { inset: 'auto', left: old.offsetLeft - next.offsetLeft + 'px', top: old.offsetTop - next.offsetTop + 'px', width: old.offsetWidth + 'px', height: old.offsetHeight + 'px' });
    next.querySelector(':scope>.rv-ground').append(m);
    const a = sh.getAnimations().find(a => a instanceof CSSAnimation);
    if (a && t != null) a.currentTime = t;
    cast(sh, next);
  }
  leave(old, 1, () => { old.remove(); m?.remove(); });
  return true;
}

/**
 * Deal `card` face down on `stage` (above it the `step` text, below it the rarity name, the tag and the hint)
 * and return its controller. glow(color) colours the backdrop; glow() clears it.
 * tap(o) is the tap on the card: it turns it (after the charge-up for a Legendary) and returns true, or returns
 * false when the card is already turned, so the caller moves on. o = { tag: [class, text], hint, label },
 * the texts shown once it is turned (label: the card's new aria-label).
 * cancel() stops a charge-up from turning the card (the stage was closed meanwhile). state() says where it is.
 * from: 'below' (it comes up from below) or 'left' (it comes in from the left, as in a battle, and the card before it,
 * if still on the stage, leaves to the right: pack opening) or 'here' (the card already on the stage, face down, becomes
 * this one: it moves to its new place with a little jump; crafting, where the card asked for is the one made).
 */
export function deal(stage, card, { step, glow, from = 'below' }) {
  // The card floats over its shadow, as in a battle (flight.js), and jumps as it turns.
  const face = cardHTML(card, { mode: 'deal', tag: 'button', attrs: `data-deal aria-label="${t('reveal.flip')}"` });
  const head = `<div class="step">${step}</div>`, tail = `<div class="rname">&nbsp;</div>
<div class="tag"></div>
<div class="hint">${t('reveal.tapFlip')}</div>`;
  const here = from === 'here' && !still() ? stage.querySelector(':scope>.rv-spot:not(.rv-gone)') : null;
  let leaving = false, y0 = 0;
  if (here) {
    // The same place (its floating and shadow go on): only what is around it and the card in it change.
    y0 = here.getBoundingClientRect().top;
    for (const n of [...stage.childNodes]) if (n !== here) n.remove();
    here.insertAdjacentHTML('beforebegin', head);
    here.insertAdjacentHTML('afterend', tail);
    here.querySelector('.rv-float').innerHTML = face;
  } else leaving = swap(stage, head + liftHTML(face) + tail);
  const el = stage.querySelector('[data-deal]'), $s = sel => stage.querySelector(sel), spot = $s(':scope>.rv-spot:not(.rv-gone)');
  const R = RARITIES[card.rarity];
  let st = 'down';   // down | charging | up | gone
  glow();
  // From the left, a moment after the card before it started leaving, so it comes in under it, not through it.
  if (here) settle(spot, y0 - spot.getBoundingClientRect().top);
  else if (from === 'left') dealIn(spot, -1, leaving ? AFTER_LEAVE : 0); else rise(spot);

  function flip(o) {
    st = 'up';
    el.classList.add('flipped');
    hop(spot);
    turnShade(el, moverOf(spot.querySelector(':scope>.rv-lift'))?.firstElementChild);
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
