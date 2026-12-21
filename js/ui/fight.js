// A battle, full screen: your card and the other's (face down), the statistic bars sliding in, the comparison, the
// cards going to the winner; the end screen. Against the computer: the tutorial bubbles of the first battle and the
// pack. Between two phones (cfg.pvp): attack (you pick and say it aloud) or defence (you tap what the other said), the
// check code, "Cambia statistica", "Annulla ultimo turno" and the rematch. The rules are in battle.js and pvp.js
// (pure); this module only draws and times them.
import { $, esc, buzz, key } from '../util.js';
import { MAX_TURNS } from '../appsettings.js';
import { STATS } from '../cards.js';
import { rng, options, newBattle, playTurn, winOdds, cpuPick } from '../battle.js';
import { replay, matchCards, isA, checkCode, SHAPES, COLORS } from '../pvp.js';
import { rewardState } from '../duel.js';
import { ENEMIES, BOSS } from '../enemies.js';
import { duel, winBattle, duelSeen } from '../actions.js';
import { savePvp } from '../store.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS, statName } from './card.js';
import { still } from './reveal.js';

let catalog = [], byId = () => null, odds = null, goPacks = () => {};
// The battle being played: its settings, the game (battle.js), the cards by their id in the game, the random numbers,
// the phase and the last turn.
// phase: deal | pick (bars shown) | cpu (the computer picks) | reveal | next (waiting for a tap) | take | end
let cfg = null, b = null, look = () => null, rnd = null, phase = 'idle', last = null, tips = {};

const svg = (d, w = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const X = svg('<path d="M6 6l12 12M18 6 6 18"/>');
const UNDO = svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', 2.4);
const foeText = () => cfg.pvp ? cfg.foe : t('enemy.' + cfg.enemy.id);
const foeName = () => esc(foeText());
const glow = c => $('fightDlg').style.setProperty('--glow', c || 'transparent');
// The pauses give time to read what happens (the same with reduced motion); dropped if the battle was closed or
// rebuilt (undo) meanwhile.
const later = (ms, fn) => { const mine = b; setTimeout(() => { if (b && b === mine) fn(); }, ms); };

/**
 * Start a battle. Against the computer: c = { index, enemy, deck, tutorial, onAgain, onDeck }. Between two phones:
 * c = { pvp: match (pvp.js, saved after every move), foe: the other's name, onClose }.
 */
export function start(c) {
  cfg = c;
  tips = {};
  last = null;
  if (c.pvp) {
    // The other's cards are drawn from this phone's catalogue, with the statistics of the QR (those that count).
    const m = new Map([...matchCards(c.pvp)].map(([id, s]) => [id, { ...byId(s.id), stats: s.stats }]));
    look = id => m.get(id);
    b = replay(c.pvp, look);
  } else {
    look = byId;
    rnd = rng((Date.now() ^ Math.floor(Math.random() * 2 ** 32)) >>> 0);
    b = newBattle(c.deck, c.enemy.cards, rnd);
  }
  const right = c.pvp ? `<button class="icon ft-quit" id="ftUndo" data-act="undo" aria-label="${t('pvp.undo')}" hidden>${UNDO}</button>` : '';
  $('fight').innerHTML = `<div class="ft-top"><button class="icon ft-quit" data-act="quit" aria-label="${t(c.pvp ? 'pvp.quitTitle' : 'fight.quit')}">${X}</button><div class="ft-turn" id="ftTurn"></div><span class="ft-sp">${right}</span></div>
<div class="ft-score"><div class="ft-side me"><b><span id="ftP"></span></b><span>${t('fight.you')}</span></div><div class="ft-pot"><span>${t('fight.pot')}</span><b id="ftPot">0</b></div><div class="ft-side foe"><b><span id="ftE"></span></b><span>${foeName()}</span></div></div>
<div class="ft-cards" id="ftCards"><div class="ft-slot me" id="ftMe"></div><div class="ft-slot foe" id="ftFoe"></div></div>
<div class="ft-msg" id="ftMsg" aria-live="polite"></div>
<div class="ft-act" id="ftAct"></div>
<div class="coach" id="ftCoach" hidden><p id="ftCoachT"></p><button class="btn pri" data-act="tip">${t('tut.ok')}</button></div>`;
  glow();
  // A rematch starts in the dialog already open.
  if (!$('fightDlg').open) $('fightDlg').showModal();
  nextTurn();
}

function counts(bump) {
  $('ftP').textContent = b.p.length;
  $('ftE').textContent = b.e.length;
  $('ftPot').textContent = b.pot.length * 2;
  $('ftP').setAttribute('aria-label', t('fight.cards', { n: b.p.length }));
  $('ftE').setAttribute('aria-label', t('fight.cards', { n: b.e.length }));
  if (!bump) return;
  const el = bump === 'pot' ? $('ftPot') : $(bump === 'p' ? 'ftP' : 'ftE').parentElement;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}

function nextTurn() {
  if (b.over) return end();
  phase = 'deal';
  glow();
  counts();
  // The tie-break (battle.js): after MAX_TURNS turns with equal decks the next won turn wins. A red pulse around the
  // screen while it lasts, and a banner when it starts.
  const sd = b.turn >= MAX_TURNS;
  $('ftSd')?.remove(); // the banner of a turn taken back (undo)
  $('fightDlg').classList.toggle('sudden', sd);
  $('ftTurn').classList.toggle('sd', sd);
  $('ftTurn').textContent = sd ? t('fight.sudden') : t('fight.turn', { n: b.turn + 1, max: MAX_TURNS });
  const wait = b.turn === MAX_TURNS ? (banner(), 2250) : 250;
  const pc = look(b.p[0]), ec = look(b.e[0]);
  $('ftCards').className = 'ft-cards';
  $('ftMe').className = 'ft-slot me';
  $('ftFoe').className = 'ft-slot foe';
  $('ftMe').innerHTML = cardHTML(pc, catalog.length);
  $('ftFoe').innerHTML = cardHTML(ec, catalog.length, { mode: 'deal' });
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
  later(wait, () => b.att === 'p' ? coach(tipsFor('p'), showBars) : coach(tipsFor('e'), cpuTurn));
}

function banner() {
  $('fight').insertAdjacentHTML('beforeend', `<div class="ft-sd" id="ftSd" role="status"><b>${t('fight.suddenT')}</b><span>${t('fight.suddenText')}</span></div>`);
  buzz([70, 110, 70, 420, 70, 110, 70]);
  later(2200, () => $('ftSd')?.remove());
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
  if (phase !== 'pick') return;
  phase = 'reveal';
  buzz(20);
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
    buzz(20);
    later(700, () => { phase = 'reveal'; reveal(k); });
  });
}

/* ---- the comparison ---- */
const valHTML = (v, k) => `<span class="ft-val">${ICONS[k]}<b>${v}</b></span>`;

function reveal(k) {
  const res = last = playTurn(b, k, look);
  $('ftFoe').querySelector('.tcard').classList.add('flipped');
  later(480, () => {
    $('ftMe').insertAdjacentHTML('beforeend', valHTML(res.pv, k));
    $('ftFoe').insertAdjacentHTML('beforeend', valHTML(res.ev, k));
    const w = res.win;
    $('ftMe').classList.add(w === 'p' ? 'win' : w ? 'lose' : 'tie');
    $('ftFoe').classList.add(w === 'e' ? 'win' : w ? 'lose' : 'tie');
    // A tie in the tie-break passes the choice to the other side (battle.js): say who picks now.
    const sdTie = !w && !b.over && b.turn > MAX_TURNS;
    $('ftMsg').textContent = sdTie ? t(b.att === 'p' ? 'fight.suddenTieYou' : 'fight.suddenTie', { name: foeText() })
      : t(w === 'p' ? 'fight.win' : w === 'e' ? 'fight.lose' : 'fight.tie');
    $('ftMsg').className = 'ft-msg ' + (w === 'p' ? 'good' : w === 'e' ? 'bad' : 'even');
    glow(w === 'p' ? '#22b26a' : w === 'e' ? '#e5534b' : '');
    buzz(w === 'p' ? [30, 50, 60] : w === 'e' ? 60 : 30);
    counts(w || 'pot');
    later(200, () => coach(tipsAfter(res), showNext));
  });
}

/* ---- the check code: three coloured shapes, the same on both phones when they are in step ---- */
const SHAPE_D = {
  circle: '<circle cx="12" cy="12" r="8.5"/>',
  square: '<rect x="4" y="4" width="16" height="16" rx="2.5"/>',
  triangle: '<path d="M12 3.5 20.5 19.5h-17z"/>',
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
  // No button: the whole screen (except the quit button, and between two phones the check pill) is one transparent
  // button, with a hint where the bars were.
  $('ftAct').classList.toggle('check', !!cfg.pvp);
  $('ftAct').innerHTML = `${cfg.pvp ? codeHTML() : ''}<p class="ft-hint" aria-hidden="true">${t('fight.tap')}</p><button class="ft-tap" data-act="next" aria-label="${t('fight.tap')}"></button>`;
  $('ftAct').querySelector('.ft-tap').focus({ preventScroll: true });
}

function next() {
  if (phase !== 'next') return;
  phase = 'take';
  $('ftAct').classList.remove('check');
  $('ftAct').innerHTML = '';
  $('ftCards').classList.add('take-' + (last.win || 'pot'));
  later(360, nextTurn);
}

/** Between two phones: take back the last move and play its turn again ("Cambia statistica", "Annulla ultimo turno"). */
function rewind() {
  if (!cfg.pvp.moves.length) return;
  cfg.pvp.moves.pop();
  savePvp(cfg.pvp);
  b = replay(cfg.pvp, look); // a new game object: the pauses still pending for the old one are dropped
  last = null;
  glow();
  nextTurn();
}

function askUndo() {
  if (phase !== 'pick' && phase !== 'deal') return;
  $('undoTxt').textContent = t('pvp.undoText', { n: cfg.pvp.moves.length });
  $('undoDlg').showModal();
}

function askQuit() {
  $('quitT').textContent = t(cfg.pvp ? 'pvp.quitTitle' : 'fight.quitTitle');
  $('quitTxt').textContent = t(cfg.pvp ? 'pvp.quitText' : 'fight.quitText');
  $('quitDlg').showModal();
}

/* ---- tutorial: bubbles shown once, during the first battle ---- */
function tipsFor(side) {
  if (!cfg.tutorial) return [];
  if (side === 'e') return tips.cpu ? [] : ['cpu'];
  const out = [];
  if (!tips.cards) out.push('cards', 'pick');
  else if (b.turn >= 3 && !tips.rare) out.push('rare');
  return out;
}

function tipsAfter(res) {
  if (!cfg.tutorial) return [];
  if (!res.win) return tips.tie ? [] : ['tie'];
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
  $('ftCoachT').textContent = t('tut.' + k);
  $('ftCoach').hidden = false;
  $('fight').classList.add('coaching');
  $('ftCoach').querySelector('button').focus({ preventScroll: true });
}

/* ---- the end ---- */
function confetti() {
  const colors = ['#1fc8d6', '#e0a92a', '#22b26a', '#8b5cf6', '#e5534b'];
  return `<span class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--c:${colors[i % 5]};--d:${(1.8 + Math.random() * 1.4).toFixed(2)}s;--t:${(Math.random() * .8).toFixed(2)}s;--r:${Math.floor(Math.random() * 360)}deg"></i>`).join('')}</span>`;
}

function end() {
  phase = 'end';
  $('fightDlg').classList.remove('sudden');
  const won = b.over === 'p', name = foeName();
  let reward = '', unlocked = '', buttons, loseText = 'end.loseText';
  if (cfg.pvp) {
    // No prize between two phones; the rematch needs no new QR: both tap it, and the other player starts.
    loseText = 'pvp.loseText';
    reward = `<p class="end-note">${t('pvp.noReward')}</p>`;
    buttons = `<button class="btn pri end-again" data-act="again">${t('pvp.again')}</button><p class="end-note small">${t('pvp.againHint')}</p><button class="btn" data-act="back">${t('pvp.exit')}</button>`;
  } else {
    const i = cfg.index, before = rewardState(duel(), i, key(Date.now()));
    const packs = won ? winBattle(i) : 0;
    if (cfg.tutorial) duelSeen('tutorial');
    unlocked = won && before === 'first' && i < BOSS ? (i + 1 < BOSS ? t('enemy.' + ENEMIES[i + 1].id) : t('duel.bossToday')) : '';
    if (packs) reward = `<div class="bigpack">${packHTML()}</div><div class="end-reward">${t('end.reward', { n: packs })}</div>`;
    else if (won) reward = `<p class="end-note">${t(before === 'done' ? 'end.rewardDone' : 'end.rewardNone')}</p>`;
    buttons = won
      ? `<div class="row">${packs ? `<button class="btn" data-act="back">${t('end.back')}</button><button class="btn pri" data-act="open">${t('end.open')}</button>` : `<button class="btn pri" data-act="back">${t('end.back')}</button>`}</div>`
      : `<button class="btn pri end-again" data-act="again">${t('end.again')}</button><div class="row"><button class="btn" data-act="back">${t('end.back')}</button><button class="btn" data-act="deck">${t('end.deck')}</button></div>`;
  }
  glow(won ? '#e0a92a' : '');
  const title = t(b.over === 'p' ? 'end.win' : b.over === 'e' ? 'end.lose' : 'end.draw');
  const text = t(won ? 'end.winText' : b.over === 'e' ? loseText : 'end.drawText', { name, turns: b.turn });
  $('fight').innerHTML = `<div class="ft-end ${won ? 'win' : 'lose'}">${won && !still() ? confetti() : ''}
<h2 class="end-t">${title}</h2>
<p class="end-p">${text}</p>
<div class="end-score">${t('end.score', { p: b.p.length, e: b.e.length })}</div>
${reward}
${unlocked ? `<p class="end-unl">${t('end.unlocked', { name: esc(unlocked) })}</p>` : ''}
<div class="end-btns">${buttons}</div></div>`;
  buzz(won ? [40, 60, 80, 60, 120] : 40);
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
  $('fightDlg').classList.remove('sudden');
  $('fightDlg').close();
  then?.();
}

export function init(cat, opts) {
  catalog = cat;
  const m = new Map(cat.map(c => [c.id, c]));
  byId = id => m.get(id);
  odds = winOdds(cat);
  goPacks = opts.goPacks;
  $('fight').addEventListener('click', e => {
    const s = e.target.closest('[data-stat]');
    if (s && !s.classList.contains('foe')) return pickStat(s.dataset.stat);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'tip') return showTip();
    if (act === 'next') return next();
    if (act === 'change') return phase === 'next' && rewind();
    if (act === 'undo') return askUndo();
    if (act === 'quit') return askQuit();
    if (act === 'back') return close();
    if (act === 'open') return close(goPacks);
    if (act === 'again') return again();
    if (act === 'deck') return close(cfg.onDeck);
  });
  // Esc or the back gesture: during a battle, ask first; on the end screen it is like "Esci".
  $('fightDlg').addEventListener('cancel', e => { e.preventDefault(); if (phase === 'end') close(); else askQuit(); });
  $('quitYes').addEventListener('click', () => { $('quitDlg').close(); close(); });
  $('quitNo').addEventListener('click', () => $('quitDlg').close());
  $('undoYes').addEventListener('click', () => { $('undoDlg').close(); if (phase === 'pick' || phase === 'deal') rewind(); });
  $('undoNo').addEventListener('click', () => $('undoDlg').close());
  $('fightDlg').addEventListener('close', () => {
    const done = cfg?.onClose;
    b = null; phase = 'idle'; tipQueue = []; tipThen = null; glow(); $('fight').innerHTML = '';
    done?.();
  });
}
