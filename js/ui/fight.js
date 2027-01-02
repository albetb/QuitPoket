// A battle, full screen: your card and the other's (face down), the statistic bars sliding in, the comparison, the
// cards going to the winner; the end screen. Against the computer ("Mano di 3", docs/variante-mano.md): the
// rules are in hand.js; in attack your hand is a pile of cards one over the other, and you tap a statistic on one of
// them (card and statistic in one tap); in defence the hand of ui/hand.js, where you play a card; the tutorial
// bubbles of the first battle, and the pack. Between two phones (cfg.pvp: pvp.js): every card in a hand
// has a mark (circle, triangle, square); in attack you play from the pile and say mark and statistic aloud, then tap the
// mark the other says; in defence you tap the other's mark and statistic (then its card turns face up), play a card and
// say its mark. Then the check code, "Rifai il turno", "Annulla ultimo turno" and the rematch. The rules are pure; this
// module only draws and times them. The catalysts of the two decks (js/catalysts.js) are symbols under the two names,
// to tap to read them; a value they change is shown as it counts, with an arrow (ui/catalysts.js changeHTML). In a run (ui/run.js, cfg.run)
// the cards, the seed and the end are the run's.
import { $, esc, buzz, dayOf } from '../util.js';
import { HAND_SIZE } from '../appsettings.js';
import { STATS, STAT_MAX, cardIndex } from '../cards.js';
import { rng, options, winOdds } from '../battle.js';
import { newHand, playHand, cpuAttack, cpuDefend, cardsOf, valueOf, compare, playable, turnsOf, lasting } from '../hand.js';
import { replay, matchCards, isA, checkCode, playMove, cardOfMark, canAttack, matchCatalysts } from '../pvp.js';
import { rewardState } from '../duel.js';
import { ENEMIES, BOSS, catalystsOf } from '../enemies.js';
import { catalystName } from '../catalysts.js';
import { duel, winBattle, duelSeen } from '../actions.js';
import { savePvp } from '../store.js';
import { t } from '../i18n.js';
import { cardHTML, cover, ICONS, statName, statSquare, upHTML } from './card.js';
import { X, UNDO } from './icons.js';
import { glowIn } from './reveal.js';
import { still, holdPacks } from './drag.js';
import { fly, throwIn, hop, pulse, turnShade, intoSlot, impact, vary, forceOf } from './flight.js';
import { aim, restRect, screen } from './sun.js';
import { makeHand } from './hand.js';
import { makePile } from './pile.js';
import { markName, markHTML, foeHandHTML, codeHTML } from './marks.js';
import { endHTML } from './fightend.js';
import { symbol, isRead, readIn, changeHTML, pointsHTML } from './catalysts.js';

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
const dropPile = () => { pile?.stop(); pile = null; };
const clearTable = () => { dropPile(); hand?.clear(); hand = null; };
// The same card can be twice in a hand (a substance in both decks: you win the other's copy), so the hand on screen
// knows its cards by a key of their own, "id.n", kept from a turn to the next for the cards still there.
let handKeys = [], keyN = 0;
const keyId = k => parseInt(k, 10);
function keysOf(ids) {
  const pool = [...handKeys];
  handKeys = ids.map(id => { const i = pool.findIndex(k => keyId(k) === id); return i >= 0 ? pool.splice(i, 1)[0] : `${id}.${++keyN}`; });
  return handKeys;
}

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
const catsHTML = side => cats[side].length ? `<button class="ft-cats" data-act="cats" data-side="${side}" aria-expanded="false" aria-label="${esc(t('cats.title'))}: ${esc(cats[side].map(catalystName).join(', '))}"${cats[side].length > 4 ? ' data-many' : ''}>${cats[side].map(id => `<i data-cat="${id}">${symbol(id, 2.5)}</i>`).join('')}</button>` : '';

/** What the catalysts of `side` do: their banners slide in under the score from their side, one after the other; tapped anywhere (or
 *  null) they slide back. The game goes on under them: they are only read. */
function readCats(side) {
  const pop = $('ftPop'), open = isRead(pop);
  if (!pop || (!open && !side)) return;
  for (const el of $('fight').querySelectorAll('.ft-cats')) el.setAttribute('aria-expanded', !open && el.dataset.side === side);
  readIn(pop, open ? null : cats[side], side === 'e');
}

/** On the field a card shows what the catalysts make of the statistic played, as it did in the pile: `val` = read(). */
function changeStat(slot, id, k, { v, was }) {
  const el = v !== was && slot.querySelector(`.front .st-${k}:not(.now)`);
  if (el) el.outerHTML = statSquare(k, v, look(id).est?.includes(k), upHTML(look(id), k) + pointsHTML(v - was), ' now');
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
 * In a run: c = { run: { cards (id in the battle -> card), seed, own, end(won, turns) -> what the end screen says (fightend.js) }, enemy, deck,
 * cats, onClose }.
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
    look = c.run ? id => c.run.cards.get(id) : byId;
    rnd = rng(c.run ? c.run.seed : (Date.now() ^ Math.floor(Math.random() * 2 ** 32)) >>> 0);
    b = newHand(c.deck, c.enemy.cards, rnd, { ...cats, own: c.run?.own });
  }
  clearTable();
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
    on: { play: onPlay },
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
  // All but what a card that has just hit the table set off there (flight.js impact()), still going.
  for (const el of [...slot.children]) if (!el.matches('.ft-hit')) el.remove();
  slot.insertAdjacentHTML('beforeend', slotHTML(card));
  if (cls) slot.lastElementChild.classList.add(cls);
  aim(slot.lastElementChild, at);
};

/** The statistic attacked (null: none) lights up a little on every card of the battle (fight.css [data-hit]). */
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
  // A battle that starts in attack: the hand is not seen until the defence, and its three cards, laid out at the tap that
  // opens the battle, were half of its work. They come one at a time while the screen fades in (dressHand).
  hand.set($('ftAct'), keysOf(b.hand.p), b.att === 'p' && !hand.order.length);
  dressHand();
  if (cfg.pvp) {
    // Undo goes back to the turn before; on a result, "Rifai il turno" does it for the turn just played.
    $('ftUndo').hidden = !cfg.pvp.moves.length;
    return later(wait, b.att === 'p' ? choosePile : foeMarks);
  }
  later(wait, () => b.att === 'p' ? coach(tipsFor('p'), choosePile) : cpuHand());
}

const DRESS_MS = 70; // between a card of the hidden hand and the next
/** The cards still missing in the hidden hand, one at a time, while nothing moves (the pause before the pile, you are
 *  choosing, or a result waits for a tap). Those not there by the next turn come with it (hand.set). */
function dressHand() {
  if (!hand?.bare || phase === 'end') return;
  later(DRESS_MS, () => {
    if (['deal', 'card', 'next'].includes(phase) && !$('ftPile')?.classList.contains('mv')) hand?.dress();
    dressHand();
  });
}

/* ---- between two phones: the marks ---- */
// Each card in a hand has a mark (pvp.js, drawn by marks.js): on your cards (in the pile and in the hand, at the end of the
// family's line) and on the backs of the other's, which you tap when the other says it.
/** A card's HTML with its mark, between two phones (unchanged otherwise, or for a card with none). */
const marked = (html, id) => cfg?.pvp && b?.mark?.[id] !== undefined
  ? html.replace(/(<div class="c-fam">[^<]*)<\/div>/, `$1${markHTML(b.mark[id])}</div>`) : html;

const foeHand = caption => foeHandHTML(b.hand.e.map(id => b.mark[id]), cfg.foe, caption);

/** Defence: the other attacks. You tap the mark it says, then the statistic: its card stays face down until both are
 *  chosen, so its hand cannot be looked at. Turned already (the page was reloaded): it is still turned. */
function foeMarks() {
  const was = cfg.pvp.turned;
  if (was && canAttack(b, was[0], was[1], look)) {
    const id = cardOfMark(b, 'e', was[0]);
    move = { a: id, stat: was[1] };
    $('ftUndo').hidden = true;
    foeCard(id);
    return defend();
  }
  phase = 'mark';
  move = {};
  $('ftMsg').textContent = t('pvp.defend', { name: cfg.foe });
  $('ftAct').innerHTML = foeHand();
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
  foeDefends();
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
  aim(slot.querySelector('.ft-lift'), restRect(slot));
  void slot.querySelector('.tcard').offsetWidth;
  slot.classList.add('up');
  turnCard();
  later(TURN_MS, defend);
}

/** Defence, the attacker's card turned: its statistic as the red bar, as against the computer, and your hand comes up
 *  with its values. */
function defend() {
  phase = 'card';
  const k = move.stat, { v, was } = read('e', move.a, k);
  redBar(k, { v, was });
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

// The line over a statistic that a rule forbids now: 85% of the diagonal, its ends round.
const BARRED = '<svg class="pl-no" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 2.6 21.4 21.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
/** The statistics of a card of the pile (by key) as buttons: the same square as on the card, each in its button;
 *  those that cannot be played are disabled (at 0, as in the normal mode: options() of battle.js, which leaves Cancro
 *  to a card all at 0). With the catalysts, one that a rule forbids is crossed out, and one worth another value than
 *  the card's own is drawn at that value, with a "+" or a "-" for each point: in the slot the card shows it only on
 *  the statistic played, so the others have the printed square too, for the flight (fight.css .was, .now). */
function statButtons(key) {
  const c = look(keyId(key)), can = playable(b, 'p', c, look), all = options(c);
  return STATS.map(s => {
    const v = c.stats[s.id] || 0, est = c.est?.includes(s.id), ok = can.includes(s.id), w = ok ? valueOf(b, 'p', c, s.id) : v;
    const barred = !ok && all.includes(s.id), up = upHTML(c, s.id);
    return `<button class="pl-s" data-card="${key}" data-stat="${s.id}"${ok ? '' : ' disabled'} aria-label="${esc(c.name)}: ${statName(s.id)} ${w}">${w === v ? statSquare(s.id, v, est, up) : statSquare(s.id, v, est, up, ' was') + statSquare(s.id, w, est, up + pointsHTML(w - v), ' now')}${barred ? BARRED : ''}</button>`;
  }).join('');
}

const PILE_IN = 460, PILE_FLY = 460, PILE_OUT = 330, BACK_MS = 320;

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

/** A statistic tapped on a card of the pile (by key): at once the card comes up from behind
 *  the others toward you and is struck down into your slot (flight.js intoSlot, impact), as the hand's cards, while the
 *  others slide down off the screen, each keeping its place in the pile's order (those in front of it pass in front); the slots are back meanwhile, and under them the bar of the statistic, as in the
 *  normal mode. The computer defends seeing your card. */
function pickPile(key, k) {
  if (phase !== 'card' || b.att !== 'p') return;
  const id = keyId(key);
  phase = 'reveal';
  dropPile();
  // Played: out of the hand's keys (with two copies, the other keeps its own and its place).
  handKeys = handKeys.filter(x => x !== key);
  buzz(8);
  const v = vary();
  const el = $('ftPile');
  // First everything read (where the cards are, where the pile is in the battle, the chosen card's shadow height), then everything written: reading after writing laid the battle out again for each card.
  const cards = [...el.children].map(c => ({ el: c, r: c.getBoundingClientRect(), mine: c.dataset.k === key }));
  const where = { top: el.offsetTop + 'px', left: el.offsetLeft + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px' };
  const fl = cards.find(c => c.mine), sh = fl?.el.querySelector('.pl-sh');
  const z0 = sh ? parseFloat(getComputedStyle(sh).getPropertyValue('--z')) || 0 : 0;
  // Nothing can be tapped any more. The buttons still look like buttons: their glass goes in flight (.plain), and the
  // other cards leave the screen with theirs.
  el.classList.add('go');
  fl?.el.querySelector(`.pl-s[data-stat="${k}"]`)?.classList.add('on'); // its glass stays in flight (fight.css .plain)
  move = { a: id, stat: k };
  const val = read('p', id, k);
  if (!cfg.pvp) move.d = cpuDefend(b.hand.e, k, look(id).stats[k] || 0, cfg.enemy.ai, rnd, look, b, look(id));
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
    const land = () => $('ftHoleMe').classList.add('full');
    const rest = () => {
      el.remove();
      put($('ftMe'), faceUp(id), 'landed');
      changeStat($('ftMe'), id, k, val);
      hit(k); // the glass on the attacked statistic, on both cards (yours had it in flight)
      // Between two phones: say it aloud, then tap the mark the other says.
      if (cfg.pvp) {
        phase = 'mark';
        $('ftMsg').textContent = t('pvp.sayAtt', { mark: markName(b.mark[id]), stat: statName(k) });
        $('ftAct').insertAdjacentHTML('beforeend', foeHand(t('pvp.tapFoe', { name: cfg.foe })));
        // Until then the card in the slot can be tapped to take it back (repick).
        move.key = key;
        $('ftMe').insertAdjacentHTML('beforeend', `<button class="ft-back" data-act="repick" aria-label="${t('pvp.restat')}"></button>`);
        return;
      }
      later(60, foeDefends);
    };
    if (still()) { land(); return rest(); }
    const to = $('ftMe').getBoundingClientRect(), S = screen();
    for (const c of cards) {
      if (!c.mine) {
        c.el.animate([{ transform: 'none' }, { transform: `translateY(${S.h - c.r.top + 20}px)` }],
          { duration: PILE_OUT, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }).onfinish = () => c.el.remove();
        continue;
      }
      const mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }), at = mid(c.r), f = forceOf(look(id));
      // Little to the side at first: it comes up from behind the others.
      const way = intoSlot({ ...at, r: 0, rx: 0, ry: 0, s: 1, lift: 0, high: z0 }, { ...mid(to), s: to.width / c.r.width }, { o: at, w: S.w, h: S.h, ms: PILE_FLY * v.tempo, v, f, peak: .16, side: .04 });
      // Its shadow's blur is the slot's once the card is as small.
      if (sh) sh.style.filter = `blur(${(7 * c.r.width / to.width).toFixed(1)}px)`;
      const opts = { duration: way.ms, fill: 'forwards' }, anim = c.el.animate(way.card, opts);
      sh?.animate(way.shade, opts);
      thrown({ anim, hit: way.hit, ms: way.ms, v, f }, id, land, rest);
      // Halfway, where it goes fastest, the glass of its buttons goes (fight.css .plain): all the rest is the same as on the
      // card drawn in the slot.
      later(way.hit * .4, () => c.el.classList.add('plain'));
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
  slot.querySelector('.ft-lift').animate([{ transform: 'none' }, { transform: `translateY(${Math.round(down)}px)` }],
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
    foeCard(move.a);
    changeStat($('ftFoe'), move.a, move.stat, { v, was });
    $('ftMsg').classList.remove('wait');
    $('ftMsg').textContent = t('fight.chose', { name });
    const bars = redBar(move.stat, { v, was });
    pin(bars);
    bars.style.marginTop = '0'; // pinned where the margin put it
    later(700, () => { hand.values(move.stat, against(move.stat, v)); hit(move.stat); coach(tipsFor('e'), chooseCard); });
  });
}

/** A card thrown into the other's slot (its HTML; `c`: the card, which says how hard it hits: not told face down, when it hits as a
 *  Common). onRest: once it lies still. */
function dealFoe(card, c = { rarity: 0 }, onRest = () => {}) {
  const slot = $('ftFoe'), mine = b;
  put(slot, card, 'landed');
  slot.classList.toggle('up', !!c.id);
  const go = throwIn(slot, forceOf(c)), hits = () => $('ftHoleFoe').classList.add('full');
  if (!go) { hits(); return onRest(); }
  const lift = slot.querySelector('.ft-lift');
  let done = false;
  // Not if another card has taken its place meanwhile (between two phones, another mark tapped): the slot is that one's.
  const end = () => { if (b === mine && !done && slot.contains(lift)) { done = true; go.then(); onRest(); } };
  // When the animation ends, or at the latest a moment after its time (as thrown()).
  go.anim.onfinish = end;
  setTimeout(end, go.ms + 250);
  later(go.hit * .48, () => impact(slot, { ...go, ms: go.hit, c, other: $('ftMe').querySelector('.ft-lift'), on: look(move.a) }));
  later(go.hit, () => { buzz(20); hits(); });
}
/** The other's card face up. */
const foeCard = (id, onRest) => dealFoe(faceMarked(id), look(id), onRest);
/** The attacker's card, its mark tapped but not yet its statistic (between two phones). */
const foeBack = () => dealFoe(backHTML());
/** The other defends (move.d), once your card lies still: its card comes down face up, and as soon as it lies still too
 *  the result is there. */
function foeDefends() {
  foeCard(move.d, () => reveal(move.stat));
  changeStat($('ftFoe'), move.d, move.stat, read('e', move.d, move.stat));
}

/** The other's card, face down in its slot, turns. */
function turnCard() {
  const slot = $('ftFoe'), card = slot.querySelector('.tcard');
  card.classList.add('flipped');
  hop(slot);
  turnShade(card, slot.querySelector('.ft-shade'));
}

/** A card thrown into your slot, on its way (hand.js, pickPile): `onHit` as it hits the table, `onRest` when it lies still, to draw it
 *  in the slot and go on: at the hit itself, or while something else moves, the page does as little as it can (drawn at the
 *  hit, a Legendary stopped the screen for 130-170 ms on a phone). */
function thrown({ anim, hit: ms, ms: all, v, f }, id, onHit, onRest) {
  const mine = b;
  let done = false;
  // Made ahead, when the card hardly moves (at the top of its throw): a wait there is not seen.
  later(ms * .48, () => impact($('ftMe'), { anim, ms, v, f, c: look(id), other: $('ftFoe').querySelector('.ft-lift'), on: look(move.a) })); // the card on the field already is the attacker's
  later(ms, () => { buzz(26); onHit(); });
  const end = () => { if (b === mine && !done) { done = true; onRest(); } };
  // When the animation ends, or at the latest a moment after its time (as fly() in flight.js).
  anim.onfinish = end;
  setTimeout(end, all + 250);
}

/** A card left the hand toward the slot (defence): the others slide down off the screen meanwhile, and once it lies there the
 *  result comes. */
function onPlay(key, go) {
  const id = keyId(key);
  hand.show(false);
  buzz(12);
  phase = 'fly';
  thrown(go, id, () => {
    handKeys = handKeys.filter(k => k !== key);
    $('ftHoleMe').classList.add('full');
    move.d = id;
    phase = 'reveal';
    // Between two phones: say its mark aloud; the result comes when the other has had time to tap it.
    if (cfg.pvp) {
      commit();
      $('ftMsg').textContent = t('pvp.sayDef', { mark: markName(b.mark[id]) });
      later(1400, () => reveal(move.stat));
    }
  }, () => {
    put($('ftMe'), faceMarked(id), 'landed');
    changeStat($('ftMe'), id, move.stat, read('p', id, move.stat));
    hand.drop(key);
    if (!cfg.pvp) reveal(move.stat);
  });
}

/* ---- the statistic bars ---- */
// One bar: the sign (large, cut off by the shape), name, and (on your bars) the bar and the value of your card. v = null on the enemy's bar. was: the
// value on the card, if the catalysts changed it: its arrows are before the bar, so that the bar and the value stay in place.
const barHTML = (k, v, i, cls = '', was = v) => `<button class="sb ${cls}" data-stat="${k}" style="--i:${i}"${cls.includes('pick') ? ' tabindex="-1"' : ''}>${ICONS[k]}<span class="sb-in"><span class="sb-name">${statName(k)}</span>${v === null ? '' : `${changeHTML(v, was)}<b class="sbar v${v}" style="--v:${v / STAT_MAX}"></b><b class="sb-v">${v}</b>`}</span></button>`;
/** The name of a statistic in its bar, smaller if it does not fit (a narrow phone, a long name and its arrows): the
 *  value's bar never gets shorter (fight.css). To call as soon as the bar is in the page. */
function fitName(bars) {
  const el = bars.querySelector('.sb-name'), w = el.clientWidth, full = el.scrollWidth;
  if (full > w) el.style.fontSize = Math.max(9, Math.floor(parseFloat(getComputedStyle(el).fontSize) * w / full * 10) / 10 - .2) + 'px';
}

/** The statistic the other attacks with: the red bar, in the middle of the room between the message and the hand (the
 *  values over its cards included). Returns its box. */
function redBar(k, { v, was }) {
  const act = $('ftAct');
  act.innerHTML = `<div class="ft-bars foe">${barHTML(k, v, 0, 'foe pick', was)}</div>`;
  const bars = act.firstElementChild;
  fitName(bars);
  bars.style.marginTop = Math.max(0, (hand.top() - act.getBoundingClientRect().top - bars.offsetHeight) / 2) + 'px';
  return bars;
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
  const potBefore = b.pot.length * 2;
  const res = last = cfg.pvp ? playMove(b, cfg.pvp.moves.at(-1), look) : playHand(b, move, look);
  res.plan = planOf(res, potBefore);
  // A card going to its own side's deck was counted all along; one going elsewhere still counts where it was until
  // it leaves the slot, and where it goes once it lands.
  res.plan.field.forEach((to, i) => { const side = i ? 'e' : 'p'; if (to !== side) { inc[to]++; keep[side] = 1; } });
  for (const to of res.plan.pot) inc[to]++;
  potOut = res.plan.pot.length;
  counts();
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
}

function showNext() {
  phase = 'next';
  // The chosen bar dashes off the screen (yours to the left, the enemy's to the right): it is kept where it was, out
  // of the layout (pin, since it was chosen), while the hint takes its place.
  const bars = $('ftAct').querySelector('.ft-bars');
  // No button: the whole screen (except the quit button, and between two phones the check pill) is one transparent
  // button, with a hint where the bars were.
  $('ftAct').classList.toggle('check', !!cfg.pvp);
  $('ftAct').innerHTML = `${cfg.pvp ? codeHTML(checkCode(b, isA(cfg.pvp))) : ''}${actedHTML(last.acted)}<p class="ft-hint" aria-hidden="true"><span>${t('fight.tap')}</span></p><button class="ft-tap" data-act="next" aria-label="${t('fight.tap')}"></button>`;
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
  dropPile();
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
  $('quitTxt').textContent = t(cfg.pvp ? 'pvp.quitText' : cfg.run ? 'run.quitText' : 'fight.quitText');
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
/** The battle against the computer is over: record it. Returns what the end screen tells: the packs won, its reward as it
 *  was before (duel.js rewardState) and the battle just unlocked ('' none). */
function settle(won) {
  const i = cfg.index, before = rewardState(duel(), i, dayOf(Date.now())), had = duel().won;
  const packs = won ? winBattle(i) : 0;
  if (cfg.tutorial) duelSeen('learn');
  // A new battle open (not the first battle won once more for its pack: duel.redo).
  const unlocked = duel().won > had && i < BOSS ? (i + 1 < BOSS ? t('enemy.' + ENEMIES[i + 1].id) : t('duel.bossToday')) : '';
  return { packs, before, unlocked };
}

function end() {
  phase = 'end';
  $('fightDlg').classList.remove('sudden');
  const won = b.over === 'p';
  const html = endHTML({ over: b.over, name: foeName(), p: cardsOf(b, 'p'), e: cardsOf(b, 'e'), pot: b.pot.length * 2, turns: b.turn,
    ...(cfg.pvp ? { pvp: true } : { foe: cfg.enemy.id, ...(cfg.run ? { run: cfg.run.end(won, b.turn) } : settle(won)) }) });
  glow();
  clearTable();
  $('fight').classList.remove('hand', 'pile', 'cats');
  $('fight').innerHTML = html;
  holdPacks($('fight'));
  buzz(won ? [40, 60, 80, 60, 120] : 40);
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
  dropPile();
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
    clearTable(); move = null;
    b = null; phase = 'idle'; tipQueue = []; tipThen = null; calm(); glow(); $('fight').innerHTML = ''; $('fight').classList.remove('hand', 'pile');
    done?.();
  });
}
