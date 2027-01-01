// The hand of the "Mano di 3" variant (docs/variante-mano.md), in a battle (fight.js): the cards side by side at the
// bottom, to play into your slot with a tap (it flies there, growing) or by dragging it there; dragged along the hand
// they reorder, the others opening a gap where it will go. Used in defence (in attack the hand is a pile: ui/pile.js).
//
// How it moves: every card has a place
// to be and closes on it by a share of the way each frame (a lerp, so every move is smooth and can change halfway);
// the dragged card follows the finger with drag.js's physics (the lever, the turn, the 3D lean, the lift off its
// shadow). The cards are in a layer over the whole battle screen, so they can fly into the slot; their places come
// from the room the battle leaves them (`room`), measured when the hand is shown, not at each frame. Only transform
// and opacity move, on layers that are there from the start (fight.css: the card's face, its shadow), so nothing is
// painted while they do; the sheen of the Epics and Legendaries waits meanwhile (.mv).
import { cardHTML, ICONS, lean, statSquare } from './card.js';
import { changeHTML, pointsHTML } from './catalysts.js';
import { held, leverOf, TUNE, still, share, MOVE, write, castShade } from './drag.js';
import { aim, ray, grow, screen, FIELD_Z, LANDED } from './sun.js';
import { point, tangent, sine as ease } from './flight.js';

// At rest the cards are held as a light fan: each over the one on its left by the coloured border only (3.2cqw,
// card.css .front), so the values on them (.hd-val) stay clear; turned by TILT degrees a place from the middle, and
// lower by DROP (share of the card's width) times the square of the places from the middle.
const OVERLAP = .032;
const TILT = 1.8;
const DROP = .03;
const LIFTED = 9;        // z-index of a card dragged or flying, over the hand (the hand's are 1…n, left to right)
const BOTTOM = 14;       // px under the cards, to the bottom of the room
const SPEED = 12;        // the hand closing on its places (per second)
const FLY_MS = 460;      // a tapped card flying into the slot
const SLIDE_MS = 420;    // the hand sliding down off the screen, or back up
// How much higher a card of the hand is at the top of its lift, for its shadow (sun.js): less than a pack (drag.js
// RISE), so the shadow of a card dragged stays near it.
const HAND_RISE = .8;
const SLOT_BLUR = 7;     // px of blur of the slot's shadow (fight.css .ft-shade)
// A card's shadow comes from its height (c.h): the hand's (.hd-sh --z, low: the cards held overlap, so their shadows
// stay near them) in the hand and while dragged, the field's (FIELD_Z) in the slot; it rises on its way there. On the
// same way (c.land, 0 to 1) the card takes the pose the slot's rocking starts from (LANDED), so nothing changes as the
// slot takes it.

/** Where the n cards of a hand stand in a room { x, y, w, h } (its centre and size), cards w wide: their centres and
 *  turns (r, degrees), as a light fan. At the bottom of the room, so that above them there is room for the statistic
 *  attacked (the red bar). */
export function places(n, room, w) {
  const step = w * (1 - OVERLAP), x0 = room.x - (n - 1) * step / 2, mid = (n - 1) / 2;
  const y = Math.max(room.y, room.y + room.h / 2 - w * 7 / 10 - BOTTOM);
  return Array.from({ length: n }, (_, i) => ({ x: x0 + i * step, y: y + DROP * w * (i - mid) ** 2, r: TILT * (i - mid) }));
}

/** A card's width in a room for `size` cards: the fan as wide as the room (its outer corners, turned, included), and as
 *  tall (5:7). */
export const cardWidth = (room, size) => {
  const turn = size > 1 ? 1.4 * Math.sin(TILT * (size - 1) / 2 * Math.PI / 180) : 0;
  return Math.max(40, Math.min(room.w / (1 + (size - 1) * (1 - OVERLAP) + turn), room.h * 5 / 7));
};

/** The place the dragged card would go, among n + 1 (the others and the gap): the nearest to the finger's x. */
export function insertAt(n, room, w, fx) {
  const ps = places(n + 1, room, w);
  let best = 0;
  ps.forEach((p, i) => { if (Math.abs(p.x - fx) < Math.abs(ps[best].x - fx)) best = i; });
  return best;
}

/**
 * The hand, in `layer` (positioned over the battle screen). size: cards in a full hand. card(id) -> the card.
 * face(id) -> the card's HTML (by default the card, flat; between two phones with its mark).
 * target(): the slot's rectangle (getBoundingClientRect). on: { play(id): it left the hand toward the slot,
 * arrive(id): it reached the slot (the battle draws it there, the hand drops it) }.
 */
export function makeHand(layer, { size, card, face = id => cardHTML(card(id), { mode: 'flat' }), target, on }) {
  let cards = new Map(), order = [], room = null, w = 0, down = true, enabled = false, raf = 0, last = 0, dirty = false;
  // Where the layer is on the screen (`org`), the screen and the shadows' height at rest (--z), for the shadows
  // (sun.js), and the slot (`slot`, in the layer): read with the room or when first needed in a turn, never at every
  // frame. Read at the start of every frame, the slot's rect made the browser restyle the battle in the middle of it
  // (its animations had just moved on).
  let org = { left: 0, top: 0, width: 0, height: 0 }, S = null, Z = 0, slot = null;
  // The hand going down or up: how far below its places (px), eased in time (a lerp of that length would start
  // too fast, as if the cards vanished).
  let slide = { from: 0, to: 0, t0: 0 };
  let drag = null; // { c, from (its place before), off, lever, finger, gap }
  let press = null; // a finger down on a card, not yet a drag: { c, x, y, pid }
  let told = null; // the statistic to defend, while the values are over the cards: { k, read } (values())
  layer.classList.add('down');
  const reduce = still();
  const tune = reduce ? { ...TUNE, follow: TUNE.follow * 2, maxTilt: 0, lean: 0, swing: 0, lift: 0 } : TUNE;
  const speed = reduce ? SPEED * 2 : SPEED;
  const pose = reduce ? { up: 0, far: 0, small: 0 } : LANDED; // with less motion the slot's card does not rock

  const local = r => ({ x: r.left - org.left + r.width / 2, y: r.top - org.top + r.height / 2, w: r.width, h: r.height });
  const slotNow = () => slot ??= local(target());
  // Down off the screen, glow and shadow too (the layer does not clip: the battle's dialog does).
  const hideBy = () => org.height - room.y + w * 7 / 5 + 40;
  const slideAt = now => slide.from + (slide.to - slide.from) * ease((now - slide.t0) / (reduce ? SLIDE_MS / 2 : SLIDE_MS));
  const sliding = now => now - slide.t0 < (reduce ? SLIDE_MS / 2 : SLIDE_MS);

  function make(id, bare) {
    const el = document.createElement('div');
    el.className = 'hd-c';
    el.dataset.id = id;
    el.innerHTML = `<span class="hd-sh"></span><div class="hd-tilt">${bare ? '' : face(id)}</div><span class="hd-val" hidden></span>`;
    el.style.width = w + 'px';
    layer.append(el);
    const c = { id, el, bare, tilt: el.querySelector('.hd-tilt'), sh: el.querySelector('.hd-sh'), val: el.querySelector('.hd-val'), art: el.querySelector('.r-4 .c-art'),
      x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0, r: 0, rx: 0, ry: 0, s: 1, lift: 0, land: 0, mode: 'hand' };
    el.addEventListener('pointerdown', e => grabCard(e, c));
    cards.set(id, c);
    return c;
  }

  /** The card of a place still bare (set()). */
  function dress(c) {
    if (!c?.bare) return;
    c.bare = false;
    c.tilt.innerHTML = face(c.id);
    c.art = c.el.querySelector('.r-4 .c-art');
    square(c);
  }

  /** On the card too, the statistic to defend (that alone) at what the catalysts make of it, with a "+" or a "-" for each point, as in the
   *  pile of the attack and then in the slot (fight.js changeStat); with none to defend, the printed square is back. */
  function square(c) {
    if (c.now) { c.now.replaceWith(c.was); c.now = c.was = null; }
    if (!told || c.bare) return;
    const { v, was } = told.read(c.id), st = v !== was && c.tilt.querySelector(`.front .st-${told.k}`);
    if (!st) return;
    const box = document.createElement('span');
    box.innerHTML = statSquare(told.k, v, card(c.id).est?.includes(told.k), pointsHTML(v - was), ' now');
    c.was = st;
    c.now = box.firstElementChild;
    st.replaceWith(c.now);
  }

  /** Where each card should be: the hand's places (with the dragged card's gap), down off the screen when hidden. */
  function aims(now = performance.now()) {
    const out = new Map(), n = order.length + (drag?.gap != null ? 1 : 0), ps = places(n, room, w), dy = slideAt(now);
    let k = 0;
    for (const id of order) {
      if (drag?.gap === k) k++;
      out.set(id, { x: ps[k].x, y: ps[k].y + dy, s: 1, r: ps[k].r, z: k + 1 });
      k++;
    }
    return out;
  }

  function draw(c) {
    const h = w * 7 / 5;
    write(c, 'at', c.el, 'transform', `translate(${(c.x - w / 2).toFixed(2)}px,${(c.y - h / 2).toFixed(2)}px) rotate(${c.r.toFixed(3)}deg) scale(${c.s.toFixed(4)})`);
    write(c, 'tilt', c.tilt, 'transform', c.rx || c.ry ? `perspective(700px) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg)` : '');
    // Away from the sun where the card is, from higher as it rises: in the slot its height is the field's, so it lands
    // where the slot's own shadow is. The Legendary molecule's follows the same light, so it is already the slot's as
    // the card lands, instead of the hand's until then.
    if (!S) { S = screen(); Z = parseFloat(getComputedStyle(c.sh).getPropertyValue('--z')) || 0; }
    castShade(c, ray({ x: org.left + c.x, y: org.top + c.y }, S.w, S.h), (c.h ?? Z) * (1 + HAND_RISE * c.lift) * (1 + pose.far * c.land), pose.up * c.land);
    // Its size too, from the hand's to the slot's (in the hand it is the CSS's).
    if (c.land) write(c, 'grow', c.sh, 'scale', (grow(Z) + (grow(FIELD_Z) * (1 - pose.small) - grow(Z)) * c.land).toFixed(4));
  }

  function frame(now) {
    const dt = Math.min(1 / 20, Math.max(1 / 240, (now - last) / 1000));
    last = now;
    dirty = false;
    const a = share(speed, dt), b = share(TUNE.turn, dt), at = aims(now);
    let moving = sliding(now);
    for (const c of cards.values()) {
      if (c.mode === 'drag') {
        Object.assign(c, held(c, { x: drag.finger.x - drag.off.x, y: drag.finger.y - drag.off.y }, drag.lever, dt, tune));
        c.h = (c.h ?? Z) + (Z - (c.h ?? Z)) * a;
        moving = true;
      } else if (c.mode === 'fly') {
        const f = c.fly, u = Math.min(1, (now - f.t0) / (reduce ? FLY_MS / 2 : FLY_MS));
        Object.assign(c, flyAt(f, ease(u)));
        c.h = f.h0 + (f.h1 - f.h0) * ease(u);
        c.land = ease(u);
        if (u >= 1) { arrive(c); continue; }
        moving = true;
      } else {
        // In the hand, or going into the slot (let go over it): a lerp to its place.
        const to = c.mode === 'slot' ? slotAim() : at.get(c.id);
        if (!to) continue;
        c.x += (to.x - c.x) * a; c.y += (to.y - c.y) * a; c.s += (to.s - c.s) * a;
        const r = to.r ?? 0;
        const hz = c.mode === 'slot' ? FIELD_Z : Z;
        c.h = (c.h ?? Z) + (hz - (c.h ?? Z)) * a;
        if (c.mode === 'slot') c.land += (1 - c.land) * a;
        c.r += (r - c.r) * b; c.rx *= 1 - b; c.ry *= 1 - b; c.lift *= 1 - b;
        // Over the one on its left, under the one on its right: at once when it is let go (waiting until it was in its
        // place showed it over the next card a moment, then under it).
        if (to.z && c.el.style.zIndex != to.z) c.el.style.zIndex = to.z;
        const near = Math.hypot(to.x - c.x, to.y - c.y) < .4 && Math.abs(to.s - c.s) < .002 && Math.abs(c.r - r) + Math.abs(c.rx) + Math.abs(c.ry) < .05;
        if (near) {
          c.x = to.x; c.y = to.y; c.s = to.s; c.r = r; c.h = hz; c.rx = c.ry = c.lift = 0;
          if (c.mode === 'slot') { arrive(c); continue; }
        }
        else moving = true;
      }
      draw(c);
    }
    // Something changed during the frame (a card landed and the hand goes down): one more.
    raf = moving || dirty ? requestAnimationFrame(frame) : 0;
    // All still: the sheen again, and the Legendary molecules' shadows from where each card stands (once, not while
    // they move).
    if (raf) return;
    layer.classList.remove('mv');
    for (const c of cards.values()) { aim(c.el, { x: org.left + c.x, y: org.top + c.y }); if (c.art) lean(c.art, 0, 0); }
  }
  // The first frame moves by a whole frame already (`last`), not a moment after the finger.
  const run = () => { dirty = true; if (!raf && room) { last = performance.now() - 1000 / 60; layer.classList.add('mv'); raf = requestAnimationFrame(frame); } };

  const slotAim = () => { const s = slotNow(); return { x: s.x, y: s.y - pose.up, s: s.w / w }; };

  /**
   * A flight from where card c is to `to` ({ x, y, s }), as the cards flying into a deck (flight.js) do it: the card
   * turns to lie along its way (either end first, so it never turns round) and leans back in 3D, lifted off its
   * shadow; it grows to the slot's size. The way is a single bend, never an S: out of the hand it rises up, already
   * toward the slot (a low arc, nearly direct: the closer the two shares of p[1], the straighter), and then turns to it.
   */
  function flight(c, to) {
    const a = { x: c.x, y: c.y }, dx = to.x - a.x, dy = to.y - a.y;
    const side = Math.sign(dx) || 1, dirY = Math.sign(dy) || -1;
    const p = [a, { x: a.x + dx * .21, y: a.y + dy * .39 }, { x: to.x - dx * .31, y: to.y - dy * .31 }, to];
    c.mode = 'fly';
    c.el.style.zIndex = LIFTED;
    c.fly = { path: p, s0: c.s, s1: to.s, r0: c.r, r1: to.r ?? 0, h0: c.h ?? Z, h1: FIELD_Z, side, dirY, t0: performance.now() };
  }
  function flyAt(f, e) {
    // Its turn in the fan (from the one it leaves to the one it goes to, none in the slot) under the turn of the flight.
    const p = point(f.path, e), env = Math.sin(Math.PI * e), base = f.r0 + (f.r1 - f.r0) * e;
    const out = { x: p.x, y: p.y, s: (f.s0 + (f.s1 - f.s0) * e) * (1 + .05 * env), lift: .8 * env, r: base, rx: 0, ry: 0 };
    if (reduce) return out;
    const tg = tangent(f.path, e);
    let r = Math.atan2(tg.y, tg.x) * 180 / Math.PI + 90;
    while (r > 90) r -= 180;
    while (r < -90) r += 180;
    // Along its way in the middle of the flight, straight again as it lands.
    return { ...out, r: base + r * env, rx: 14 * env * -f.dirY, ry: -12 * f.side * env };
  }

  function arrive(c) {
    c.el.remove();
    cards.delete(c.id);
    on.arrive(c.id);
  }

  /** The card leaves the hand toward the slot: flying (a tap) or with a lerp (let go over it). */
  function play(c, how) {
    order = order.filter(id => id !== c.id);
    c.val.hidden = true;
    c.el.classList.add('going');
    // The slot's blur once the card is as large: changed once, as it leaves (at every frame it would be blurred again).
    c.sh.style.filter = `blur(${(SLOT_BLUR * w / slotNow().w).toFixed(1)}px)`;
    if (how === 'fly') flight(c, slotAim());
    else c.mode = 'slot';
    on.play(c.id);
    run();
  }

  /* ---- the finger ---- */
  function grabCard(e, c) {
    if (!e.isPrimary || e.button > 0 || press || drag || !enabled || c.mode !== 'hand' || down) return;
    e.preventDefault();
    press = { c, x: e.clientX, y: e.clientY, pid: e.pointerId };
    listen();
  }
  const listen = () => { addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  const unlisten = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  const fingerAt = e => ({ x: e.clientX - org.left, y: e.clientY - org.top });
  // Near the hand: the dragged card (where the finger holds it) still over the row of the cards, by about a third.
  const inRoom = f => Math.abs(f.y - drag.off.y - places(1, room, w)[0].y) < w * 7 / 5 * .7 && Math.abs(f.x - room.x) < room.w / 2 + w * .3;
  const overSlot = (c, f) => {
    const s = slotNow();
    return (Math.abs(f.x - s.x) < s.w * .6 && Math.abs(f.y - s.y) < s.h * .6) || Math.hypot(c.x - s.x, c.y - s.y) < s.w * .55;
  };

  function startDrag(c, f, from) {
    c.mode = 'drag';
    c.el.classList.add('held');
    // Over the other cards while held (let go in the hand, it goes back to its own level at once).
    c.el.style.zIndex = LIFTED;
    const off = { x: f.x - c.x, y: f.y - c.y };
    drag = { c, from, off, lever: leverOf(off, w * c.s, w * 7 / 5 * c.s), finger: f, gap: from };
    order = order.filter(id => id !== c.id);
    c.val.hidden = c.val.dataset.on !== '1';
  }

  function move(e) {
    if (e.pointerId !== press?.pid && e.pointerId !== drag?.pid) return;
    const f = fingerAt(e);
    if (press) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < MOVE) return;
      const p = press;
      press = null;
      const c = p.c;
      startDrag(c, f, order.indexOf(c.id));
      drag.pid = p.pid;
      run();
    }
    if (!drag) return;
    drag.finger = f;
    // Near the hand the others open a gap where it would go; away from it they close up in the middle (it is out of
    // the hand), and open again when it comes back.
    drag.gap = inRoom(f) ? insertAt(order.length, room, w, f.x) : null;
  }

  function up(e) {
    if (e.pointerId !== press?.pid && e.pointerId !== drag?.pid) return;
    unlisten();
    if (press) {
      // A tap: the card flies into the slot.
      const p = press;
      press = null;
      return play(p.c, 'fly');
    }
    if (!drag) return;
    // Let go away from the hand (no gap): back to the place it came from.
    const { c } = drag, gap = drag.gap ?? drag.from, f = fingerAt(e);
    drag = null;
    c.el.classList.remove('held');
    c.mode = 'hand';
    if (overSlot(c, f)) return play(c, 'slot');
    order.splice(Math.min(gap, order.length), 0, c.id);
    run();
  }

  return {
    /** Measure the room (an element of the battle screen) and lay out `ids` (the hand: kept, new ones at the end).
     *  bare: the new ones without their card, which comes with dress(), or at the latest when the hand comes up. */
    set(roomEl, ids, bare = false) {
      org = layer.getBoundingClientRect(); S = null; slot = null;
      room = local(roomEl.getBoundingClientRect());
      w = cardWidth(room, size);
      // Down and still: down by as much as this room needs.
      if (down && !sliding(performance.now())) slide = { from: hideBy(), to: hideBy(), t0: 0 };
      for (const [id, c] of cards) if (!ids.includes(id) && c.mode === 'hand') { c.el.remove(); cards.delete(id); }
      order = order.filter(id => ids.includes(id));
      const at = places(size, room, w);
      for (const id of ids) if (!order.includes(id)) {
        order.push(id);
        const c = make(id, bare), p = at[Math.min(order.length - 1, at.length - 1)];
        // A new card waits under its place, off the screen, and comes up with the hand.
        Object.assign(c, { x: p.x, y: p.y + slideAt(performance.now()), r: p.r });
        draw(c);
      }
      for (const c of cards.values()) { c.el.style.width = w + 'px'; if (!bare) dress(c); }
      run();
    },
    /** Whether some place is still bare; dress(): the card of the first one. */
    get bare() { return [...cards.values()].some(c => c.bare); },
    dress() { dress([...cards.values()].find(c => c.bare)); },
    /** Slide the hand up (playable) or down off the screen. */
    show(up = true) {
      if (up) cards.forEach(dress);
      const now = performance.now(), to = up ? 0 : hideBy();
      if (down !== !up || slide.to !== to) slide = { from: room ? slideAt(now) : to, to, t0: now };
      down = !up;
      layer.classList.toggle('down', down);
      enabled = up;
      run();
    },
    /** The top of the hand's cards when up (in the page), the values over them included. */
    top() { return org.top + places(1, room, w)[0].y - w * 7 / 10 - 16; },
    enable(on) { enabled = on; },
    /** The big value over each card (defence), of statistic k: green if the card would win the turn, grey if it would
     *  tie (the pot), red if it would lose; the card's own square changes with it (square()). k null: none. read(id) -> { v: what it is worth, was: on the card, d: 1 it
     *  wins | 0 a tie | -1 it loses }. */
    values(k, read) {
      told = k ? { k, read } : null;
      for (const c of cards.values()) {
        square(c);
        const { v, was, d } = k ? read(c.id) : { v: 0, was: 0, d: 0 };
        c.val.dataset.on = k ? '1' : '';
        c.val.hidden = !k || c.mode !== 'hand';
        c.val.classList.toggle('win', d > 0);
        c.val.classList.toggle('tie', !d);
        c.val.classList.toggle('lose', d < 0);
        if (k) c.val.innerHTML = `${ICONS[k]}<b>${v}</b>${changeHTML(v, was)}`;
      }
    },
    get order() { return order; },
    /** The order changed elsewhere (the pile of the attack, ui/pile.js): the same cards, in `ids`' order. */
    reorder(ids) { order = [...ids.filter(id => order.includes(id)), ...order.filter(id => !ids.includes(id))]; run(); },
    get busy() { return !!drag || !!press || [...cards.values()].some(c => c.mode === 'fly' || c.mode === 'slot'); },
    clear() { cancelAnimationFrame(raf); raf = 0; unlisten(); for (const c of cards.values()) c.el.remove(); cards = new Map(); order = []; drag = press = null; },
  };
}
