// Turning a card, shared by pack opening and crafting: the stage with the face-down card, the Legendary
// charge-up, the Epic/Legendary shine, the rarity name, the tag and the vibration.
import { RARITIES, EPIC, LEGEND, SECRET } from '../cards.js';
import { buzz } from '../util.js';
import { t } from '../i18n.js';
import { cardHTML, cover, rarityName, lightOf } from './card.js';
import { rise, unveil, draw, home, slideIn, HOME_MS, slam, leave, hop, settle, turnShade, moverOf, AFTER_LEAVE, SLAM_MS, SLAM_AT } from './flight.js';
import { rnd, breakKit, breakUp, throwPieces, throwBits, ring, centred, kick, hold, release, uncut, layerOver, afterBlow, BUILD_AT } from './burst.js';
import { ahead, coverArt, ringArt, heatArt, haloArt, raysArt, sparkArt, disc, sheet, colorOf, tint } from './paint.js';
import { screen, restRect } from './sun.js';
import { still } from './drag.js';

const fx = (cls, color, items) => `<span class="fx ${cls}" style="--c:${color}" aria-hidden="true">${items.join('')}</span>`;

// Gentle twinkles around the edges of a just revealed card, so they do not cover the molecule. They
// stand still around it, so they wait until it has turned.
function twinkles(color, n) {
  return fx('twinkle', color, Array.from({ length: n }, () => {
    const side = Math.floor(Math.random() * 4), along = rnd(-4, 104), off = rnd(-7, 9);
    const [x, y] = [[along, off], [100 - off, along], [along, 100 - off], [off, along]][side];
    return `<i style="--x:${x}%;--y:${y}%;--s:${rnd(7, 15).toFixed(1)}px;--d:${rnd(1.8, 2.9).toFixed(2)}s;--t:${rnd(.4, 3).toFixed(2)}s"></i>`;
  }));
}

// Sparks (paint.js) flying out from the centre (burst) or drawn into it (gather), each setting off within `spread` seconds.
function sparks(cls, color, n, dist, dur, spread = dur * .35) {
  const all = document.createElement('span');
  all.className = 'fx ' + cls;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(-.25, .25), d = dist * rnd(.55, 1), size = rnd(6, 14), e = sparkArt(color, size, i % 3 === 2);
    for (const [k, v] of Object.entries({ '--dx': `${(Math.cos(a) * d).toFixed(0)}px`, '--dy': `${(Math.sin(a) * d).toFixed(0)}px`, '--d': `${rnd(dur * .7, dur).toFixed(2)}s`, '--t': `${rnd(0, spread).toFixed(2)}s`, margin: `${-size * .8}px` })) e.style.setProperty(k, v);
    all.append(e);
  }
  return all;
}

/**
 * The coloured glow behind a screen (the .glow inside `host`): glowIn(host)(color) lights it, (…)() puts it out.
 * It fades in and out by its opacity only, keeping its last colour while it fades: changing the colour inside the
 * full-screen gradient would redraw the whole screen at every frame of the fade. Out, it takes away what a Legendary
 * left behind itself (backdrop).
 */
export const glowIn = host => c => {
  if (c) host.style.setProperty('--glow', c);
  host.classList.toggle('glowing', !!c);
  if (!c) for (const b of host.querySelectorAll(':scope>.lg-back')) {
    b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    setTimeout(() => b.remove(), 300);
  }
};

/** Does this card get the charge-up before turning? */
export const charges = card => card.rarity === LEGEND && !still();

/* The Legendary's charge-up: how long it lasts, and its three beats (ms). */
const LEGEND_MS = 1750, BEATS = [280, 780, 1240];
/** How long after the blast the Legendary lands on the table (flight.js slam), the second blow (ms). */
const LAND_MS = SLAM_MS * SLAM_AT;

/**
 * All the pictures of a Legendary's charge-up and blast, for the card element `el`. A generator (paint.js ahead()).
 * The secret card's starts as any other, in gold; from the second beat the light under its back is no longer gold (the three
 * colours of --mirror, base.css), and so are the wide halo, the rays and all that the blast throws.
 */
function* legendKit(el, card) {
  const w = el.offsetWidth, h = el.offsetHeight, gold = colorOf(`--r${LEGEND + 1}`), art = coverArt(w, h);
  const secret = card.ver === SECRET, tones = secret ? ['', '2', '3'].map(n => colorOf('--mirror' + n)) : [gold], [color] = tones;
  yield;
  const kit = yield* breakKit(art, w, h, { n: 20, light: secret ? [tint(gold, .75), tint(tones[2], .8), tint(tones[1], .8)] : tint(gold, .75), white: 0, beats: BEATS.length });
  kit.aura = haloArt(w, h, 12, 2, gold); kit.halo = haloArt(w, h, 60, 22, color);
  yield;
  kit.rays = raysArt(tones, rnd); kit.heat = heatArt(color);
  kit.rings = Array.from({ length: 5 }, (_, i) => ringArt(i ? tones[i % tones.length] : gold));
  if (secret) { kit.image = sheet(400, 400, 1).c; kit.image.getContext('2d').drawImage(kit.rays, 0, 0); }
  yield;
  kit.gather = sparks('gather', gold, 24, 230, .8, 1);
  yield;
  // The card's front too is drawn a first time, unseen, for a moment (turned away, the browser does not draw it): that
  // first time left a hole of 160 ms at the blast.
  if (el.isConnected) {
    const once = layerOver(el.getBoundingClientRect(), el.closest('dialog') || document.body, 'wait');
    once.innerHTML = cardHTML(card, { mode: 'flat' });
    setTimeout(() => once.remove(), 400);
  }
  yield;
  kit.burst = sparks('burst', color, 18, 260, 1.1);
  kit.flash = disc([[0, '#fff'], [.18, '#fff'], [.5, tint(color, .7)], [1, tint(color, .7, 0)]]);
  kit.veil = disc([[0, secret ? 'rgba(18,14,48,.62)' : 'rgba(30,22,6,.62)'], [.65, 'rgba(8,9,16,.88)'], [1, 'rgba(8,9,16,.88)']]);
  return kit;
}

/**
 * What is behind a Legendary, after the .glow of its screen (glowIn): a dark veil over everything but the stage, and
 * the rays around the card's centre. blast() lifts the veil and leaves the rays, slowly turning, until the glow goes out.
 */
function backdrop(el, r, kit) {
  const glow = el.closest('dialog,#view-pacchetti')?.querySelector(':scope>.glow');
  if (!glow) return { blast() {}, remove() {} };
  const back = document.createElement('div');
  back.className = 'lg-back';
  back.ariaHidden = 'true';
  // In a box as large as the card, where it stands: the pictures are centred on it.
  const mid = document.createElement('div'), rays = document.createElement('span'), x = r.left + r.width / 2, y = r.top + r.height / 2, S = screen();
  mid.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
  back.append(mid);
  const veil = centred(mid, kit.veil, 2 * Math.hypot(Math.max(x, S.w - x), Math.max(y, S.h - y))), turning = kit.rays;
  centred(mid, rays, 640).append(turning);
  // The secret card's rays have their mirror image over them, turning the other way.
  if (kit.image) rays.append(kit.image);
  rays.classList.add('lg-rays');
  glow.after(back);
  const spin = (e, flip = '') => e.animate([{ transform: `${flip}rotate(0)` }, { transform: `${flip}rotate(360deg)` }], { duration: 26000, iterations: Infinity });
  spin(turning);
  if (kit.image) spin(kit.image, 'scaleX(-1) ');
  veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out', fill: 'both' });
  rays.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(.55)', opacity: .25, offset: .45 }, { transform: 'scale(.85)', opacity: .8 }], { duration: LEGEND_MS, easing: 'ease-in', fill: 'both' });
  return {
    blast() {
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-in', fill: 'both' });
      rays.animate([{ transform: 'scale(.85)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 1, offset: .3 }, { transform: 'scale(1.1)', opacity: .6 }], { duration: 1500, easing: 'ease-out', fill: 'both' });
    },
    remove: () => back.remove(),
  };
}

/**
 * Legendary charge-up on the card element `el`: the screen goes dark, the card rises and sparks are drawn into it; at
 * each of three beats it jolts, a ring of light opens and more of its back comes apart, gold light coming through; it trembles, then
 * a flash, and the back flies to pieces (burst.js). Then `then()`: the caller shows the card's front.
 * `ready`: its pictures (legendKit), made ahead.
 * Returns stop(): the stage was closed, nothing more happens. Nor does it if `el` left the page meanwhile.
 * The glow, the sparks and the pieces are not inside the card: the stage scrolls, so it would cut them at its edges.
 * They go in a fixed layer over the card, in the open dialog if there is one (the top layer would hide the body).
 */
export function chargeUp(el, card, ready, then) {
  const c = lightOf(card), host = el.closest('dialog') || document.body;
  // Where the card stands at rest (its place, which does not move), not where it is now: tapped while it comes in or
  // floats, the rays stayed for good around a point that was not the card's.
  const r = restRect(el.closest('.rv-spot') ?? el);
  const w = el.offsetWidth, h = el.offsetHeight, kit = ready.get(), back = backdrop(el, r, kit), fxl = layerOver(r, host, 'charge');
  // The glow grows: a small aura and a wide halo fade in one after the other.
  kit.aura.className = 'aura'; kit.halo.className = 'aura halo';
  fxl.append(kit.aura, kit.halo, kit.gather);
  BEATS.forEach((at, i) => ring(fxl, kit.rings[i], w * (1.7 + i * .45), { ms: 520, delay: at }));
  // The card and the light around it move as one.
  const k = (ms, y, rot, scale, x = 0) => ({ transform: `translate(${x}px,${y}px) rotate(${rot}deg) scale(${scale})`, offset: ms / LEGEND_MS });
  const [b1, b2, b3] = BEATS, shaking = [];
  for (let ms = b3 + 170, i = 0; ms < LEGEND_MS - 70; ms += 34, i++) shaking.push(k(ms, -14, i % 2 ? 1.7 : -1.7, 1.07 + i * .008, i % 2 ? 2.5 : -2.5));
  const frames = [k(0, 0, 0, 1), k(b1, -5, 0, 1.01), k(b1 + 60, -8, -3, 1.09), k(b1 + 230, -8, .6, 1.03), k(b2, -10, 0, 1.03), k(b2 + 60, -13, 3.5, 1.13),
    k(b2 + 230, -12, -.8, 1.05), k(b3, -13, 0, 1.05), k(b3 + 60, -16, -4, 1.17), ...shaking, k(LEGEND_MS, -14, 0, .98)];
  const moving = [el, fxl].map(e => e.animate(frames, { duration: LEGEND_MS, fill: 'both' }));
  buzz([0, b1, 40, b2 - b1 - 40, 60, b3 - b2 - 60, 80, 120, ...Array(6).fill([25, 25]).flat()]);
  // The rest a moment later, the card already moving.
  const cover = el.querySelector('.cover'), t0 = performance.now();
  let broken = null, l = null;
  const build = setTimeout(() => {
    cover.style.overflow = 'visible'; // the loose pieces stand a little out of the card
    broken = breakUp(cover, kit, { ms: LEGEND_MS, beats: BEATS, since: performance.now() - t0 });
    // The blast, set off at the end (burst.js hold): sparks, a ring, and one more as the card lands, the flash over them.
    l = layerOver(r, host);
    l.append(kit.burst);
    ring(l, kit.rings[3], w * 3.2, { ms: 700 });
    throwBits(l, 14, [c, '#fff', `color-mix(in srgb,${c} 55%,#fff)`], { far: w * 1.3, fall: h * 1.1, ms: 1700 });
    ring(l, kit.rings[4], w * 2.6, { ms: 560, delay: LAND_MS });
    const S = screen();
    centred(l, kit.flash, 1.6 * Math.hypot(S.w / 2, S.h * .55)).classList.add('flash');
    hold(l);
  }, BUILD_AT);
  const clean = () => { moving.forEach(a => a.cancel()); fxl.remove(); broken?.remove(); cover.style.overflow = ''; };
  let timer = setTimeout(() => {
    if (!el.isConnected) { clean(); l?.remove(); back.remove(); return then(false); }
    cover.style.visibility = 'hidden';
    throwPieces(l, kit.pieces, { far: w * 1.25, fall: h * .8, ms: 1200 });
    clean();
    release(l);
    back.blast();
    setTimeout(() => l.remove(), 1800);
    timer = afterBlow(() => {
      then(true);
      // The card lands.
      const stage = el.closest('.stage');
      uncut(stage, SLAM_MS);
      setTimeout(() => { if (el.isConnected) kick(stage, 7); }, LAND_MS);
    });
  }, LEGEND_MS);
  return () => { clearTimeout(build); clearTimeout(timer); clean(); l?.remove(); back.remove(); };
}

/** A just turned Epic or Legendary: pulsing aura and twinkles in the rarity colour. */
export function shine(el, card) {
  if (card.rarity < EPIC || still()) return;
  const color = lightOf(card);
  el.style.setProperty('--c', color);
  // In the part that turns, under the faces: the light turns with the card.
  if (!el.querySelector('.aura')) el.querySelector('.in').insertAdjacentHTML('afterbegin', '<span class="aura" aria-hidden="true"></span>');
  el.classList.add('shine');
  el.insertAdjacentHTML('beforeend', twinkles(color, card.rarity === LEGEND ? 14 : 9));
}

/**
 * A card in another version just turned, in `delay` ms (card.css): the molecule of an alternative one comes on like a neon
 * tube (.lights); the secret one's looks like the common nicotine's, then turns over in a flash of light (.reflect).
 */
function lightUp(el, delay) {
  const secret = el.classList.contains('v-mirror'), cls = secret ? 'reflect' : 'lights';
  el.style.setProperty('--lights', `${delay}ms`);
  if (secret) el.querySelector('.c-art').insertAdjacentHTML('afterbegin', '<i class="c-flash" aria-hidden="true"></i>');
  el.classList.add(cls);
  // Taken off, or it would start over with the page shown again.
  setTimeout(() => { el.classList.remove(cls); el.querySelector('.c-flash')?.remove(); }, delay + 1200);
}

/** Vibration on reveal, stronger for rarer cards (a Legendary: the blast, then the landing). */
export const revealBuzz = card => buzz(card.rarity === LEGEND && !still() ? [120, LAND_MS - 120, 90] : card.rarity >= 3 ? [40, 60, 80] : card.rarity >= 2 ? 50 : 20);

/**
 * A card floating over its shadow, on a stage (`inner`: the card). The shadow is not in the card's box (.rv-lift) but
 * beside it, in the ground layer of their place (.rv-spot): when a card leaves over the next one, its shadow goes into
 * the next one's layer, and the layer, drawn at once with one opacity (packs.css), makes their crossing one shadow, as
 * under one sun, instead of two laid one on the other (darker). flight.js moves the shadow's box with the card.
 * `rest`: a card of a pack, that many still to turn, in a pile under it (0: the last one; null: not from a pack).
 */
export const liftHTML = (inner, rest = null) => `<div class="rv-spot${rest === null ? '' : ' piled'}">${rest ? pileHTML(rest) : ''}<div class="rv-ground" aria-hidden="true"><div class="rv-gm"><span class="rv-shade"></span></div></div>
<div class="rv-lift"><div class="rv-float">${inner}</div></div></div>`;

/**
 * The cards still to turn, face down in a pile, from the lowest: only the edges of those under the first are ever seen, so
 * they are plain shapes in the colour of a back's frame (packs.css). The first is seen whole while the card over it turns.
 */
export const PILE_MAX = 4;
const pileHTML = rest => {
  const n = Math.min(rest, PILE_MAX);
  return `<div class="rv-pile" aria-hidden="true">${Array.from({ length: n - 1 }, (_, i) => `<i style="--l:${n - i}"></i>`).join('')}<span style="--l:1">${cover()}</span></div>`;
};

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

/** Pin the card `old` (its .rv-spot) where it stands, out of the layout, and replace with `html` everything else on `stage`. */
function around(stage, old, html) {
  // The stage is its containing block; offsets are in its scrolled content, like the pin.
  Object.assign(old.style, { position: 'absolute', left: old.offsetLeft + 'px', top: old.offsetTop + 'px', width: getComputedStyle(old).width });
  old.classList.add('rv-gone');
  old.inert = true;
  old.querySelector('[data-deal]')?.removeAttribute('data-deal');
  old.querySelector(':scope>.rv-pile')?.remove(); // the next card has its own under it
  for (const n of [...stage.childNodes]) if (n !== old && !n.classList?.contains('rv-gone')) n.remove();
  old.insertAdjacentHTML('beforebegin', html);
}

/** Where the card in `spot` is now: its centre, its width and how it is turned (floating, still settling): flight.js home(). */
function poseOf(spot) {
  const r = spot.getBoundingClientRect(), of = sel => { const t = getComputedStyle(spot.querySelector(sel)).transform; return new DOMMatrix(t === 'none' ? '' : t); };
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, m: of('.rv-lift').multiply(of('.rv-float')) };
}

/** The light always running over a card, if any: the sheen of an Epic or a Legendary, the two waves of the secret one. */
export const sheenOf = card => card.getAnimations({ subtree: true }).filter(a => a.animationName === 'sheen' || a.animationName === 'wave');

/**
 * Replace what is on `stage` with the summary `html` (its cards: .summary .tile, the last one the card now on the stage).
 * The cards fly in from the left, the farthest place first; the one on the stage goes from where it is to its own place,
 * where the summary's takes over (flight.js home()): it is never seen twice. The shadow it had fades where it was, the light
 * around it on the way.
 */
export function gather(stage, html) {
  const old = still() ? null : stage.querySelector(':scope>.rv-spot:not(.rv-gone)');
  if (!old) { stage.innerHTML = html; return; }
  const was = poseOf(old), sheen = sheenOf(old)[0]?.currentTime;
  around(stage, old, html);
  const tiles = [...stage.querySelectorAll('.summary .tile')], last = tiles.length - 1, rects = tiles.map(e => e.getBoundingClientRect());
  tiles.slice(0, last).map((e, i) => ({ e, r: rects[i] })).sort((a, b) => a.r.top - b.r.top || b.r.left - a.r.left).forEach(({ e, r }, i) => slideIn(e, r, 40 + i * 70));
  home(old, tiles[last], was, rects[last], () => old.remove());
  if (sheen != null) for (const s of sheenOf(tiles[last])) s.currentTime = sheen;
  tiles[last].querySelector('.new-dot')?.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 260, delay: HOME_MS, easing: 'ease-out', fill: 'backwards' });
  stage.querySelector(':scope>.row')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 220, fill: 'backwards' });
  for (const e of old.querySelectorAll('.rv-ground,.aura,.fx')) e.animate([{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' });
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
  const m = moverOf(old.querySelector(':scope>.rv-lift')); // read before it leaves its layer
  around(stage, old, html);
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
 * from: 'below' (it comes up from below, with its pile if it has one: the first card of the next pack) or 'burst' (it is there with the others when the pack blows up, burst.js; `at`: the pack's
 * rect) or 'pile' (taken from the pile of those still to turn, and the card before it, if still on the stage, leaves to
 * the right: pack opening; `rest`: how many are left under it) or 'here' (the card already on the stage, face down, becomes
 * this one: it moves to its new place with a little jump; crafting, where the card asked for is the one made).
 */
export function deal(stage, card, { step, glow, from = 'below', rest = null, at = null }) {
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
  } else leaving = swap(stage, head + liftHTML(face, rest) + tail);
  const el = stage.querySelector('[data-deal]'), $s = sel => stage.querySelector(sel), spot = $s(':scope>.rv-spot:not(.rv-gone)');
  const R = RARITIES[card.rarity];
  let st = 'down';   // down | charging | up | gone
  let stop = null;   // stops the charge-up
  // A Legendary's charge-up is made ready while it waits face down, once it has come in.
  const ready = charges(card) ? ahead(() => legendKit(el, card), 650) : null;
  glow();
  // From the pile or from below, a moment after the card before it started leaving, so it rises under it, not through it.
  if (here) settle(spot, y0 - spot.getBoundingClientRect().top);
  else if (from === 'pile') draw(spot, leaving ? AFTER_LEAVE : 0); else if (from === 'burst') unveil(spot, at); else rise(spot, leaving ? AFTER_LEAVE : 0);

  // `blast`: its back has just blown up (chargeUp), so it does not turn: its front is there at once, and it lands.
  function flip(o, blast = false) {
    st = 'up';
    if (blast) {
      const turn = el.querySelector('.in');
      turn.style.transition = 'none';
      el.classList.add('flipped');
      void turn.offsetWidth;
      turn.style.transition = '';
      slam(spot);
    } else {
      el.classList.add('flipped');
      hop(spot);
      turnShade(el, moverOf(spot.querySelector(':scope>.rv-lift'))?.firstElementChild);
    }
    shine(el, card);
    if (card.ver && !still()) lightUp(el, blast ? LAND_MS : 0);
    el.setAttribute('aria-label', o.label);
    const name = $s('.rname');
    name.textContent = rarityName(card.rarity, card.ver);
    name.style.color = R.color;
    if (blast) name.animate([{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.92)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: LAND_MS, easing: 'ease-out', fill: 'backwards' });
    glow(card.rarity >= 2 ? lightOf(card) : '');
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
      stop = chargeUp(el, card, ready, alive => { stop = null; if (alive && st === 'charging') flip(o, true); });
      return true;
    },
    cancel() { st = 'gone'; stop?.(); stop = null; },
    /** down | charging | up | gone: holding the card (packs.js) waits for a charge-up, then goes on. */
    state: () => st,
  };
}
