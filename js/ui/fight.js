// A battle, full screen: your card and the other's (face down), the statistic bars sliding in, the comparison, the
// cards going to the winner; the end screen. Against the computer (cfg.hand, "Mano di 3", docs/variante-mano.md): the
// rules are in hand.js; in attack your hand is a pile of cards one over the other, and you tap a statistic on one of
// them (card and statistic in one tap); in defence the hand of ui/hand.js, where you play a card; the tutorial
// bubbles of the first battle, and the pack. Between two phones (cfg.pvp, with cfg.hand: pvp.js): every card in a hand
// has a mark (circle, triangle, square); in attack you play from the pile and say mark and statistic aloud, then tap the
// mark the other says; in defence you tap the other's mark and statistic (its card turns face up), play a card and say
// its mark. Then the check code, "Rifai il turno", "Annulla ultimo turno" and the rematch. The rules are pure; this
// module only draws and times them. (The classic rules of battle.js, a card at a time, are no longer played: to be
// removed, docs/variante-mano.md, "Da fare".)
import { $, esc, buzz, key } from '../util.js';
import { MAX_TURNS, HAND_TURNS, HAND_SIZE } from '../appsettings.js';
import { STATS } from '../cards.js';
import { rng, options, newBattle, playTurn, winOdds, cpuPick } from '../battle.js';
import { newHand, playHand, cpuAttack, cpuDefend, cardsOf } from '../hand.js';
import { replay, matchCards, isA, checkCode, SHAPES, COLORS, MARKS, playMove, cardOfMark } from '../pvp.js';
import { rewardState } from '../duel.js';
import { ENEMIES, BOSS } from '../enemies.js';
import { duel, winBattle, duelSeen } from '../actions.js';
import { savePvp } from '../store.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS, statName, leanStyle } from './card.js';
import { still, glowIn } from './reveal.js';
import { fly, deal, hop, pulse, turnShade, point } from './flight.js';
import { aimAll, ray, grow, screen, FIELD_Z } from './sun.js';
import { makeHand } from './hand.js';
import { makePile } from './pile.js';

let byId = () => null, odds = null, goPacks = () => {};
// The battle being played: its settings, the game (battle.js), the cards by their id in the game, the random numbers,
// the phase and the last turn.
// phase: deal | pick (bars shown) | cpu (the computer picks) | reveal | next (waiting for a tap) | take | end
let cfg = null, b = null, look = () => null, rnd = null, phase = 'idle', last = null, tips = {};
// The counts on the boxes follow the cards on screen, not only the game: the card on the field has left its deck
// (onField, until the turn is played), and the cards still flying into a box (inc) or not yet out of the pot (potOut)
// are not counted where they go, or are still counted where they are. Each card that lands adds one.
// With the variant the cards played still count where they were until they leave the slot (keep), and the one that
// goes back to its own deck is counted all along.
let onField = false, inc = { p: 0, e: 0, pot: 0 }, potOut = 0, keep = { p: 0, e: 0 };
const calm = () => { onField = false; inc = { p: 0, e: 0, pot: 0 }; potOut = 0; keep = { p: 0, e: 0 }; $('ftFly')?.replaceChildren(); };
// The variant: the hand on screen (ui/hand.js) and the turn being chosen: { a: attacker's card, stat, d: defender's }
// (between two phones each one known once tapped).
let hand = null, pile = null, move = null;
// The same card can be twice in a hand (a substance in both decks: you win the other's copy), so the hand on screen
// knows its cards by a key of their own, "id.n", kept from a turn to the next for the cards still there.
let handKeys = [], keyN = 0;
const keyId = k => parseInt(k, 10);
function keysOf(ids) {
  const pool = [...handKeys];
  handKeys = ids.map(id => { const i = pool.findIndex(k => keyId(k) === id); return i >= 0 ? pool.splice(i, 1)[0] : `${id}.${++keyN}`; });
  return handKeys;
}
const maxTurns = () => cfg.hand ? HAND_TURNS : MAX_TURNS;

const svg = (d, w = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const X = svg('<path d="M6 6l12 12M18 6 6 18"/>');
const UNDO = svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', 2.4);
const RETRY = svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>');
const CLOCK = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 2.2);
const UNLOCK = svg('<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>', 2.4);
const foeText = () => cfg.pvp ? cfg.foe : t('enemy.' + cfg.enemy.id);
const foeName = () => esc(foeText());
const glow = c => glowIn($('fightDlg'))(c);
/** The enemy's name by its score: whole if it fits, else its short form (the title of a boss, the name of a family
 *  without its article: enemy.<id>.short), smaller if needed, not cut with dots. Elsewhere (messages, the end) it stays whole. */
function fitFoe() {
  const el = $('ftFoeN');
  if (!el || cfg.pvp) return;
  el.textContent = t('enemy.' + cfg.enemy.id);
  el.style.fontSize = '';
  if (el.scrollWidth > el.clientWidth) el.textContent = t('enemy.' + cfg.enemy.id + '.short');
  // Not even that (a narrow phone): a smaller letter, down to 11 px.
  if (el.scrollWidth > el.clientWidth) el.style.fontSize = Math.max(11, Math.floor(parseFloat(getComputedStyle(el).fontSize) * el.clientWidth / el.scrollWidth)) + 'px';
}
addEventListener('resize', () => { if ($('fightDlg')?.open) fitFoe(); });
// The pauses give time to read what happens (the same with reduced motion); dropped if the battle was closed or
// rebuilt (undo) meanwhile.
const later = (ms, fn) => { const mine = b; setTimeout(() => { if (b && b === mine) fn(); }, ms); };
// The bars, once one is chosen, are taken out of the layout where they are: the message above may grow to two lines
// (a tie with a long name), which would push them down while they leave.
const pin = el => el && Object.assign(el.style, { position: 'absolute', top: el.offsetTop + 'px', left: el.offsetLeft + 'px', width: el.offsetWidth + 'px' });

/**
 * Start a battle. Against the computer: c = { index, enemy, deck, tutorial, hand (the variant), onAgain }. Between two phones:
 * c = { pvp: match (pvp.js, saved after every move), foe: the other's name, onClose }.
 */
export function start(c) {
  cfg = c;
  tips = {};
  last = null;
  calm();
  if (c.pvp) {
    // The other's cards are drawn from this phone's catalogue, with the statistics of the QR (those that count).
    const m = new Map([...matchCards(c.pvp)].map(([id, s]) => [id, { ...byId(s.id), stats: s.stats }]));
    look = id => m.get(id);
    b = replay(c.pvp, look);
  } else {
    look = byId;
    rnd = rng((Date.now() ^ Math.floor(Math.random() * 2 ** 32)) >>> 0);
    b = c.hand ? newHand(c.deck, c.enemy.cards, rnd) : newBattle(c.deck, c.enemy.cards, rnd);
  }
  hand?.clear();
  pile?.stop();
  pile = null;
  hand = null;
  move = null;
  handKeys = [];
  // The variant: an empty place under each slot, where its card will go (it stays while a card is dealt over it).
  const holes = c.hand ? '<div class="ft-hole me" id="ftHoleMe"></div><div class="ft-hole foe" id="ftHoleFoe"></div>' : '';
  const right = c.pvp ? `<button class="icon ft-quit" id="ftUndo" data-act="undo" aria-label="${t('pvp.undo')}" hidden>${UNDO}</button>` : '';
  $('fight').innerHTML = `<div class="ft-top"><button class="icon ft-quit" data-act="quit" aria-label="${t(c.pvp ? 'pvp.quitTitle' : 'fight.quit')}">${X}</button><div class="ft-turn" id="ftTurn"></div><span class="ft-sp">${right}</span></div>
<div class="ft-score"><div class="ft-side me"><b><span id="ftP"></span></b><span>${t('fight.you')}</span></div><div class="ft-pot"><span>${t('fight.pot')}</span><b id="ftPot">0</b></div><div class="ft-side foe"><b><span id="ftE"></span></b><span id="ftFoeN">${foeName()}</span></div></div>
<div class="ft-cards" id="ftCards">${holes}<div class="ft-slot me" id="ftMe"></div><div class="ft-slot foe" id="ftFoe"></div></div>
<div class="ft-msg" id="ftMsg" aria-live="polite"></div>
<div class="ft-act" id="ftAct"></div>
<div class="ft-fly" id="ftFly" aria-hidden="true"></div>${c.hand ? '<div class="hd" id="ftHand"></div>' : ''}
<div class="coach" id="ftCoach" hidden><p id="ftCoachT"></p><button class="btn pri" data-act="tip">${t('tut.ok')}</button></div>`;
  $('fight').classList.toggle('hand', !!c.hand);
  glow();
  // A rematch starts in the dialog already open.
  if (!$('fightDlg').open) $('fightDlg').showModal();
  fitFoe();
  if (c.hand) hand = makeHand($('ftHand'), {
    size: HAND_SIZE, card: k => look(keyId(k)), face: k => marked(cardHTML(look(keyId(k)), { mode: 'flat' }), keyId(k)),
    target: () => $('ftMe').getBoundingClientRect(),
    on: { play: onPlay, arrive: onArrive },
  });
  nextTurn();
}

function counts() {
  const f = onField ? 1 : 0;
  // The variant: the cards in all, deck and hand (the other's hand is not seen, so its count says how many it holds).
  const n = side => cfg.hand ? cardsOf(b, side) + keep[side] : b[side].length - f;
  const p = Math.max(0, n('p') - inc.p), e = Math.max(0, n('e') - inc.e);
  $('ftP').textContent = p;
  $('ftE').textContent = e;
  $('ftPot').textContent = Math.max(0, b.pot.length * 2 + potOut - inc.pot);
  $('ftP').setAttribute('aria-label', t('fight.cards', { n: p }));
  $('ftE').setAttribute('aria-label', t('fight.cards', { n: e }));
}

/** The turn at the top: "Turno n/max", orange in the last 5 turns but one and red, blinking softly, in the last
 *  (the game ends after it: it should not come as a surprise); the tie-break's own label after max. */
function turnLabel(sd, max) {
  const n = b.turn + 1, el = $('ftTurn');
  el.classList.toggle('sd', sd);
  el.classList.toggle('late', !sd && n > max - 5 && n < max);
  el.classList.toggle('last', !sd && n === max);
  el.textContent = sd ? t('fight.sudden') : t('fight.turn', { n, max });
}

/** The box a card goes into: a deck ('p', 'e') or the pot. */
const box = to => to === 'pot' ? $('ftPot') : $(to === 'p' ? 'ftP' : 'ftE').parentElement;

/** A card on the field: the shadow under it, and the card floating over it. */
const slotHTML = card => `<div class="ft-lift"><span class="ft-shade"></span><div class="ft-float">${card}</div></div>`;
/** Put a card on the field in `slot`, its shadow away from the sun where it stands (sun.js). `cls`: of its lift. */
const put = (slot, card, cls = '') => { slot.innerHTML = slotHTML(card); if (cls) slot.firstElementChild.classList.add(cls); aimAll(slot); };

function nextTurn() {
  if (b.over) return end();
  if (cfg.hand) return nextHand();
  phase = 'deal';
  glow();
  // The top card of each deck comes out onto the field.
  onField = true;
  counts();
  // The tie-break (battle.js): after MAX_TURNS turns with equal decks the next won turn wins. A red pulse around the
  // screen while it lasts, and a banner when it starts.
  const sd = b.turn >= MAX_TURNS;
  $('ftSd')?.remove(); // the banner of a turn taken back (undo)
  $('fightDlg').classList.toggle('sudden', sd);
  turnLabel(sd, MAX_TURNS);
  const wait = b.turn === MAX_TURNS ? (banner(), 2250) : still() ? 250 : 450;
  const pc = look(b.p[0]), ec = look(b.e[0]);
  // The slots back as they were, without fading back from the last result (win, lose, gone).
  for (const [id, side] of [['ftMe', 'me'], ['ftFoe', 'foe']]) { $(id).style.transition = 'none'; $(id).className = 'ft-slot ' + side; }
  put($('ftMe'), cardHTML(pc));
  put($('ftFoe'), cardHTML(ec, { mode: 'deal' }));
  void $('ftCards').offsetWidth;
  for (const id of ['ftMe', 'ftFoe']) $(id).style.transition = '';
  // Yours slides in from the left, the other's from the right, a moment later.
  deal($('ftMe'), -1);
  deal($('ftFoe'), 1, 110);
  $('ftMsg').textContent = '';
  $('ftMsg').className = 'ft-msg';
  $('ftAct').className = 'ft-act';
  $('ftAct').innerHTML = '';
  if (cfg.pvp) {
    // Undo goes back to the turn before; on a result, "Cambia statistica" does it for the turn just played.
    $('ftUndo').hidden = !cfg.pvp.moves.length;
    later(wait, b.att === 'p' ? showBars : showDefence);
    return;
  }
  later(wait, b.att === 'p' ? showBars : cpuTurn);
}

function banner() {
  $('fight').insertAdjacentHTML('beforeend', `<div class="ft-sd" id="ftSd" role="status"><b>${t('fight.suddenT')}</b><span>${t('fight.suddenText')}</span></div>`);
  buzz([70, 110, 70, 420, 70, 110, 70]);
  later(2200, () => $('ftSd')?.remove());
}

/* ---- the variant: a hand of cards ---- */
// A turn: the slots empty; in attack your hand comes up, you play a card (it flies into your slot), the hand goes down
// and the card's bars come in; tapping or dragging the card back (before a statistic) brings the hand up again. In
// defence the computer plays its card face down and its statistic comes in as the red bar (at the top of the room, the
// hand under it); your hand comes up with each card's value over it, and the card you play is compared as soon as it
// lands.
function nextHand() {
  phase = 'deal';
  glow();
  move = null;
  counts();
  const sd = b.turn >= HAND_TURNS;
  $('fightDlg').classList.toggle('sudden', sd);
  turnLabel(sd, HAND_TURNS);
  const wait = b.turn === HAND_TURNS ? (banner(), 2250) : still() ? 150 : 300;
  for (const [id, side] of [['ftMe', 'me'], ['ftFoe', 'foe']]) { $(id).style.transition = 'none'; $(id).className = 'ft-slot ' + side; $(id).innerHTML = ''; }
  void $('ftCards').offsetWidth;
  for (const id of ['ftMe', 'ftFoe']) $(id).style.transition = '';
  for (const id of ['ftHoleMe', 'ftHoleFoe']) $(id).classList.remove('full');
  // In attack the pile takes the slots' room: they are out of the way from now, not seen empty while it comes.
  $('fight').classList.toggle('pile', b.att === 'p');
  $('ftMsg').textContent = '';
  $('ftMsg').className = 'ft-msg';
  $('ftAct').className = 'ft-act';
  $('ftAct').innerHTML = '';
  // The hand as it is now, with the card drawn at its end (still down: it comes up with the hand).
  hand.values(null);
  hand.set($('ftAct'), keysOf(b.hand.p));
  if (cfg.pvp) {
    // Undo goes back to the turn before; on a result, "Rifai il turno" does it for the turn just played.
    $('ftUndo').hidden = !cfg.pvp.moves.length;
    return later(wait, b.att === 'p' ? choosePile : foeMarks);
  }
  later(wait, () => b.att === 'p' ? coach(tipsFor('p'), choosePile) : cpuHand());
}

/* ---- between two phones: the marks ---- */
// Each card in a hand has a mark (pvp.js): drawn on your cards (in the pile and in the hand, at the end of the family's
// line) and on the backs of the other's, which you tap when the other says it. Outlined, not filled: the check code's
// symbols are filled, and none of its shapes.
const MARK_D = {
  circle: '<circle cx="12" cy="12" r="7.5"/>',
  triangle: '<path d="M12 4.5 20 18.5H4z"/>',
  square: '<rect x="5" y="5" width="14" height="14" rx="1.5"/>',
};
const markName = k => t('pvp.mark.' + MARKS[k]);
const markHTML = k => `<i class="mk" role="img" aria-label="${markName(k)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true">${MARK_D[MARKS[k]]}</svg></i>`;
/** A card's HTML with its mark, between two phones (unchanged otherwise, or for a card with none). */
const marked = (html, id) => cfg?.pvp && b?.mark?.[id] !== undefined
  ? html.replace(/(<div class="c-fam">[^<]*)<\/div>/, `$1${markHTML(b.mark[id])}</div>`) : html;

/** The other's hand, face down, in the order of the marks: tap the one the other says. `on`: the one tapped. */
function foeHandHTML(on = null, caption = '') {
  const ks = b.hand.e.map(id => b.mark[id]).sort();
  return `<div class="fh" role="group" aria-label="${esc(t('pvp.foeHand', { name: cfg.foe }))}">${caption ? `<p class="fh-t">${esc(caption)}</p>` : ''}<div class="fh-row">${ks.map(k =>
    `<button class="fh-c${k === on ? ' on' : ''}" data-mark="${k}" aria-pressed="${k === on}"><i class="fl-back"></i>${markHTML(k)}</button>`).join('')}</div></div>`;
}

/** Defence: the other attacks. You tap the mark it says: its card comes face up into its slot. */
function foeMarks() {
  phase = 'mark';
  move = {};
  $('ftMsg').textContent = t('pvp.defend', { name: cfg.foe });
  $('ftAct').innerHTML = foeHandHTML();
}

/** A mark tapped on the other's hand: in defence, the attacker's card (then its statistic); in attack, the card the
 *  other defends with, and the turn is played. */
function tapMark(k) {
  if ((phase === 'mark' || phase === 'stat') && b.att === 'e') {
    const id = cardOfMark(b, 'e', k);
    if (id === undefined || (phase === 'stat' && id === move.a)) return;
    buzz(12);
    move = { a: id };
    foeCard(id, true);
    phase = 'stat';
    $('ftMsg').textContent = t('pvp.defendStat', { name: cfg.foe });
    const c = look(id);
    $('ftAct').innerHTML = foeHandHTML(k) + `<div class="ft-bars">${options(c).map((s, i) => barHTML(s, c.stats[s] || 0, i)).join('')}</div>`;
    return;
  }
  if (phase !== 'mark' || b.att !== 'p') return;
  const id = cardOfMark(b, 'e', k);
  if (id === undefined) return;
  move.d = id;
  commit();
  buzz(20);
  phase = 'reveal';
  for (const el of $('ftAct').querySelectorAll('.fh-c')) el.classList.add(+el.dataset.mark === k ? 'on' : 'out');
  foeCard(id);
  later(850, () => reveal(move.stat));
}

/** Defence: the statistic the attacker said. The red bar, as against the computer (tap it to go back to the marks and
 *  statistics), and your hand comes up with its values. */
function defStat(k) {
  if (phase !== 'stat') return;
  phase = 'card';
  buzz(20);
  move.stat = k;
  const v = look(move.a).stats[k] || 0;
  $('ftAct').innerHTML = `<div class="ft-bars foe" data-act="restat" role="button" aria-label="${t('pvp.restat')}">${barHTML(k, v, 0, 'foe pick')}</div>`;
  const bars = $('ftAct').querySelector('.ft-bars');
  bars.style.marginTop = Math.max(0, (hand.top() - $('ftAct').getBoundingClientRect().top - bars.offsetHeight) / 2) + 'px';
  hand.values(k, v);
  $('ftMsg').textContent = t('pvp.play');
  hand.show(true);
}

/** Back from your hand to the other's marks and the statistics (a wrong tap). */
function restat() {
  if (phase !== 'card' || !cfg.pvp || b.att !== 'e') return;
  hand.show(false);
  hand.values(null);
  const k = b.mark[move.a];
  phase = 'mark';
  tapMark(k);
}

/** The move complete: saved (it survives a reload), and undo hidden until the next turn. */
function commit() {
  cfg.pvp.moves.push([b.mark[move.a], move.stat, b.mark[move.d]]);
  savePvp(cfg.pvp);
  $('ftUndo').hidden = true;
}

/* ---- the variant, in attack: the pile ---- */
// Your cards one over the other, the first in front and whole, each of the others showing below it its name and its
// statistics; every statistic above 0 is a button. The slots are out of the way meanwhile (.pile), to leave the room
// to the pile. The cards are in the hand's order (the same in attack and defence), and can be reordered by dragging
// them (ui/pile.js): the new order goes back to the hand. By key (the same card can be there twice: keysOf).
function pileHTML(keys) {
  return keys.map(k => `<div class="pl-c" data-k="${k}"><span class="pl-sh"></span>${marked(cardHTML(look(keyId(k)), { mode: 'flat' }), keyId(k))}</div>`).join('');
}

/** The statistics of a card of the pile (by key) as buttons: the same icon and bar as on the card, each in its button;
 *  those that cannot be played are disabled (at 0, as in the normal mode: options() of battle.js, which leaves Cancro
 *  to a card all at 0). */
function statButtons(key) {
  const c = look(keyId(key)), can = options(c);
  return STATS.map(s => {
    const v = c.stats[s.id] || 0;
    return `<button class="pl-s" data-card="${key}" data-stat="${s.id}"${can.includes(s.id) ? '' : ' disabled'} aria-label="${esc(c.name)}: ${statName(s.id)} ${v}"><b class="st st-${s.id} v${v}${v ? '' : ' off'}${c.est?.includes(s.id) ? ' est' : ''}"></b></button>`;
  }).join('');
}

const ease = u => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2;
const PILE_IN = 460, PILE_FLY = 520, PILE_OUT = 420;

function choosePile() {
  phase = 'card';
  $('ftMsg').textContent = t(cfg.pvp ? 'pvp.attack' : 'fight.pick');
  $('fight').classList.add('pile');
  const keys = [...hand.order];
  $('ftAct').innerHTML = `<div class="pl" id="ftPile">${pileHTML(keys)}</div>`;
  for (const c of $('ftPile').children) c.querySelector('.c-stats').innerHTML = statButtons(c.dataset.k);
  pile = makePile($('ftPile'), keys, { onOrder: ks => hand.reorder(ks) });
  // The cards come up from under the screen, one after the other (the first, in front, first). They wait under the
  // screen for two frames: the first one, with the new pile to lay out and draw, is long, and an animation already
  // running would skip its start.
  if (still()) return;
  const mine = b, cards = [...$('ftPile').children].map(c => {
    const off = `translateY(${Math.round(innerHeight - c.getBoundingClientRect().top + 20)}px)`;
    c.style.transform = off;
    return { c, off };
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (b !== mine) return;
    cards.forEach(({ c, off }, i) => {
      const a = c.animate([{ transform: off }, { transform: 'none' }],
        { duration: PILE_IN, delay: i * 60, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'both' });
      c.style.transform = '';
      a.onfinish = () => a.cancel();
    });
  }));
}

/** A statistic tapped on a card of the pile (by key): the buttons go at once, and at once the card flies into your slot getting
 *  smaller (the way the hand's cards fly: one bend, turned along its way in the middle, straight as it lands) while the
 *  others slide down off the screen, each keeping its place in the pile's order (those in front of it pass in front); the slots are back meanwhile, and under them the bar of the statistic, as in the
 *  normal mode. The computer defends seeing your card. */
function pickPile(key, k) {
  if (phase !== 'card' || b.att !== 'p') return;
  const id = keyId(key);
  phase = 'reveal';
  pile?.stop();
  pile = null;
  // Played: out of the hand's keys (with two copies, the other keeps its own and its place).
  handKeys = handKeys.filter(x => x !== key);
  buzz(20);
  const el = $('ftPile');
  // The statistics stop being buttons at once, on every card.
  el.classList.add('go');
  for (const c of el.children) c.classList.add('go');
  move = { a: id, stat: k };
  if (!cfg.pvp) move.d = cpuDefend(b.hand.e, k, look(id).stats[k] || 0, cfg.enemy.ai, rnd, look);
  else $('ftUndo').hidden = true; // the card is on its way: undo comes back with the next turn, or "Rifai il turno"
  // At once (no wait: the flight starts with the tap).
  {
    // The pile's cards leave the layout where they are (over the battle, in the flights' layer), so that the slots
    // coming back do not move them.
    const layer = $('ftFly'), L = layer.getBoundingClientRect();
    const cards = [...el.children].map(c => {
      const r = c.getBoundingClientRect();
      Object.assign(c.style, { left: r.left - L.left + 'px', top: r.top - L.top + 'px', width: r.width + 'px', translate: 'none', transform: '' });
      layer.append(c);
      return { el: c, r, mine: c.dataset.k === key };
    });
    $('fight').classList.remove('pile');
    $('ftMsg').textContent = '';
    $('ftAct').innerHTML = `<div class="ft-bars">${barHTML(k, look(id).stats[k] || 0, 0, 'pick')}</div>`;
    if (!cfg.pvp) pin($('ftAct').querySelector('.ft-bars'));
    const land = () => {
      put($('ftMe'), cardHTML(look(id)), 'landed');
      $('ftHoleMe').classList.add('full');
      // Between two phones: say it aloud, then tap the mark the other says.
      if (cfg.pvp) {
        phase = 'mark';
        $('ftMsg').textContent = t('pvp.sayAtt', { mark: markName(b.mark[id]), stat: statName(k) });
        $('ftAct').insertAdjacentHTML('beforeend', foeHandHTML(null, t('pvp.tapFoe', { name: cfg.foe })));
        return;
      }
      later(150, () => foeCard(move.d));
      later(850, () => reveal(k));
    };
    if (still()) { for (const c of cards) c.el.remove(); return land(); }
    const to = $('ftMe').getBoundingClientRect();
    for (const c of cards) {
      if (!c.mine) {
        c.el.animate([{ transform: 'none' }, { transform: `translateY(${innerHeight - c.r.top + 20}px)` }],
          { duration: PILE_OUT, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }).onfinish = () => c.el.remove();
        continue;
      }
      const a = { x: c.r.left + c.r.width / 2, y: c.r.top + c.r.height / 2 }, z = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
      // Almost straight: a light bow (a tenth of the way, to the side the card leans) and a small tilt.
      const dx = z.x - a.x, dy = z.y - a.y, side = Math.sign(dx) || 1;
      const bow = { x: -dy * .1 * side, y: dx * .1 * side };
      const path = [a, { x: a.x + dx * .33 + bow.x, y: a.y + dy * .33 + bow.y }, { x: a.x + dx * .7 + bow.x * .6, y: a.y + dy * .7 + bow.y * .6 }, z];
      const s1 = to.width / c.r.width, frames = [], shades = [];
      // Its shadow flies with it (sun.js): from its height in the pile to the field's, higher in the middle, away from
      // the sun where the card is; turned back into the card's axes and its size (it is inside the card, which turns
      // and shrinks), so it lands where the slot's own shadow is. Its blur is the slot's once the card is as small.
      const sh = c.el.querySelector('.pl-sh'), z0 = sh ? parseFloat(getComputedStyle(sh).getPropertyValue('--z')) || 0 : 0, S = screen();
      if (sh) sh.style.filter = `blur(${(7 / s1).toFixed(1)}px)`;
      // A Legendary's molecule casts its shadow by the same light on the way: from the pile's (its --sx, --sy) to the
      // slot's, so it does not change as the card lands.
      const mol = c.el.querySelector('.r-4 .c-art>svg'), mols = [], cs = getComputedStyle(c.el);
      const l0 = ray(a, S.w, S.h);
      const d0 = { x: (parseFloat(cs.getPropertyValue('--sx')) || 0) - l0.x, y: (parseFloat(cs.getPropertyValue('--sy')) || 0) - l0.y };
      for (let i = 0; i <= 24; i++) {
        const e = ease(i / 24), q = point(path, e), env = Math.sin(Math.PI * e);
        const sc = (1 + (s1 - 1) * e) * (1 + .04 * env), rz = -6 * side * env;
        // It ends in the pose the slot's rocking starts from (.landed, duel.css): 2 px up, its shadow 15% further and
        // 1.75% smaller.
        frames.push({ transform: `perspective(700px) translate(${(q.x - a.x).toFixed(1)}px,${(q.y - a.y - 2 * e).toFixed(1)}px) rotate(${rz.toFixed(1)}deg) rotateX(${(8 * env).toFixed(1)}deg) rotateY(${(-8 * side * env).toFixed(1)}deg) scale(${sc.toFixed(3)})` });
        const h = z0 + (FIELD_Z - z0) * e + FIELD_Z * env, l = ray(q, S.w, S.h), t = -rz * Math.PI / 180;
        const k = 1 + .15 * e, ox = l.x * h * k / sc, oy = (l.y * h * k + 2 * e) / sc; // not up with the card: it stays on the ground
        if (mol) mols.push(leanStyle(true, 0, 0, { x: l.x + d0.x * (1 - e), y: l.y + d0.y * (1 - e) }).mol);
        shades.push({ translate: `${(ox * Math.cos(t) - oy * Math.sin(t)).toFixed(2)}px ${(ox * Math.sin(t) + oy * Math.cos(t)).toFixed(2)}px`, scale: (grow(h) * (1 - .0175 * e)).toFixed(4), opacity: (1 - .3 * env).toFixed(3) });
      }
      sh?.animate(shades, { duration: PILE_FLY, easing: 'linear', fill: 'forwards' });
      mol?.animate(mols, { duration: PILE_FLY, easing: 'linear', fill: 'forwards' });
      // It lands when the animation ends, or at the latest a moment after its time (as fly() in flight.js); not in a
      // battle closed meanwhile.
      let done = false;
      const mine = b, end = () => { if (done) return; done = true; c.el.remove(); if (b === mine) land(); };
      c.el.animate(frames, { duration: PILE_FLY, easing: 'linear', fill: 'forwards' }).onfinish = end;
      later(PILE_FLY + 250, end);
      // Halfway, where it goes fastest, the statistics become the card's own (without the buttons around them, as in
      // the slot): the card is a little shorter, so it moves down by half of that, to stay on its way.
      later(PILE_FLY / 2, () => {
        if (done) return;
        const h0 = c.el.offsetHeight;
        for (const s of c.el.querySelectorAll('.pl-s')) s.replaceWith(s.firstElementChild);
        c.el.classList.add('plain');
        c.el.style.top = parseFloat(c.el.style.top) + (h0 - c.el.offsetHeight) / 2 + 'px';
      });
    }
  }
}

function chooseCard() {
  phase = 'card';
  $('ftMsg').textContent = t('hand.pick');
  hand.show(true);
}

/** The computer attacks: its card face up in its slot (you see what you have to stop) and its statistic as the red
 *  bar of the normal mode, with the card's value. */
function cpuHand() {
  phase = 'cpu';
  const name = t('enemy.' + cfg.enemy.id);
  $('ftMsg').textContent = t('fight.thinking', { name });
  $('ftMsg').classList.add('wait');
  later(650, () => {
    move = cpuAttack(b.hand.e, cfg.enemy.ai, rnd, odds, look);
    foeCard(move.a, true);
    $('ftMsg').classList.remove('wait');
    $('ftMsg').textContent = t('fight.chose', { name });
    $('ftAct').innerHTML = `<div class="ft-bars foe">${barHTML(move.stat, look(move.a).stats[move.stat] || 0, 0, 'foe pick')}</div>`;
    // In the middle of the room between the message and the hand (its values included).
    const bars = $('ftAct').querySelector('.ft-bars'), room = hand.top() - $('ftAct').getBoundingClientRect().top;
    bars.style.marginTop = Math.max(0, (room - bars.offsetHeight) / 2) + 'px';
    pin(bars);
    bars.style.marginTop = '0'; // pinned where the margin put it
    buzz(20);
    later(700, () => { hand.values(move.stat, look(move.a).stats[move.stat] || 0); coach(tipsFor('e'), chooseCard); });
  });
}

/** The other's card dealt into its slot: face up when it attacks, face down when it defends (turned at the
 *  comparison). */
function foeCard(id, up = false) {
  put($('ftFoe'), cardHTML(look(id), { mode: up ? 'album' : 'deal' }));
  $('ftFoe').classList.toggle('up', up);
  deal($('ftFoe'), 1);
  // Its empty place goes once the card has slid in over it.
  later(still() ? 0 : 600, () => $('ftHoleFoe').classList.add('full'));
}

/** A card left the hand toward the slot (defence): the others slide down off the screen meanwhile. */
function onPlay() {
  hand.show(false);
  buzz(12);
  phase = 'fly';
}

/** It landed in the slot: drawn there, and the comparison starts. */
function onArrive(key) {
  handKeys = handKeys.filter(k => k !== key);
  const id = keyId(key);
  put($('ftMe'), cardHTML(look(id)));
  $('ftHoleMe').classList.add('full');
  move.d = id;
  phase = 'reveal';
  // Between two phones: say its mark aloud; the result comes when the other has had time to tap it.
  if (cfg.pvp) {
    commit();
    $('ftMsg').textContent = t('pvp.sayDef', { mark: markName(b.mark[id]) });
    return later(1400, () => reveal(move.stat));
  }
  later(150, () => reveal(move.stat));
}

/* ---- the statistic bars ---- */
// One bar: icon, name, and (on your bars) the bar and the value of your card. v = null on the enemy's bar.
const barHTML = (k, v, i, cls = '') => `<button class="sb ${cls}" data-stat="${k}" style="--i:${i}"${cls ? ' tabindex="-1"' : ''}><span class="sb-in">${ICONS[k]}<span class="sb-name">${statName(k)}</span>${v === null ? '' : `<b class="sbar" style="--v:${v / 6}"></b><b class="sb-v">${v}</b>`}</span></button>`;

function showBars() {
  phase = 'pick';
  const pc = look(b.p[0]);
  $('ftMsg').textContent = t(cfg.pvp ? 'pvp.attack' : 'fight.pick');
  $('ftAct').innerHTML = `<div class="ft-bars">${options(pc).map((k, i) => barHTML(k, pc.stats[k] || 0, i)).join('')}</div>`;
  $('ftAct').querySelector('.sb')?.focus({ preventScroll: true });
}

/** Between two phones, when the other attacks: all five bars, also those at 0 (the other may have said one of them;
 *  filtering by the other's card would tell its statistics). */
function showDefence() {
  phase = 'pick';
  const pc = look(b.p[0]);
  $('ftMsg').textContent = t('pvp.defend', { name: cfg.foe });
  $('ftAct').innerHTML = `<div class="ft-bars all">${STATS.map((s, i) => barHTML(s.id, pc.stats[s.id] || 0, i)).join('')}</div>`;
  $('ftAct').querySelector('.sb')?.focus({ preventScroll: true });
}

function pickStat(k) {
  if (cfg.hand) return defStat(k);
  if (phase !== 'pick') return;
  phase = 'reveal';
  buzz(20);
  pin($('ftAct').querySelector('.ft-bars'));
  for (const el of $('ftAct').querySelectorAll('.sb')) el.classList.add(el.dataset.stat === k ? 'pick' : 'out');
  if (cfg.pvp) {
    cfg.pvp.moves.push(k);
    savePvp(cfg.pvp);
    $('ftUndo').hidden = true;
    // The attacker waits longer: the other taps after hearing it, so the result comes on both phones about together.
    if (b.att === 'p') {
      $('ftMsg').textContent = t('pvp.say', { stat: statName(k) });
      return later(1400, () => reveal(k));
    }
  }
  later(300, () => reveal(k));
}

function cpuTurn() {
  phase = 'cpu';
  $('ftMsg').textContent = t('fight.thinking', { name: t('enemy.' + cfg.enemy.id) });
  $('ftMsg').classList.add('wait');
  later(650, () => {
    const k = cpuPick(look(b.e[0]), cfg.enemy.ai, rnd, odds);
    $('ftMsg').classList.remove('wait');
    $('ftMsg').textContent = t('fight.chose', { name: t('enemy.' + cfg.enemy.id) });
    $('ftAct').innerHTML = `<div class="ft-bars foe">${barHTML(k, null, 0, 'foe pick')}</div>`;
    pin($('ftAct').querySelector('.ft-bars'));
    buzz(20);
    later(700, () => { phase = 'reveal'; reveal(k); });
  });
}

/* ---- the comparison ---- */
const valHTML = (v, k) => `<span class="ft-val">${ICONS[k]}<b>${v}</b></span>`;

/** Where the cards of the turn just played go: both to the winner (and the pot after them), or both to the pot. A tie
 *  that empties both decks gives each side its own cards back (battle.js), the pot's too. */
function planOf(res, potBefore) {
  const w = res.win;
  if (w) return { field: [w, w], pot: Array(res.pot).fill(w) };
  if (b.pot.length) return { field: ['pot', 'pot'], pot: [] };
  return { field: ['p', 'e'], pot: Array.from({ length: potBefore }, (_, i) => i % 2 ? 'e' : 'p') };
}

function reveal(k) {
  let res;
  const potBefore = b.pot.length * 2;
  if (cfg.hand) {
    res = last = cfg.pvp ? playMove(b, cfg.pvp.moves.at(-1), look) : playHand(b, move, look);
    res.plan = planOf(res, potBefore);
    // A card going to its own side's deck was counted all along; one going elsewhere still counts where it was until
    // it leaves the slot, and where it goes once it lands.
    res.plan.field.forEach((to, i) => { const side = i ? 'e' : 'p'; if (to !== side) { inc[to]++; keep[side] = 1; } });
    for (const to of res.plan.pot) inc[to]++;
  } else {
    res = last = playTurn(b, k, look);
    // The two cards are no longer in the decks, but the boxes show them only as they land (next).
    onField = false;
    res.plan = planOf(res, potBefore);
    for (const to of [...res.plan.field, ...res.plan.pot]) inc[to]++;
  }
  potOut = res.plan.pot.length;
  counts();
  // The other's card turns face up (with the variant, only the one that defended: the attacker's is already).
  if (!$('ftFoe').classList.contains('up')) {
    $('ftFoe').querySelector('.tcard').classList.add('flipped');
    hop($('ftFoe'));
    turnShade($('ftFoe').querySelector('.tcard'), $('ftFoe').querySelector('.ft-shade'));
  }
  later(480, () => {
    $('ftMe').insertAdjacentHTML('beforeend', valHTML(res.pv, k));
    $('ftFoe').insertAdjacentHTML('beforeend', valHTML(res.ev, k));
    const w = res.win;
    $('ftMe').classList.add(w === 'p' ? 'win' : w ? 'lose' : 'tie');
    $('ftFoe').classList.add(w === 'e' ? 'win' : w ? 'lose' : 'tie');
    // A tie passes the choice to the other side (battle.js, hand.js): say who picks now.
    $('ftMsg').textContent = w ? t(w === 'p' ? 'fight.win' : 'fight.lose')
      : b.over ? t('fight.tie') : t(b.att === 'p' ? 'fight.tieYou' : 'fight.tieThem', { name: foeText() });
    $('ftMsg').className = 'ft-msg ' + (w === 'p' ? 'good' : w === 'e' ? 'bad' : 'even');
    glow(w === 'p' ? '#22b26a' : w === 'e' ? '#e5534b' : '');
    buzz(w === 'p' ? [30, 50, 60] : w === 'e' ? 60 : 30);
    later(200, () => coach(tipsAfter(res), showNext));
  });
}

/* ---- the check code: three coloured shapes, the same on both phones when they are in step ---- */
// None of them is a mark of the cards in hand (circle, triangle, square: MARK_D, outlined).
const SHAPE_D = {
  heart: '<path d="M12 20.5C6.5 16.6 3.2 13.4 3.2 9.4A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 8.8 2.1c0 4-3.3 7.2-8.8 11.1Z"/>',
  moon: '<path d="M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2Z"/>',
  drop: '<path d="M12 2.8C8.2 8 5.5 11.4 5.5 14.6a6.5 6.5 0 0 0 13 0c0-3.2-2.7-6.6-6.5-11.8Z"/>',
  star: '<path d="M12 2.8 14.6 8.7 21 9.4 16.2 13.7 17.6 20 12 16.8 6.4 20 7.8 13.7 3 9.4 9.4 8.7Z"/>',
  diamond: '<path d="M12 2.5 21 12 12 21.5 3 12z"/>',
  cross: '<path d="M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z"/>',
};
function codeHTML() {
  const code = checkCode(b, isA(cfg.pvp));
  const names = code.map(([s, c]) => t('pvp.sym', { shape: t('pvp.shape.' + SHAPES[s]), color: t('pvp.color.' + COLORS[c]) }));
  const syms = code.map(([s, c]) => `<svg class="sym ${COLORS[c]}" viewBox="0 0 24 24" aria-hidden="true">${SHAPE_D[SHAPES[s]]}</svg>`).join('');
  // One pill under the result: the code, then "Cambia statistica" as a back arrow.
  return `<div class="ft-check"><span class="ft-code" role="img" aria-label="${esc(t('pvp.codeLabel', { code: names.join(', ') }))}"><span>${t('pvp.code')}</span>${syms}</span><button class="ft-change" data-act="change" aria-label="${t('pvp.change')}" title="${t('pvp.change')}">${UNDO}</button></div>`;
}

function showNext() {
  phase = 'next';
  // The chosen bar dashes off the screen (yours to the left, the enemy's to the right): it is kept where it was, out
  // of the layout (pin, since it was chosen), while the hint takes its place.
  const bars = $('ftAct').querySelector('.ft-bars');
  // No button: the whole screen (except the quit button, and between two phones the check pill) is one transparent
  // button, with a hint where the bars were.
  $('ftAct').classList.toggle('check', !!cfg.pvp);
  $('ftAct').innerHTML = `${cfg.pvp ? codeHTML() : ''}<p class="ft-hint" aria-hidden="true">${t('fight.tap')}</p><button class="ft-tap" data-act="next" aria-label="${t('fight.tap')}"></button>`;
  if (bars) {
    bars.classList.add('leave');
    $('ftAct').prepend(bars);
    setTimeout(() => bars.remove(), 450);
  }
  $('ftAct').querySelector('.ft-tap').focus({ preventScroll: true });
}

function next() {
  if (phase !== 'next') return;
  phase = 'take';
  $('ftAct').classList.remove('check');
  $('ftAct').innerHTML = '';
  // The next cards come in once these have landed: the box takes them, then gives its top card.
  const done = take(last);
  later(b.over ? Math.max(360, done + 300) : Math.max(360, done + 40), nextTurn);
}

/** The cards of the turn fly into their boxes: the two on the field (the winner's own first), then the pot's, small
 *  and face down, one after the other. Returns when the last one lands (ms). */
function take(res) {
  const slots = { p: $('ftMe'), e: $('ftFoe') }, mine = b;
  // With the variant a card going back to its own side's deck was counted all along: it lands without adding one.
  $('ftHoleMe')?.classList.remove('full');
  $('ftHoleFoe')?.classList.remove('full');
  const land = (to, side, own) => { if (b !== mine) return; if (!own) inc[to] = Math.max(0, inc[to] - 1); counts(); pulse(box(to), side); buzz(8); };
  keep = { p: 0, e: 0 };
  if (still()) {
    inc = { p: 0, e: 0, pot: 0 };
    potOut = 0;
    counts();
    for (const s of Object.values(slots)) s.classList.add('gone');
    return 0;
  }
  const layer = $('ftFly');
  const order = res.win === 'e' ? ['e', 'p'] : ['p', 'e'];
  let end = 0;
  order.forEach((side, i) => {
    const slot = slots[side], card = slot.querySelector('.tcard'), to = res.plan.field[side === 'p' ? 0 : 1];
    const cls = ['me', 'foe', 'win', 'lose', 'tie'].filter(c => slot.classList.contains(c)).join(' ');
    end = Math.max(end, fly(layer, card.cloneNode(true), card.getBoundingClientRect(), box(to).getBoundingClientRect(), {
      delay: i * 80, cls, alpha: +getComputedStyle(slot).opacity, onLand: s => land(to, s, cfg.hand && to === side),
    }));
    slot.classList.add('gone');
  });
  const from = $('ftPot').getBoundingClientRect(), w = 26;
  const mini = { left: from.left + from.width / 2 - w / 2, top: from.top + from.height / 2 - w * .7, width: w, height: w * 1.4 };
  res.plan.pot.forEach((to, i) => {
    const back = document.createElement('i');
    back.className = 'fl-back';
    end = Math.max(end, fly(layer, back, mini, box(to).getBoundingClientRect(), {
      kind: 'lob', delay: 160 + i * 70, cls: 'mini',
      onStart: () => { if (b === mine) { potOut = Math.max(0, potOut - 1); counts(); } },
      onLand: s => land(to, s),
    }));
  });
  return end;
}

/* Against the computer, holding the screen down (even while the opponent is still playing) goes on by itself, turn
   after turn, leaving each result on screen a moment; it stops where you have to choose (your bars, a tutorial bubble, the end). The tap that ends
   the hold is not a tap. Between two phones every result is checked aloud, so there it is a tap each time. */
const HOLD_MS = 350, HOLD_READ = 700;
let holdT = null, held = false, nextAt = 0, swallow = 0;
function holdTick() {
  if (!b || phase === 'pick' || phase === 'card' || phase === 'end' || phase === 'idle' || tipThen) return stopHold();
  if (phase !== 'next') nextAt = 0;
  else if (!nextAt) nextAt = Date.now() + HOLD_READ;
  else if (Date.now() >= nextAt) { nextAt = 0; next(); }
  holdT = setTimeout(holdTick, 100);
}
function stopHold() { clearTimeout(holdT); holdT = null; }

/** Between two phones: take back the last move and play its turn again ("Cambia statistica", "Annulla ultimo turno"). */
function rewind() {
  if (!cfg.pvp.moves.length) return;
  cfg.pvp.moves.pop();
  savePvp(cfg.pvp);
  b = replay(cfg.pvp, look); // a new game object: the pauses still pending for the old one are dropped
  last = null;
  move = null;
  calm();
  // The hand and the pile as at the start of the turn: the cards again, with their marks.
  pile?.stop();
  pile = null;
  $('fight').classList.remove('pile');
  if (hand) { hand.show(false); hand.values(null); handKeys = []; }
  glow();
  nextTurn();
}

const UNDO_AT = ['pick', 'deal', 'card', 'mark', 'stat'];
function askUndo() {
  if (!UNDO_AT.includes(phase) || $('ftUndo').hidden) return;
  $('undoTxt').textContent = t('pvp.undoText', { n: cfg.pvp.moves.length });
  $('undoDlg').showModal();
}

function askQuit() {
  $('quitT').textContent = t(cfg.pvp ? 'pvp.quitTitle' : 'fight.quitTitle');
  $('quitTxt').textContent = t(cfg.pvp ? 'pvp.quitText' : 'fight.quitText');
  $('quitDlg').showModal();
}

/* ---- tutorial: bubbles shown during the first battle, until it is played to the end once (the tie: the first time
   it happens). Before your first attack, the hand and the pile; before your first defence, the hand and its values;
   after your first won turn, who attacks next; then the goal. ---- */
function tipsFor(side) {
  if (!cfg.tutorial) return [];
  if (side === 'e') return ['defend'];
  if (!tips.hand) return ['hand', 'pick'];
  return b.turn >= 3 ? ['rare'] : [];
}

function tipsAfter(res) {
  // The tie (the pot, and the choice passing to the other side): the first time it happens against the computer,
  // in the tutorial or later, so that whoever finished the tutorial without a tie learns it too.
  if (!res.win) return cfg.pvp || b.over || duel().seen.tie ? [] : ['tie'];
  if (!cfg.tutorial) return [];
  if (!tips.won) return ['won'];
  return tips.goal ? [] : ['goal'];
}

let tipQueue = [], tipThen = null;
function coach(keys, then) {
  tipQueue = keys.filter(k => !tips[k]);
  tipThen = then;
  showTip();
}
function showTip() {
  const k = tipQueue.shift();
  if (!k) { $('ftCoach').hidden = true; $('fight').classList.remove('coaching'); const f = tipThen; tipThen = null; return f?.(); }
  tips[k] = true;
  if (k === 'tie') duelSeen('tie');
  $('ftCoachT').textContent = t('tut.' + k, { n: HAND_TURNS });
  $('ftCoach').hidden = false;
  $('fight').classList.add('coaching');
  $('ftCoach').querySelector('button').focus({ preventScroll: true });
}

/* ---- the end ---- */
function confetti() {
  const colors = ['var(--accent)', '#e0a92a', '#22b26a', '#8b5cf6', '#e5534b'];
  return `<span class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--c:${colors[i % 5]};--d:${(1.8 + Math.random() * 1.4).toFixed(2)}s;--t:${(Math.random() * .8).toFixed(2)}s;--r:${Math.floor(Math.random() * 360)}deg"></i>`).join('')}</span>`;
}

function end() {
  phase = 'end';
  $('fightDlg').classList.remove('sudden');
  const won = b.over === 'p', name = foeName();
  let prize = '', unlocked = '', buttons, loseText = 'end.loseText';
  if (cfg.pvp) {
    // No prize between two phones; the rematch needs no new QR: both tap it, and the other player starts.
    loseText = 'pvp.loseText';
    prize = `<p class="end-note">${t('pvp.noReward')}</p>`;
    buttons = `<button class="btn pri end-wide" data-act="again">${t('pvp.again')}</button><p class="end-note small">${t('pvp.againHint')}</p><button class="btn" data-act="back">${t('pvp.exit')}</button>`;
  } else {
    const i = cfg.index, before = rewardState(duel(), i, key(Date.now())), had = duel().won;
    const packs = won ? winBattle(i) : 0;
    if (cfg.tutorial) duelSeen('learn');
    // A new battle open (not the first battle won once more for its pack: duel.redo).
    unlocked = duel().won > had && i < BOSS ? (i + 1 < BOSS ? t('enemy.' + ENEMIES[i + 1].id) : t('duel.bossToday')) : '';
    if (packs) prize = prizeHTML('', t('end.prize'), t('end.reward', { n: packs }));
    // No pack: the boss gives one a day (come back tomorrow); the other battles only on the first win, said nowhere.
    else if (won) prize = before === 'done'
      ? prizeHTML('taken', t('end.takenDay'), t('end.taken'), t('end.takenBoss'))
      : prizeHTML('taken', t('end.prize'), t('end.taken'));
    buttons = won
      ? packs ? `<div class="row"><button class="btn" data-act="back">${t('end.back')}</button><button class="btn pri" data-act="open">${ICONS.hex}${t('end.open')}</button></div>`
        : `<button class="btn pri end-wide" data-act="back">${t('end.back')}</button>`
      : `<div class="row"><button class="btn" data-act="back">${t('end.back')}</button><button class="btn pri" data-act="again">${RETRY}${t('end.again')}</button></div>`;
  }
  glow();
  const title = t(won ? 'end.win' : b.over === 'e' ? 'end.lose' : 'end.draw');
  const text = t(won ? 'end.winText' : b.over === 'e' ? loseText : 'end.drawText', { name: `<b>${name}</b>` });
  const p = cfg.hand ? cardsOf(b, 'p') : b.p.length, e = cfg.hand ? cardsOf(b, 'e') : b.e.length;
  hand?.clear();
  hand = null;
  pile?.stop();
  pile = null;
  $('fight').classList.remove('hand', 'pile');
  $('fight').innerHTML = `<div class="ft-end ${won ? 'win' : 'lose'}"><span class="end-bg" aria-hidden="true"></span>${won && !still() ? confetti() : ''}
<h2 class="end-t">${title}</h2>
<p class="end-p">${text}</p>
<div class="es"><div class="es-row"><div class="es-side"><b>${p}</b><span>${t('end.you')}</span></div><span class="es-vs">${t('end.vs')}</span><div class="es-side foe"><b>${e}</b><span>${name}</span></div></div>
<div class="es-bar" aria-hidden="true">${endBar(p, e, b.pot.length * 2)}</div>
<div class="es-turns">${CLOCK}${t('end.turns', { n: b.turn })}</div></div>
${prize}
${unlocked ? `<div class="eu"><span class="eu-ic">${UNLOCK}</span><span class="eu-t">${t('end.unlocked')}<b>${esc(unlocked)}</b></span></div>` : ''}
<div class="end-btns">${buttons}</div></div>`;
  buzz(won ? [40, 60, 80, 60, 120] : 40);
}

/** The bar of the end: your cards, the other's, and the cards left in the pot as an empty piece, so the whole bar is
 *  every card of the game. The empty piece sits between the two, or on the side of whoever has no cards left. */
function endBar(p, e, pot) {
  const piece = (cls, n) => n ? `<i class="${cls}" style="flex:${n}"></i>` : '';
  const parts = !p ? [['pot', pot], ['p', p], ['e', e]] : !e ? [['p', p], ['e', e], ['pot', pot]] : [['p', p], ['pot', pot], ['e', e]];
  return parts.map(([cls, n]) => piece(cls, n)).join('');
}

/** The prize box: the pack and three lines; 'taken' when the win gave none (the pack grey, with a check). */
function prizeHTML(cls, kicker, value, hint = '') {
  return `<div class="ep ${cls}"><div class="ep-pack">${packHTML()}${cls ? `<span class="ep-ok">${ICONS.owned}</span>` : ''}</div>
<div><div class="ep-k">${kicker}</div><div class="ep-v">${value}</div>${hint ? `<div class="ep-s">${hint}</div>` : ''}</div></div>`;
}

function again() {
  if (!cfg.pvp) return close(cfg.onAgain);
  cfg.pvp.game++;
  cfg.pvp.moves = [];
  savePvp(cfg.pvp);
  start(cfg);
}

function close(then) {
  // Between two phones, leaving ends the game: a new one needs the QR codes again.
  if (cfg?.pvp) savePvp(null);
  pile?.stop();
  pile = null;
  $('fightDlg').classList.remove('sudden');
  $('fightDlg').close();
  then?.();
}

export function init(cat, opts) {
  const m = new Map(cat.map(c => [c.id, c]));
  byId = id => m.get(id);
  odds = winOdds(cat);
  goPacks = opts.goPacks;
  $('fight').addEventListener('click', e => {
    if (Date.now() < swallow) return;
    const s = e.target.closest('[data-stat]');
    if (s?.dataset.card) return pickPile(s.dataset.card, s.dataset.stat);
    const mk = e.target.closest('[data-mark]');
    if (mk) return tapMark(+mk.dataset.mark);
    if (s && !s.classList.contains('foe') && !s.classList.contains('pick')) return pickStat(s.dataset.stat);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'tip') return showTip();
    if (act === 'next') return next();
    if (act === 'change') return phase === 'next' && rewind();
    if (act === 'restat') return restat();
    if (act === 'undo') return askUndo();
    if (act === 'quit') return askQuit();
    if (act === 'back') return close();
    if (act === 'open') return close(goPacks);
    if (act === 'again') return again();
  });
  $('fight').addEventListener('pointerdown', e => {
    held = false;
    stopHold();
    if (!e.isPrimary || cfg?.pvp || !b || phase === 'pick' || phase === 'card' || phase === 'end' || phase === 'idle') return;
    // Anywhere on the screen, also while the opponent is playing; only the other buttons keep their own tap.
    const btn = e.target.closest('[data-act]');
    if (btn && btn.dataset.act !== 'next') return;
    holdT = setTimeout(() => { held = true; nextAt = Date.now(); holdTick(); }, HOLD_MS);
  });
  // On the document: the button pressed is gone by the time the finger lifts.
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => {
    stopHold();
    if (held) { held = false; swallow = Date.now() + 400; }
  });
  $('fight').addEventListener('contextmenu', e => e.preventDefault());
  // Esc or the back gesture: during a battle, ask first; on the end screen it is like "Esci".
  $('fightDlg').addEventListener('cancel', e => { e.preventDefault(); if (phase === 'end') close(); else askQuit(); });
  $('quitYes').addEventListener('click', () => { $('quitDlg').close(); close(); });
  $('quitNo').addEventListener('click', () => $('quitDlg').close());
  $('undoYes').addEventListener('click', () => { $('undoDlg').close(); if (UNDO_AT.includes(phase) && !$('ftUndo').hidden) rewind(); });
  $('undoNo').addEventListener('click', () => $('undoDlg').close());
  $('fightDlg').addEventListener('close', () => {
    const done = cfg?.onClose;
    stopHold();
    hand?.clear(); hand = null; move = null;
    b = null; phase = 'idle'; tipQueue = []; tipThen = null; calm(); glow(); $('fight').innerHTML = ''; $('fight').classList.remove('hand', 'pile');
    done?.();
  });
}
