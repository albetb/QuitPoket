// A battle against the computer, full screen: your card and the enemy's (face down), the statistic bars sliding in,
// the comparison, the cards going to the winner; the tutorial bubbles of the first battle; the end screen with the
// pack. The rules are in battle.js (pure); this module only draws and times them.
import { $, esc, buzz, key } from '../util.js';
import { MAX_TURNS } from '../appsettings.js';
import { rng, options, newBattle, playTurn, winOdds, cpuPick } from '../battle.js';
import { rewardState } from '../duel.js';
import { ENEMIES, BOSS } from '../enemies.js';
import { duel, winBattle, duelSeen } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, packHTML, ICONS, statName } from './card.js';
import { still } from './reveal.js';

let catalog = [], byId = () => null, odds = null, goPacks = () => {};
// The battle being played: its settings, the game (battle.js), the random numbers, the phase and the last turn.
// phase: deal | pick (bars shown) | cpu (the computer picks) | reveal | next (waiting for "Avanti") | take | end
let cfg = null, b = null, rnd = null, phase = 'idle', last = null, tips = {};

const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const foeName = () => esc(t('enemy.' + cfg.enemy.id));
const glow = c => $('fightDlg').style.setProperty('--glow', c || 'transparent');
// The pauses give time to read what happens (the same with reduced motion); dropped if the battle was closed meanwhile.
const later = (ms, fn) => { const mine = b; setTimeout(() => { if (b && b === mine) fn(); }, ms); };

/** Start a battle. c = { index, enemy, deck, tutorial, onAgain, onDeck }. */
export function start(c) {
  cfg = c;
  rnd = rng((Date.now() ^ Math.floor(Math.random() * 2 ** 32)) >>> 0);
  b = newBattle(c.deck, c.enemy.cards, rnd);
  tips = {};
  last = null;
  $('fight').innerHTML = `<div class="ft-top"><button class="icon ft-quit" data-act="quit" aria-label="${t('fight.quit')}">${X}</button><div class="ft-turn" id="ftTurn"></div><span class="ft-sp"></span></div>
<div class="ft-score"><div class="ft-side me"><b><span id="ftP"></span></b><span>${t('fight.you')}</span></div><div class="ft-pot"><span>${t('fight.pot')}</span><b id="ftPot">0</b></div><div class="ft-side foe"><b><span id="ftE"></span></b><span>${foeName()}</span></div></div>
<div class="ft-cards" id="ftCards"><div class="ft-slot me" id="ftMe"></div><div class="ft-slot foe" id="ftFoe"></div></div>
<div class="ft-msg" id="ftMsg" aria-live="polite"></div>
<div class="ft-act" id="ftAct"></div>
<div class="coach" id="ftCoach" hidden><p id="ftCoachT"></p><button class="btn pri" data-act="tip">${t('tut.ok')}</button></div>`;
  glow();
  $('fightDlg').showModal();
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
  $('ftTurn').textContent = t('fight.turn', { n: b.turn + 1, max: MAX_TURNS });
  const pc = byId(b.p[0]), ec = byId(b.e[0]);
  $('ftCards').className = 'ft-cards';
  $('ftMe').className = 'ft-slot me';
  $('ftFoe').className = 'ft-slot foe';
  $('ftMe').innerHTML = cardHTML(pc, catalog.length);
  $('ftFoe').innerHTML = cardHTML(ec, catalog.length, { mode: 'deal' });
  $('ftMsg').textContent = '';
  $('ftMsg').className = 'ft-msg';
  $('ftAct').innerHTML = '';
  later(250, () => b.att === 'p' ? coach(tipsFor('p'), showBars) : coach(tipsFor('e'), cpuTurn));
}

/* ---- the statistic bars ---- */
// One bar: icon, name, and (on your bars) the bar and the value of your card. v = null on the enemy's bar.
const barHTML = (k, v, i, cls = '') => `<button class="sb ${cls}" data-stat="${k}" style="--i:${i}"${cls ? ' tabindex="-1"' : ''}><span class="sb-in">${ICONS[k]}<span class="sb-name">${statName(k)}</span>${v === null ? '' : `<b class="sbar" style="--v:${v / 6}"></b><b class="sb-v">${v}</b>`}</span></button>`;

function showBars() {
  phase = 'pick';
  const pc = byId(b.p[0]);
  $('ftMsg').textContent = t('fight.pick');
  $('ftAct').innerHTML = `<div class="ft-bars">${options(pc).map((k, i) => barHTML(k, pc.stats[k] || 0, i)).join('')}</div>`;
  $('ftAct').querySelector('.sb')?.focus({ preventScroll: true });
}

function pickStat(k) {
  if (phase !== 'pick') return;
  phase = 'reveal';
  buzz(20);
  for (const el of $('ftAct').querySelectorAll('.sb')) el.classList.add(el.dataset.stat === k ? 'pick' : 'out');
  later(300, () => reveal(k));
}

function cpuTurn() {
  phase = 'cpu';
  $('ftMsg').textContent = t('fight.thinking', { name: t('enemy.' + cfg.enemy.id) });
  $('ftMsg').classList.add('wait');
  later(650, () => {
    const k = cpuPick(byId(b.e[0]), cfg.enemy.ai, rnd, odds);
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
  const res = last = playTurn(b, k, byId);
  $('ftFoe').querySelector('.tcard').classList.add('flipped');
  later(480, () => {
    $('ftMe').insertAdjacentHTML('beforeend', valHTML(res.pv, k));
    $('ftFoe').insertAdjacentHTML('beforeend', valHTML(res.ev, k));
    const w = res.win;
    $('ftMe').classList.add(w === 'p' ? 'win' : w ? 'lose' : 'tie');
    $('ftFoe').classList.add(w === 'e' ? 'win' : w ? 'lose' : 'tie');
    $('ftMsg').textContent = t(w === 'p' ? 'fight.win' : w === 'e' ? 'fight.lose' : 'fight.tie');
    $('ftMsg').className = 'ft-msg ' + (w === 'p' ? 'good' : w === 'e' ? 'bad' : 'even');
    glow(w === 'p' ? '#22b26a' : w === 'e' ? '#e5534b' : '');
    buzz(w === 'p' ? [30, 50, 60] : w === 'e' ? 60 : 30);
    counts(w || 'pot');
    later(200, () => coach(tipsAfter(res), showNext));
  });
}

function showNext() {
  phase = 'next';
  // No button: the whole screen (except the quit button) is one transparent button, with a hint where the bars were.
  $('ftAct').innerHTML = `<p class="ft-hint" aria-hidden="true">${t('fight.tap')}</p><button class="ft-tap" data-act="next" aria-label="${t('fight.tap')}"></button>`;
  $('ftAct').querySelector('.ft-tap').focus({ preventScroll: true });
}

function next() {
  if (phase !== 'next') return;
  phase = 'take';
  $('ftAct').innerHTML = '';
  $('ftCards').classList.add('take-' + (last.win || 'pot'));
  later(360, nextTurn);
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
  const won = b.over === 'p', i = cfg.index, name = foeName();
  const before = rewardState(duel(), i, key(Date.now()));
  const packs = won ? winBattle(i) : 0;
  if (cfg.tutorial) duelSeen('tutorial');
  const unlocked = won && before === 'first' && i < BOSS ? (i + 1 < BOSS ? t('enemy.' + ENEMIES[i + 1].id) : t('duel.bossToday')) : '';
  glow(won ? '#e0a92a' : '');
  const title = t(b.over === 'p' ? 'end.win' : b.over === 'e' ? 'end.lose' : 'end.draw');
  const text = t(won ? 'end.winText' : b.over === 'e' ? 'end.loseText' : 'end.drawText', { name, turns: b.turn });
  let reward = '';
  if (packs) reward = `<div class="bigpack">${packHTML()}</div><div class="end-reward">${t('end.reward', { n: packs })}</div>`;
  else if (won) reward = `<p class="end-note">${t(before === 'done' ? 'end.rewardDone' : 'end.rewardNone')}</p>`;
  const buttons = won
    ? `<div class="row">${packs ? `<button class="btn" data-act="back">${t('end.back')}</button><button class="btn pri" data-act="open">${t('end.open')}</button>` : `<button class="btn pri" data-act="back">${t('end.back')}</button>`}</div>`
    : `<button class="btn pri end-again" data-act="again">${t('end.again')}</button><div class="row"><button class="btn" data-act="back">${t('end.back')}</button><button class="btn" data-act="deck">${t('end.deck')}</button></div>`;
  $('fight').innerHTML = `<div class="ft-end ${won ? 'win' : 'lose'}">${won && !still() ? confetti() : ''}
<h2 class="end-t">${title}</h2>
<p class="end-p">${text}</p>
<div class="end-score">${t('end.score', { p: b.p.length, e: b.e.length })}</div>
${reward}
${unlocked ? `<p class="end-unl">${t('end.unlocked', { name: esc(unlocked) })}</p>` : ''}
<div class="end-btns">${buttons}</div></div>`;
  buzz(won ? [40, 60, 80, 60, 120] : 40);
}

function close(then) {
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
    if (act === 'quit') return $('quitDlg').showModal();
    if (act === 'back') return close();
    if (act === 'open') return close(goPacks);
    if (act === 'again') return close(cfg.onAgain);
    if (act === 'deck') return close(cfg.onDeck);
  });
  // Esc or the back gesture: during a battle, ask first.
  $('fightDlg').addEventListener('cancel', e => { if (phase !== 'end') { e.preventDefault(); $('quitDlg').showModal(); } });
  $('quitYes').addEventListener('click', () => { $('quitDlg').close(); close(); });
  $('quitNo').addEventListener('click', () => $('quitDlg').close());
  $('fightDlg').addEventListener('close', () => { b = null; phase = 'idle'; tipQueue = []; tipThen = null; glow(); $('fight').innerHTML = ''; });
}
