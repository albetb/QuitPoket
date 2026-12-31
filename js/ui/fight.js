// A battle, full screen: your card and the other's (face down), the statistic bars sliding in, the comparison, the
// cards going to the winner; the end screen. Against the computer ("Mano di 3", docs/variante-mano.md): the
// rules are in hand.js; in attack your hand is a pile of cards one over the other, and you tap a statistic on one of
// them (card and statistic in one tap); in defence the hand of ui/hand.js, where you play a card; the tutorial
// bubbles of the first battle, and the pack. Between two phones (cfg.pvp: pvp.js): every card in a hand
// has a mark (circle, triangle, square); in attack you play from the pile and say mark and statistic aloud, then tap the
// mark the other says; in defence you tap the other's mark and statistic (then its card turns face up), play a card and
// say its mark. Then the check code, "Rifai il turno", "Annulla ultimo turno" and the rematch. The rules are pure; this
// module only draws and times them. The catalysts of the two decks (js/catalysts.js) are symbols under the two names,
// to tap to read them; a value they change is shown as it counts, with an arrow (ui/catalysts.js changeHTML).
import { $, esc, buzz, dayOf } from '../util.js';
import { HAND_SIZE } from '../appsettings.js';
import { STATS, STAT_MAX, cardIndex } from '../cards.js';
import { rng, options, winOdds } from '../battle.js';
import { newHand, playHand, cpuAttack, cpuDefend, cardsOf, valueOf, compare, playable, turnsOf, lasting } from '../hand.js';
import { replay, matchCards, isA, checkCode, SHAPES, COLORS, MARKS, playMove, cardOfMark, canAttack, matchCatalysts } from '../pvp.js';
import { rewardState } from '../duel.js';
import { ENEMIES, BOSS, catalystsOf } from '../enemies.js';
import { catalystName } from '../catalysts.js';
import { duel, winBattle, duelSeen } from '../actions.js';
import { savePvp } from '../store.js';
import { t } from '../i18n.js';
import { cardHTML, cover, packHTML, ICONS, statName, leanStyle, statSquare } from './card.js';
import { glowIn } from './reveal.js';
import { still } from './drag.js';
import { fly, deal, hop, pulse, turnShade, point } from './flight.js';
import { aim, restRect, ray, grow, screen, FIELD_Z, LANDED } from './sun.js';
import { foeTile } from './foes.js';
import { makeHand } from './hand.js';
import { makePile } from './pile.js';
import { symbol, listHTML, changeHTML, pointsHTML } from './catalysts.js';

let byId = () => null, odds = null, goPacks = () => {};
// The battle being played: its settings, the game (hand.js), the cards by their id in the game, the random numbers,
// the phase and the last turn.
// phase: deal | card (your choice: the pile or the hand) | cpu (the computer picks) | mark, stat, turn (between two
// phones, the other's card and statistic, then the card turning) | fly | reveal | next (waiting for a tap) | take | end
// cats: the catalysts each side brought, { p, e } (ids; the rules too, though they hold for both).
let cfg = null, b = null, cats = { p: [], e: [] }, look = () => null, rnd = null, phase = 'idle', last = null, tips = {};
// The counts on the boxes follow the cards on screen, not only the game: the cards still flying into a box (inc) or
// not yet out of the pot (potOut) are not counted where they go, or are still counted where they are. Each card that
// lands adds one. The cards played still count where they were until they leave the slot (keep), and the one that
// goes back to its own deck is counted all along.
let inc = { p: 0, e: 0, pot: 0 }, potOut = 0, keep = { p: 0, e: 0 };
const calm = () => { inc = { p: 0, e: 0, pot: 0 }; potOut = 0; keep = { p: 0, e: 0 }; $('ftFly')?.replaceChildren(); };
// The hand on screen (ui/hand.js) and the turn being chosen: { a: attacker's card, stat, d: defender's }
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

const svg = (d, w = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const X = svg('<path d="M6 6l12 12M18 6 6 18"/>');
const UNDO = svg('<path d="M5.33 8.36A7.7 7.7 0 1 1 5.52 19.05"/><path d="M11 10.31 5.33 8.36 7.28 2.69"/>', 2.4);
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

/* ---- the catalysts ---- */
/** What card `id` of `side` is worth in statistic k this turn, and what is printed on it: { v, was }. */
const read = (side, id, k) => { const c = look(id); return { v: valueOf(b, side, c, k), was: c.stats[k] || 0 }; };
/** The same for a card of your hand (by key), with how it would end against the attacker's value: { v, was, d }. */
const against = (k, av) => key => { const r = read('p', keyId(key), k); return { ...r, d: compare(b, 'p', k, r.v, av).d }; };

/** A side's catalysts, under its name: one button, that opens what each does. Nothing without them. */
const catsHTML = side => cats[side].length ? `<button class="ft-cats" data-act="cats" data-side="${side}" aria-expanded="false" aria-label="${esc(t('cats.title'))}: ${esc(cats[side].map(catalystName).join(', '))}">${cats[side].map(id => `<i data-cat="${id}">${symbol(id, 2.5)}</i>`).join('')}</button>` : '';

/** What the catalysts of `side` do, in a bubble under the score (whose they are, its colour says); tapped anywhere (or null) it goes. The game goes on under
 *  it: it is only read. */
function readCats(side) {
  const pop = $('ftPop'), open = pop && !pop.hidden;
  if (!pop || (!open && !side)) return;
  const on = !open && !!side;
  pop.hidden = !on;
  pop.innerHTML = on ? `<button class="ct-veil" data-act="cats" aria-label="${t('cats.close')}"></button><div class="ct-pop ${side}" role="status" aria-label="${side === 'p' ? t('fight.you') : foeName()}">${listHTML(cats[side], side === 'e')}</div>` : '';
  for (const el of $('fight').querySelectorAll('.ft-cats')) el.setAttribute('aria-expanded', on && el.dataset.side === side);
}

/** On the field a card shows what the catalysts make of the statistic played, as it did in the pile: `val` = read(). */
function changeStat(slot, id, k, { v, was }) {
  const el = v !== was && slot.querySelector(`.front .st-${k}:not(.now)`);
  if (el) el.outerHTML = statSquare(k, v, look(id).est?.includes(k), pointsHTML(v - was, true), ' now');
}

// The catalysts at work for the whole turn (hand.js lasting): they stay lit from its start until the next one.
let lit = [];
/** The symbols lit under the names (a rule on both sides, where it is): those at work for the whole turn, and with its
 *  result those that changed something in it (acted; null: a turn starts). One pulses when it acts or comes on. */
function lightCats(acted) {
  if (!acted) lit = lasting(b, look);
  for (const el of $('fight').querySelectorAll('.ft-cats [data-cat]')) {
    const side = el.parentElement.dataset.side, among = l => !!l?.some(x => x.id === el.dataset.cat && (!x.side || x.side === side));
    const act = among(acted), on = act || among(lit), fresh = on && !el.classList.contains('on');
    el.classList.toggle('on', on);
    if ((act || fresh) && !still()) el.animate([{ transform: 'none' }, { transform: 'scale(1.45)', offset: .35 }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' });
  }
}

/** Their names, while the result waits for a tap: in the colour of their side, a rule in none. */
const actedHTML = acted => acted?.length ? `<p class="ft-acted">${acted.map(x => `<span class="${x.side || ''}">${symbol(x.id, 2.5)}${esc(catalystName(x.id))}</span>`).join('')}</p>` : '';

/**
 * Start a battle. Against the computer: c = { index, enemy, deck, cats (its catalysts), tutorial, onAgain }. Between two phones:
 * c = { pvp: match (pvp.js, saved after every move), foe: the other's name, onClose }.
 */
export function start(c) {
  cfg = c;
  tips = {};
  last = null;
  calm();
  cats = (c.pvp ? matchCatalysts(c.pvp) : { p: c.cats || [], e: catalystsOf(c.enemy) }) || { p: [], e: [] };
  if (c.pvp) {
    // The other's cards are drawn from this phone's catalogue, with the statistics of the QR (those that count).
    const m = new Map([...matchCards(c.pvp)].map(([id, s]) => [id, { ...byId(s.id), stats: s.stats }]));
    look = id => m.get(id);
    b = replay(c.pvp, look);
  } else {
    look = byId;
    rnd = rng((Date.now() ^ Math.floor(Math.random() * 2 ** 32)) >>> 0);
    b = newHand(c.deck, c.enemy.cards, rnd, cats);
  }
  hand?.clear();
  pile?.stop();
  pile = null;
  hand = null;
  move = null;
  handKeys = [];
  // An empty place under each slot, where its card will go (it stays while a card is dealt over it).
  const holes = '<div class="ft-hole me" id="ftHoleMe"></div><div class="ft-hole foe" id="ftHoleFoe"></div>';
  const right = c.pvp ? `<button class="icon ft-quit" id="ftUndo" data-act="undo" aria-label="${t('pvp.undo')}" hidden>${UNDO}</button>` : '';
  const under = (name, side) => cats[side].length ? `<span class="ft-nm">${name}${catsHTML(side)}</span>` : name;
  $('fight').innerHTML = `<div class="ft-top"><button class="icon ft-quit" data-act="quit" aria-label="${t(c.pvp ? 'pvp.quitTitle' : 'fight.quit')}">${X}</button><div class="ft-turn" id="ftTurn"></div><span class="ft-sp">${right}</span></div>
<div class="ft-score"><div class="ft-side me"><b><span id="ftP"></span></b>${under(`<span>${t('fight.you')}</span>`, 'p')}</div><div class="ft-pot"><span>${t('fight.pot')}</span><b id="ftPot">0</b></div><div class="ft-side foe"><b><span id="ftE"></span></b>${under(`<span id="ftFoeN">${foeName()}</span>`, 'e')}</div>${cats.p.length + cats.e.length ? '<div class="ft-pop" id="ftPop" hidden></div>' : ''}</div>
<div class="ft-cards" id="ftCards">${holes}<div class="ft-slot me" id="ftMe"></div><div class="ft-slot foe" id="ftFoe"></div></div>
<div class="ft-msg" id="ftMsg" aria-live="polite"></div>
<div class="ft-act" id="ftAct"></div>
<div class="ft-fly" id="ftFly" aria-hidden="true"></div><div class="hd" id="ftHand"></div>
<div class="coach" id="ftCoach" hidden><p id="ftCoachT"></p><button class="btn pri" data-act="tip">${t('tut.ok')}</button></div>`;
  $('fight').classList.add('hand');
  $('fight').classList.toggle('cats', cats.p.length + cats.e.length > 0);
  glow();
  // A rematch starts in the dialog already open.
  if (!$('fightDlg').open) $('fightDlg').showModal();
  fitFoe();
  hand = makeHand($('ftHand'), {
    size: HAND_SIZE, card: k => look(keyId(k)), face: k => marked(cardHTML(look(keyId(k)), { mode: 'flat' }), keyId(k)),
    target: () => $('ftMe').getBoundingClientRect(),
    on: { play: onPlay, arrive: onArrive },
  });
  nextTurn();
}

function counts() {
  // The cards in all, deck and hand (the other's hand is not seen, so its count says how many it holds).
  const n = side => cardsOf(b, side) + keep[side];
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
/** A card face up on the field: its front only (it never turns: its back, the description, was laid out and given
 *  layers of its own for nothing, and copied with it into every flight). */
const faceUp = id => cardHTML(look(id), { mode: 'flat' });
/** The same with its mark, between two phones: in defence both cards keep it on the field until they are taken, so
 *  what was said aloud can be read again while the result waits for a tap. */
const faceMarked = id => marked(faceUp(id), id);
/**
 * Put a card on the field in `slot`, its shadow away from the sun where it stands (sun.js). `cls`: of its lift. The
 * slot is measured before the card is in it (it does not change size), so the shadow has its direction before it is
 * first drawn, and the new card is not laid out at once to measure it.
 */
const put = (slot, card, cls = '') => {
  const at = restRect(slot);
  slot.innerHTML = slotHTML(card);
  if (cls) slot.firstElementChild.classList.add(cls);
  aim(slot.firstElementChild, at);
};

/** The statistic attacked (null: none) lights up a little on every card of the battle (duel.css [data-hit]). */
const hit = k => { if (k) $('fight').dataset.hit = k; else delete $('fight').dataset.hit; };

function nextTurn() {
  hit(null);
  if (b.over) return end();
  nextHand();
}

function banner() {
  $('fight').insertAdjacentHTML('beforeend', `<div class="ft-sd" id="ftSd" role="status"><b>${t('fight.suddenT')}</b><span>${t('fight.suddenText')}</span></div>`);
  buzz([70, 110, 70, 420, 70, 110, 70]);
  later(2200, () => $('ftSd')?.remove());
}

/* ---- a turn: a hand of cards ---- */
// A turn: the slots empty; in attack the pile comes up and you tap a statistic on one of its cards (it flies into your
// slot). In defence the computer plays its card face up and its statistic comes in as the red bar (at the top of the room, the
// hand under it); your hand comes up with each card's value over it, and the card you play is compared as soon as it
// lands.
function nextHand() {
  phase = 'deal';
  glow();
  move = null;
  counts();
  lightCats(null);
  const max = turnsOf(b), sd = b.turn >= max;
  $('fightDlg').classList.toggle('sudden', sd);
  turnLabel(sd, max);
  const wait = b.turn === max ? (banner(), 2250) : still() ? 150 : 300;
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

/** Defence: the other attacks. You tap the mark it says, then the statistic: its card stays face down until both are
 *  chosen, so its hand cannot be looked at. Turned already (the page was reloaded): it is still turned. */
function foeMarks() {
  const was = cfg.pvp.turned;
  if (was && canAttack(b, was[0], was[1], look)) {
    const id = cardOfMark(b, 'e', was[0]);
    move = { a: id, stat: was[1] };
    $('ftUndo').hidden = true;
    foeCard(id, true);
    return defend();
  }
  phase = 'mark';
  move = {};
  $('ftMsg').textContent = t('pvp.defend', { name: cfg.foe });
  $('ftAct').innerHTML = foeHandHTML();
}

const ROOM_MS = 420; // the other's cards going up to make room for the bars
/** How long the mark and the statistic, both chosen, can still be changed before the card turns (ms), and how long
 *  after it starts turning your hand comes up. */
const TURN_WAIT = 1000, TURN_MS = 700;
/** The other's card face down in its slot: only a back, with nothing in the page that tells which card it is. */
const backHTML = () => `<div class="tcard" aria-hidden="true"><div class="in">${cover().replace('face b cover', 'face cover')}</div></div>`;
/** Defence: all five statistics, always the same whatever the card, with no value (it would tell the card). */
const askHTML = () => `<div class="ft-bars foe">${STATS.map((s, i) => barHTML(s.id, null, i, 'foe ask')).join('')}</div>`;

/** A mark tapped on the other's hand: in defence, the attacker's card (then its statistic); in attack, the card the
 *  other defends with, and the turn is played. */
function tapMark(k) {
  if ((phase === 'mark' || phase === 'stat') && b.att === 'e') {
    const id = cardOfMark(b, 'e', k);
    if (id === undefined || id === move.a) return;
    buzz(12);
    move.a = id;
    const act = $('ftAct'), had = act.querySelector('.fh'), from = had.getBoundingClientRect().top;
    foeBack();
    for (const el of had.querySelectorAll('.fh-c')) {
      const on = +el.dataset.mark === k;
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on);
    }
    askStat();
    if (phase === 'stat') return waitTurn(); // another mark: the bars are there already
    phase = 'stat';
    // The other's cards go up, evenly, to make room for the bars, which slide in from the left a moment later.
    act.insertAdjacentHTML('beforeend', askHTML());
    markStat(null);
    const d = from - had.getBoundingClientRect().top;
    if (still() || Math.abs(d) < 1) return;
    act.querySelector('.ft-bars').classList.add('after');
    had.animate([{ transform: `translateY(${d.toFixed(1)}px)` }, { transform: 'none' }], { duration: ROOM_MS, easing: 'cubic-bezier(.45,0,.55,1)' });
    return;
  }
  if (phase !== 'mark' || b.att !== 'p') return;
  const id = cardOfMark(b, 'e', k);
  if (id === undefined) return;
  move.d = id;
  $('ftMe').querySelector('.ft-back')?.remove();
  commit();
  buzz(20);
  phase = 'reveal';
  for (const el of $('ftAct').querySelectorAll('.fh-c')) el.classList.add(+el.dataset.mark === k ? 'on' : 'out');
  foeCard(id);
  later(850, () => reveal(move.stat));
}

const askStat = () => { $('ftMsg').className = 'ft-msg'; $('ftMsg').textContent = t('pvp.defendStat', { name: cfg.foe }); };

/** Defence: the statistic the attacker said (null: none), its bar lit. */
function markStat(k) {
  move.stat = k;
  for (const el of $('ftAct').querySelectorAll('.sb.ask')) {
    const on = el.dataset.stat === k;
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', on);
  }
}
function defStat(k) {
  if (phase !== 'stat' || k === move.stat) return;
  buzz(12);
  markStat(k);
  askStat();
  waitTurn();
}

/** Mark and statistic both chosen: the card turns in a moment; changing one of them starts the moment over. */
function waitTurn() {
  if (!move.stat) return;
  const mine = move.wait = {};
  later(TURN_WAIT, () => {
    if (phase !== 'stat' || move?.wait !== mine) return;
    if ($('undoDlg').open || $('quitDlg').open) return waitTurn(); // not behind a question
    turnFoe();
  });
}

/** The card turns, for good: from here only "Rifai il turno" takes it back. One that cannot have been played on that
 *  statistic stays face down: somebody tapped or heard wrong. */
function turnFoe() {
  const said = [b.mark[move.a], move.stat];
  if (!canAttack(b, ...said, look)) {
    markStat(null);
    buzz(60);
    $('ftMsg').className = 'ft-msg bad';
    $('ftMsg').textContent = t('pvp.wrong');
    return;
  }
  phase = 'turn';
  cfg.pvp.turned = said;
  savePvp(cfg.pvp);
  $('ftUndo').hidden = true;
  buzz(20);
  // Only now the card is in the page, still face down in the same place; then it turns.
  const slot = $('ftFoe');
  slot.querySelector('.ft-float').innerHTML = marked(cardHTML(look(move.a), { mode: 'deal' }), move.a);
  changeStat(slot, move.a, move.stat, read('e', move.a, move.stat));
  aim(slot.firstElementChild, restRect(slot));
  const card = slot.querySelector('.tcard');
  void card.offsetWidth;
  slot.classList.add('up');
  card.classList.add('flipped');
  hop(slot);
  turnShade(card, slot.querySelector('.ft-shade'));
  later(TURN_MS, defend);
}

/** Defence, the attacker's card turned: its statistic as the red bar, as against the computer, and your hand comes up
 *  with its values. */
function defend() {
  phase = 'card';
  const k = move.stat, { v, was } = read('e', move.a, k);
  $('ftAct').innerHTML = `<div class="ft-bars foe">${barHTML(k, v, 0, 'foe pick', was)}</div>`;
  const bars = $('ftAct').querySelector('.ft-bars');
  fitName(bars);
  bars.style.marginTop = Math.max(0, (hand.top() - $('ftAct').getBoundingClientRect().top - bars.offsetHeight) / 2) + 'px';
  hand.values(k, against(k, v));
  hit(k);
  $('ftMsg').textContent = t('pvp.play');
  hand.show(true);
}

/** The move complete: saved (it survives a reload), and undo hidden until the next turn. */
function commit() {
  cfg.pvp.moves.push([b.mark[move.a], move.stat, b.mark[move.d]]);
  delete cfg.pvp.turned;
  savePvp(cfg.pvp);
  $('ftUndo').hidden = true;
}

/* ---- in attack: the pile ---- */
// Your cards one over the other, the first in front and whole, each of the others showing below it its name and its
// statistics; every statistic above 0 is a button. The slots are out of the way meanwhile (.pile), to leave the room
// to the pile. The cards are in the hand's order (the same in attack and defence), and can be reordered by dragging
// them (ui/pile.js): the new order goes back to the hand. By key (the same card can be there twice: keysOf).
/** The insides of a card of the pile (by key): its shadow and the card, its statistics as buttons. */
const pileCard = k => `<span class="pl-sh"></span>${marked(cardHTML(look(keyId(k)), { mode: 'flat', stats: statButtons(k) }), keyId(k))}`;

/** The statistics of a card of the pile (by key) as buttons: the same square as on the card, each in its button;
 *  those that cannot be played are disabled (at 0, as in the normal mode: options() of battle.js, which leaves Cancro
 *  to a card all at 0). With the catalysts, one that a rule forbids is crossed out, and one worth another value than
 *  the card's own is drawn at that value, with a "+" or a "-" for each point: in the slot the card shows it only on
 *  the statistic played, so the others have the printed square too, for the flight (duel.css .was, .now). */
function statButtons(key) {
  const c = look(keyId(key)), can = playable(b, 'p', c, look), all = options(c);
  return STATS.map(s => {
    const v = c.stats[s.id] || 0, est = c.est?.includes(s.id), ok = can.includes(s.id), w = ok ? valueOf(b, 'p', c, s.id) : v;
    return `<button class="pl-s${!ok && all.includes(s.id) ? ' no' : ''}" data-card="${key}" data-stat="${s.id}"${ok ? '' : ' disabled'} aria-label="${esc(c.name)}: ${statName(s.id)} ${w}">${w === v ? statSquare(s.id, v, est) : statSquare(s.id, v, est, '', ' was') + statSquare(s.id, w, est, pointsHTML(w - v), ' now')}</button>`;
  }).join('');
}

const ease = u => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2;
const PILE_IN = 460, PILE_FLY = 520, PILE_OUT = 420, BACK_MS = 320;

function choosePile() {
  phase = 'card';
  $('ftMsg').textContent = t(cfg.pvp ? 'pvp.attack' : 'fight.pick');
  $('fight').classList.add('pile');
  const keys = [...hand.order];
  // The pile, empty, then its cards made at their size and place by makePile (laid out once).
  $('ftAct').innerHTML = '<div class="pl" id="ftPile"></div>';
  pile = makePile($('ftPile'), keys, { html: pileCard, onOrder: ks => hand.reorder(ks) });
  // The cards come up from under the screen, one after the other (the first, in front, first). They wait under the
  // screen for two frames: the first one, with the new pile to lay out and draw, is long, and an animation already
  // running would skip its start. Where each one is and the screen's height come from the pile and from sun.js
  // (measuring the card, or reading innerHeight, laid the new pile out at once).
  if (still()) return;
  $('ftPile').classList.add('mv');
  const mine = b, p = pile, cards = [...$('ftPile').children].map(c => {
    const off = `translateY(${Math.round(screen().h - pile.top(c.dataset.k) + 20)}px)`;
    c.style.transform = off;
    return { c, off };
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (b !== mine) return;
    cards.forEach(({ c, off }, i) => {
      const a = c.animate([{ transform: off }, { transform: 'none' }],
        { duration: PILE_IN, delay: i * 60, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'both' });
      c.style.transform = '';
      a.onfinish = () => { a.cancel(); if (i === cards.length - 1) p.up(); };
    });
  }));
}

/** A statistic tapped on a card of the pile (by key): at once the card flies into your slot getting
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
  // First everything read (where the cards are, where the pile is in the battle, the chosen card's shadow height and
  // its molecule's light), then everything written: reading after writing laid the battle out again for each card.
  const cards = [...el.children].map(c => ({ el: c, r: c.getBoundingClientRect(), mine: c.dataset.k === key }));
  const where = { top: el.offsetTop + 'px', left: el.offsetLeft + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px' };
  const fl = cards.find(c => c.mine), sh = fl?.el.querySelector('.pl-sh'), mol = fl?.el.querySelector('.r-4 .c-art>svg');
  const z0 = sh ? parseFloat(getComputedStyle(sh).getPropertyValue('--z')) || 0 : 0, ms = mol && getComputedStyle(mol);
  const sun0 = { x: ms ? parseFloat(ms.getPropertyValue('--sx')) || 0 : 0, y: ms ? parseFloat(ms.getPropertyValue('--sy')) || 0 : 0 };
  // Nothing can be tapped any more. The buttons still look like buttons: their glass goes in flight (.plain), and the
  // other cards leave the screen with theirs.
  el.classList.add('go');
  fl?.el.querySelector(`.pl-s[data-stat="${k}"]`)?.classList.add('on'); // its glass stays in flight (duel.css .plain)
  move = { a: id, stat: k };
  const val = read('p', id, k);
  if (!cfg.pvp) move.d = cpuDefend(b.hand.e, k, look(id).stats[k] || 0, cfg.enemy.ai, rnd, look, b);
  else $('ftUndo').hidden = true; // the card is on its way: undo comes back with the next turn, or "Rifai il turno"
  // At once (no wait: the flight starts with the tap).
  {
    // The pile stays where it is, pinned (out of the layout, over the field as the flights' layer), so that the slots
    // coming back and the bar do not move its cards. Moved into the flights' layer, as before, they were all built
    // again (styled and laid out) at the tap.
    Object.assign(el.style, { position: 'absolute', margin: '0', zIndex: '2', ...where });
    $('fight').classList.remove('pile');
    $('ftMsg').textContent = '';
    el.insertAdjacentHTML('beforebegin', `<div class="ft-bars">${barHTML(k, val.v, 0, 'pick', val.was)}</div>`);
    const bars = $('ftAct').querySelector('.ft-bars');
    fitName(bars);
    if (!cfg.pvp) pin(bars);
    const land = () => {
      el.remove();
      put($('ftMe'), faceUp(id), 'landed');
      changeStat($('ftMe'), id, k, val);
      hit(k); // the glass on the attacked statistic, on both cards (the other's shows it once face up)
      $('ftHoleMe').classList.add('full');
      // Between two phones: say it aloud, then tap the mark the other says.
      if (cfg.pvp) {
        phase = 'mark';
        $('ftMsg').textContent = t('pvp.sayAtt', { mark: markName(b.mark[id]), stat: statName(k) });
        $('ftAct').insertAdjacentHTML('beforeend', foeHandHTML(null, t('pvp.tapFoe', { name: cfg.foe })));
        // Until then the card in the slot can be tapped to take it back (repick).
        move.key = key;
        $('ftMe').insertAdjacentHTML('beforeend', `<button class="ft-back" data-act="repick" aria-label="${t('pvp.restat')}"></button>`);
        return;
      }
      later(150, () => foeCard(move.d));
      later(850, () => reveal(k));
    };
    if (still()) return land();
    const to = $('ftMe').getBoundingClientRect(), S = screen();
    for (const c of cards) {
      if (!c.mine) {
        c.el.animate([{ transform: 'none' }, { transform: `translateY(${S.h - c.r.top + 20}px)` }],
          { duration: PILE_OUT, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }).onfinish = () => c.el.remove();
        continue;
      }
      const a = { x: c.r.left + c.r.width / 2, y: c.r.top + c.r.height / 2 }, z = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
      // Almost straight: a very light bow, and a small tilt with its head toward where it goes (the other way it
      // seemed to skid into the slot, sideways).
      const dx = z.x - a.x, dy = z.y - a.y, side = Math.sign(dx) || 1;
      const bow = { x: -dy * .05 * side, y: dx * .05 * side };
      const path = [a, { x: a.x + dx * .33 + bow.x, y: a.y + dy * .33 + bow.y }, { x: a.x + dx * .7 + bow.x * .6, y: a.y + dy * .7 + bow.y * .6 }, z];
      const s1 = to.width / c.r.width, frames = [], shades = [];
      // Its shadow flies with it (sun.js): from its height in the pile to the field's, higher in the middle, away from
      // the sun where the card is; turned back into the card's axes and its size (it is inside the card, which turns
      // and shrinks), so it lands where the slot's own shadow is. Its blur is the slot's once the card is as small.
      if (sh) sh.style.filter = `blur(${(7 / s1).toFixed(1)}px)`;
      // A Legendary's molecule casts its shadow by the same light on the way: from the pile's (its --sx, --sy) to the
      // slot's, so it does not change as the card lands.
      const mols = [], l0 = ray(a, S.w, S.h), d0 = { x: sun0.x - l0.x, y: sun0.y - l0.y };
      for (let i = 0; i <= 24; i++) {
        const e = ease(i / 24), q = point(path, e), env = Math.sin(Math.PI * e);
        const sc = (1 + (s1 - 1) * e) * (1 + .04 * env), rz = 6 * side * env;
        // It ends in the pose the slot's rocking starts from (LANDED, sun.js). The perspective comes after the translate, from the card's own middle: before it, it was
        // the pile's, and pulled the card out of shape the further it went.
        frames.push({ transform: `translate(${(q.x - a.x).toFixed(1)}px,${(q.y - a.y - LANDED.up * e).toFixed(1)}px) rotate(${rz.toFixed(1)}deg) perspective(700px) rotateX(${(8 * env).toFixed(1)}deg) rotateY(${(-8 * side * env).toFixed(1)}deg) scale(${sc.toFixed(3)})` });
        const h = z0 + (FIELD_Z - z0) * e + FIELD_Z * env, l = ray(q, S.w, S.h), t = -rz * Math.PI / 180;
        const k = 1 + LANDED.far * e, ox = l.x * h * k / sc, oy = (l.y * h * k + LANDED.up * e) / sc; // not up with the card: it stays on the ground
        if (mol) mols.push(leanStyle(true, 0, 0, { x: l.x + d0.x * (1 - e), y: l.y + d0.y * (1 - e) }).mol);
        shades.push({ translate: `${(ox * Math.cos(t) - oy * Math.sin(t)).toFixed(2)}px ${(ox * Math.sin(t) + oy * Math.cos(t)).toFixed(2)}px`, scale: (grow(h) * (1 - LANDED.small * e)).toFixed(4), opacity: (1 - .3 * env).toFixed(3) });
      }
      sh?.animate(shades, { duration: PILE_FLY, easing: 'linear', fill: 'forwards' });
      mol?.animate(mols, { duration: PILE_FLY, easing: 'linear', fill: 'forwards' });
      // It lands when the animation ends, or at the latest a moment after its time (as fly() in flight.js); not in a
      // battle closed meanwhile.
      let done = false;
      const mine = b, end = () => { if (done) return; done = true; c.el.remove(); if (b === mine) land(); };
      c.el.animate(frames, { duration: PILE_FLY, easing: 'linear', fill: 'forwards' }).onfinish = end;
      later(PILE_FLY + 250, end);
      // Halfway, where it goes fastest, the glass of its buttons goes (duel.css .plain): all the rest is the same as on the
      // card drawn in the slot.
      later(PILE_FLY / 2, () => c.el.classList.add('plain'));
    }
  }
}

/** Between two phones, in attack: the card in the slot tapped before the other's mark. It goes back to the hand (down off
 *  the screen, with the bar and the other's cards fading) and the pile comes up again, to choose another. Nothing of
 *  the turn was saved yet. */
function repick() {
  if (phase !== 'mark' || b.att !== 'p' || !move?.key) return;
  phase = 'deal';
  buzz(12);
  handKeys.push(move.key); // in the hand again (the hand on screen never lost it: its place is the same)
  move = null;
  const slot = $('ftMe'), act = $('ftAct');
  slot.querySelector('.ft-back').remove();
  const back = () => {
    slot.innerHTML = '';
    hit(null);
    act.innerHTML = '';
    act.style.opacity = '';
    $('ftUndo').hidden = !cfg.pvp.moves.length;
    choosePile();
  };
  if (still()) { $('ftHoleMe').classList.remove('full'); return back(); }
  const down = screen().h - slot.getBoundingClientRect().top + 20;
  $('ftHoleMe').classList.remove('full');
  act.style.opacity = '0';
  $('ftMsg').textContent = '';
  slot.firstElementChild.animate([{ transform: 'none' }, { transform: `translateY(${Math.round(down)}px)` }],
    { duration: BACK_MS, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });
  later(BACK_MS, back);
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
    move = cpuAttack(b.hand.e, cfg.enemy.ai, rnd, odds, look, b);
    const { v, was } = read('e', move.a, move.stat);
    foeCard(move.a, true);
    changeStat($('ftFoe'), move.a, move.stat, { v, was });
    $('ftMsg').classList.remove('wait');
    $('ftMsg').textContent = t('fight.chose', { name });
    $('ftAct').innerHTML = `<div class="ft-bars foe">${barHTML(move.stat, v, 0, 'foe pick', was)}</div>`;
    // In the middle of the room between the message and the hand (its values included).
    const bars = $('ftAct').querySelector('.ft-bars'), room = hand.top() - $('ftAct').getBoundingClientRect().top;
    fitName(bars);
    bars.style.marginTop = Math.max(0, (room - bars.offsetHeight) / 2) + 'px';
    pin(bars);
    bars.style.marginTop = '0'; // pinned where the margin put it
    buzz(20);
    later(700, () => { hand.values(move.stat, against(move.stat, v)); hit(move.stat); coach(tipsFor('e'), chooseCard); });
  });
}

/** The other's card dealt into its slot: face up when it attacks, face down when it defends (turned at the
 *  comparison). */
function foeCard(id, up = false) {
  put($('ftFoe'), up ? faceMarked(id) : cardHTML(look(id), { mode: 'deal' }));
  $('ftFoe').classList.toggle('up', up);
  deal($('ftFoe'), 1);
  // Its empty place goes once the card has slid in over it.
  later(still() ? 0 : 600, () => $('ftHoleFoe').classList.add('full'));
}

/** The attacker's card dealt face down, its mark tapped but not yet its statistic (between two phones). */
function foeBack() {
  put($('ftFoe'), backHTML());
  $('ftFoe').classList.remove('up');
  deal($('ftFoe'), 1);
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
  put($('ftMe'), faceMarked(id), 'landed');
  changeStat($('ftMe'), id, move.stat, read('p', id, move.stat));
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
// One bar: icon, name, and (on your bars) the bar and the value of your card. v = null on the enemy's bar. was: the
// value on the card, if the catalysts changed it: its arrows are before the bar, so that the bar and the value stay in place.
const barHTML = (k, v, i, cls = '', was = v) => `<button class="sb ${cls}" data-stat="${k}" style="--i:${i}"${cls.includes('pick') ? ' tabindex="-1"' : ''}><span class="sb-in">${ICONS[k]}<span class="sb-name">${statName(k)}</span>${v === null ? '' : `${changeHTML(v, was)}<b class="sbar v${v}" style="--v:${v / STAT_MAX}"></b><b class="sb-v">${v}</b>`}</span></button>`;
/** The name of a statistic in its bar, smaller if it does not fit (a narrow phone, a long name and its arrows): the
 *  value's bar has already got as short as it can (duel.css). To call as soon as the bar is in the page. */
function fitName(bars) {
  const el = bars.querySelector('.sb-name'), w = el.clientWidth, full = el.scrollWidth;
  if (full > w) el.style.fontSize = Math.max(9, Math.floor(parseFloat(getComputedStyle(el).fontSize) * w / full * 10) / 10 - .2) + 'px';
}

/* ---- the comparison ---- */
const valHTML = (v, k, was) => `<span class="ft-val">${ICONS[k]}<b>${v}</b>${changeHTML(v, was)}</span>`;

/** Where the cards of the turn just played go: both to the winner (and the pot after them, less the card Residuo gives
 *  back to the loser: res.back), or both to the pot. A tie
 *  that empties both decks gives each side its own cards back (battle.js), the pot's too. */
function planOf(res, potBefore) {
  const w = res.win;
  if (w) return { field: [w, w], pot: Array.from({ length: res.pot }, (_, i) => res.back !== null && !i ? w === 'p' ? 'e' : 'p' : w) };
  if (b.pot.length) return { field: ['pot', 'pot'], pot: [] };
  return { field: ['p', 'e'], pot: Array.from({ length: potBefore }, (_, i) => i % 2 ? 'e' : 'p') };
}

function reveal(k) {
  let res;
  const potBefore = b.pot.length * 2;
  res = last = cfg.pvp ? playMove(b, cfg.pvp.moves.at(-1), look) : playHand(b, move, look);
  res.plan = planOf(res, potBefore);
  // A card going to its own side's deck was counted all along; one going elsewhere still counts where it was until
  // it leaves the slot, and where it goes once it lands.
  res.plan.field.forEach((to, i) => { const side = i ? 'e' : 'p'; if (to !== side) { inc[to]++; keep[side] = 1; } });
  for (const to of res.plan.pot) inc[to]++;
  potOut = res.plan.pot.length;
  counts();
  changeStat($('ftFoe'), res.e.id, k, { v: res.ev, was: res.ep }); // that of who defends, still face down
  // The other's card turns face up (only the one that defended: the attacker's is already).
  if (!$('ftFoe').classList.contains('up')) {
    $('ftFoe').querySelector('.tcard').classList.add('flipped');
    hop($('ftFoe'));
    turnShade($('ftFoe').querySelector('.tcard'), $('ftFoe').querySelector('.ft-shade'));
  }
  later(480, () => {
    $('ftMe').insertAdjacentHTML('beforeend', valHTML(res.pv, k, res.pp));
    $('ftFoe').insertAdjacentHTML('beforeend', valHTML(res.ev, k, res.ep));
    lightCats(res.acted);
    const w = res.win;
    $('ftMe').classList.add(w === 'p' ? 'win' : w ? 'lose' : 'tie');
    $('ftFoe').classList.add(w === 'e' ? 'win' : w ? 'lose' : 'tie');
    // A tie passes the choice to the other side (hand.js): say who picks now.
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
  $('ftAct').innerHTML = `${cfg.pvp ? codeHTML() : ''}${actedHTML(last.acted)}<p class="ft-hint" aria-hidden="true"><span>${t('fight.tap')}</span></p><button class="ft-tap" data-act="next" aria-label="${t('fight.tap')}"></button>`;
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
  // A card going back to its own side's deck was counted all along: it lands without adding one.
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
  // First every rect (the cards, the boxes, the pot, the flights' layer), then the flights: each flight put in the
  // layer and read after it laid the battle out again.
  const layer = $('ftFly'), L = layer.getBoundingClientRect();
  const order = res.win === 'e' ? ['e', 'p'] : ['p', 'e'];
  const field = order.map(side => {
    const slot = slots[side], card = slot.querySelector('.tcard'), to = res.plan.field[side === 'p' ? 0 : 1];
    return { side, slot, card, to, from: card.getBoundingClientRect(), into: box(to).getBoundingClientRect(), alpha: +getComputedStyle(slot).opacity,
      cls: ['me', 'foe', 'win', 'lose', 'tie'].filter(c => slot.classList.contains(c)).join(' ') };
  });
  const from = $('ftPot').getBoundingClientRect(), w = 26;
  const pots = res.plan.pot.map(to => ({ to, into: box(to).getBoundingClientRect() }));
  let end = 0;
  field.forEach((f, i) => {
    end = Math.max(end, fly(layer, f.card.cloneNode(true), f.from, f.into, {
      L, delay: i * 80, cls: f.cls, alpha: f.alpha, hides: f.to !== 'pot', onLand: s => land(f.to, s, f.to === f.side),
    }));
    f.slot.classList.add('gone');
  });
  const mini = { left: from.left + from.width / 2 - w / 2, top: from.top + from.height / 2 - w * .7, width: w, height: w * 1.4 };
  pots.forEach(({ to, into }, i) => {
    const back = document.createElement('i');
    back.className = 'fl-back';
    end = Math.max(end, fly(layer, back, mini, into, {
      L, kind: 'lob', delay: 160 + i * 70, cls: 'mini',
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
  if (!b || phase === 'card' || phase === 'end' || phase === 'idle' || tipThen) return stopHold();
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
  delete cfg.pvp.turned;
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

const UNDO_AT = ['deal', 'card', 'mark', 'stat'];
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
  if (!tips.won) return b.att === res.win ? ['won'] : []; // not with Respiro, where the winner does not attack next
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
  $('ftCoachT').textContent = t('tut.' + k, { n: turnsOf(b) });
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
    const i = cfg.index, before = rewardState(duel(), i, dayOf(Date.now())), had = duel().won;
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
  const p = cardsOf(b, 'p'), e = cardsOf(b, 'e');
  hand?.clear();
  hand = null;
  pile?.stop();
  pile = null;
  $('fight').classList.remove('hand', 'pile', 'cats');
  $('fight').innerHTML = `<div class="ft-end ${won ? 'win' : 'lose'}"><span class="end-bg" aria-hidden="true"></span>${won && !still() ? confetti() : ''}
<h2 class="end-t">${title}</h2>
<p class="end-p">${text}</p>
<div class="es"><div class="es-row"><div class="es-side"><b>${p}</b><span>${t('end.you')}</span></div><span class="es-vs">${t('end.vs')}</span><div class="es-side foe"><b>${cfg.pvp ? '' : foeTile(cfg.enemy.id)}${e}</b><span>${name}</span></div></div>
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
  delete cfg.pvp.turned;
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
  byId = cardIndex(cat);
  odds = winOdds(cat);
  goPacks = opts.goPacks;
  $('fight').addEventListener('click', e => {
    if (Date.now() < swallow) return;
    const s = e.target.closest('[data-stat]');
    if (s?.dataset.card) return pickPile(s.dataset.card, s.dataset.stat);
    const mk = e.target.closest('[data-mark]');
    if (mk) return tapMark(+mk.dataset.mark);
    if (s?.classList.contains('ask')) return defStat(s.dataset.stat);
    const btn = e.target.closest('[data-act]'), act = btn?.dataset.act;
    if (act === 'cats') return readCats(btn.dataset.side);
    if (act === 'tip') return showTip();
    if (act === 'next') return next();
    if (act === 'change') return phase === 'next' && rewind();
    if (act === 'repick') return repick();
    if (act === 'undo') return askUndo();
    if (act === 'quit') return askQuit();
    if (act === 'back') return close();
    if (act === 'open') return close(goPacks);
    if (act === 'again') return again();
  });
  $('fight').addEventListener('pointerdown', e => {
    held = false;
    stopHold();
    if (!e.isPrimary || cfg?.pvp || !b || phase === 'card' || phase === 'end' || phase === 'idle') return;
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
  $('fightDlg').addEventListener('cancel', e => { e.preventDefault(); readCats(null); if (phase === 'end') close(); else askQuit(); });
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
