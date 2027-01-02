// The run ("Spedizione"), a prototype: the full screen it is played in between a battle and the next, which fight.js plays over it. The
// rules are in js/run.js: here the run is only drawn (one screen for each thing in its `todo`, else the choice of a room) and told what was
// tapped. Everything is saved as it is done (actions.js saveRun), so the screen can be left at any time and opens where it was.
// At the bottom, always, the five cards: where one has to be chosen (to swap it, to make it stronger) they are the ones to tap.
import { $, esc, buzz } from '../util.js';
import { RUN } from '../appsettings.js';
import { RARITIES, STATS, cardIndex } from '../cards.js';
import { catalystName, catalystText } from '../catalysts.js';
import { rarityOf, ageOf, onlyRun } from '../relics.js';
import * as R from '../run.js';
import { runs, startRun, saveRun, bossBeaten, closeRun } from '../actions.js';
import { t } from '../i18n.js';
import { cardHTML, cardName, rarGem, statSquare, statName, heldPackHTML } from './card.js';
import { X, svg } from './icons.js';
import { holdPacks } from './drag.js';
import { powerHTML } from './deck.js';
import { symbol, listHTML, fitBanners } from './catalysts.js';
import { foeSign } from './foes.js';
import { COIN, HEART, ROOMS, SMALL, SIGN } from './runart.js';
import * as fight from './fight.js';

let catalog = [], byId = () => null, onClose = () => {};
// What is chosen on the screen and not done yet: i of an offer, a place of the deck (at), a statistic (stat); the ascension on the first
// screen (asc). over: the run just ended, while its last screen is on: { r, packs, next }. shown: the screen drawn last.
let pick = {}, asc = null, over = null, shown = '';

const LOCK = svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const BAG = svg('<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>');
const TICK = svg('<path d="M4.5 12.5l5 5 10-11"/>', 3);

const now = () => runs()?.now || null;
const enemyName = id => t('enemy.' + id);
const color = r => RARITIES[r].color;
const coinHTML = n => `<span class="rn-coin">${COIN}${n}</span>`;

/* ---- pieces ---- */
const head = (title, text = '') => `<div class="rn-h"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}</div>`;
const btn = (act, label, { pri = true, off = false, cls = '' } = {}) => `<button class="btn${pri ? ' pri' : ''}${cls && ' ' + cls}" data-act="${act}"${off ? ' disabled' : ''}>${label}</button>`;
const foot = (...b) => `<div class="rn-btns">${b.join('')}</div>`;

/** A catalyst as a banner (duel.css .cb) in the colour of its rarity. tag 'button': to be chosen. */
function banner(id, { tag = 'li', attrs = '', on = false, more = '', r = now() } = {}) {
  const rar = rarityOf(id), age = ageOf(id), n = age && r?.cats.includes(id) ? Math.min(age, r.won - (r.got[id] ?? 0)) : null;
  return `<${tag} class="cb${on ? ' on' : ''}" style="--o:${color(rar)};--od:${color(rar)}" ${attrs}><span class="ct-t"><b>${rarGem(rar)}${esc(catalystName(id))}${n === null ? '' : `<span class="rn-age">${t('run.age', { n, max: age })}</span>`}</b><small>${esc(catalystText(id))}</small></span>${symbol(id)}${more}</${tag}>`;
}

/** The deck at the bottom. can(at): whether a card can be tapped here (null: the row opens the list of all you have). */
function deckHTML(r, can = null) {
  const cards = r.deck.map((d, at) => {
    const c = R.cardOf(d, byId), ok = !can || can(at);
    return `<button class="rn-card${can && pick.at === at ? ' on' : ''}${ok ? '' : ' off'}" data-act="${can ? 'at' : 'see'}" data-at="${at}"${ok ? '' : ' disabled'} aria-label="${esc(cardName(c))}">${cardHTML(c, { mode: 'flat' })}</button>`;
  }).join('');
  return `<div class="rn-deck${can ? ' ask' : ''}">${cards}</div>`;
}
/** The catalysts under the deck: their symbols, and all of them to read at a tap. */
const catsHTML = r => `<button class="rn-cats" data-act="see" aria-label="${t('run.deck')}">${r.cats.length ? r.cats.map(id => `<i style="color:${color(rarityOf(id))}">${symbol(id, 2.4)}</i>`).join('') : `<span>${t('run.noCats')}</span>`}<b>${BAG}</b></button>`;

/** The cards of an offer, to choose one. more(i): what is under each. */
const offerHTML = (ids, more = () => '', off = () => false) => `<div class="rn-offer n${ids.length}">${ids.map((id, i) => `<button class="rn-card${pick.i === i && !pick.cat ? ' on' : ''}${off(i) ? ' off' : ''}" data-act="offer" data-i="${i}"${off(i) ? ' disabled' : ''} aria-label="${esc(byId(id).name)}">${cardHTML(byId(id), { mode: 'flat' })}${more(i)}</button>`).join('')}</div>`;

/** A line under what is chosen: the upgrade lost with the card that goes. */
const lostHTML = r => { const d = r.deck[pick.at]; return d?.up.length ? `<p class="rn-warn">${t('run.upLost', { name: esc(byId(d.id).name) })}</p>` : ''; };

/* ---- the screens ---- */
// Each gives { body, can (for the deck's row), bare (no deck under it) }.
const SCREENS = {
  start: r => ({ bare: true, body: `${head(t('run.startTitle'), t('run.startText'))}<div class="rn-five">${r.deck.map((d, i) => `<span class="rn-card" style="--i:${i}">${cardHTML(R.cardOf(d, byId), { mode: 'flat' })}</span>`).join('')}</div>${foot(btn('begin', t('run.startGo')))}` }),

  foe: (r, { foe }) => {
    const boss = foe.kind === 'boss', powers = R.powersOf(r, foe), power = R.foePower(foe, byId);
    const gives = boss ? (r.floor === RUN.floors.length - 1 ? 'last' : 'boss') : foe.kind;
    return { body: `<div class="rn-foe${boss ? ' boss' : ''}"><span class="rn-sign">${foeSign(foe.id)}</span>
<div class="pre-step">${t('run.room.' + foe.kind)}</div><h2>${enemyName(foe.id)}</h2><p>${t('enemy.' + foe.id + '.family')}</p>
<div class="rn-row">${powerHTML(power, { big: true, label: t('pre.foePower', { n: power }) })}<span class="rn-gives">${SMALL[boss ? 'elite' : foe.kind]}${t('run.gives.' + gives)}</span>${coinHTML('+' + RUN.coins[foe.kind])}</div>
${powers.length ? listHTML(powers, true) : `<p class="rn-none">${t('run.noPower')}</p>`}${r.hurt && !r.cats.includes('vita') ? `<p class="rn-warn">${t('run.lastLife')}</p>` : ''}</div>${foot(btn('fight', t('run.fight')))}` };
  },

  card: (r, s) => ({
    can: pick.i === undefined ? null : () => true,
    body: `${head(t('run.cardTitle'), t(pick.i === undefined ? 'run.cardText' : 'run.cardWhich'))}${offerHTML(s.offer)}${lostHTML(r)}${foot(btn('skip', t('run.skip'), { pri: false }), btn('swap', t('run.swap'), { off: pick.i === undefined || pick.at === undefined }))}`,
  }),

  cat: (r, s) => {
    const one = s.offer.length === 1;
    if (one) pick.i = 0;
    return { body: `${head(t(one ? 'run.catOne' : 'run.catTitle'), s.coins ? t('run.found', { n: s.coins }) : '')}
<div class="cb-set rn-list">${s.offer.map((id, i) => banner(id, { tag: 'button', attrs: `data-act="offer" data-i="${i}"`, on: pick.i === i })).join('')}</div>${foot(btn('take', t('run.take'), { off: pick.i === undefined }))}` };
  },

  fire: (r, s) => {
    const can = at => R.canRaise(r, at, byId).length > 0, some = r.deck.some((_, at) => can(at)), heal = R.canHeal(r), d = r.deck[pick.at];
    const ks = d ? R.canRaise(r, pick.at, byId) : [], c = d && R.cardOf(pick.stat ? { ...d, up: [...d.up, pick.stat] } : d, byId), is = d && R.cardOf(d, byId);
    return { can, body: `${head(t('run.fireTitle'), t(heal ? 'run.fireHeal' : 'run.fireText') + (s.left > 1 ? `<br>${t('run.fireTwo', { n: s.left })}` : ''))}
<div class="rn-fire">${d ? `<div class="rn-big">${cardHTML(c, { mode: 'flat' })}</div><div class="rn-stats">${STATS.map(({ id }) => `<button class="${pick.stat === id ? 'on' : ''}" data-act="stat" data-k="${id}"${ks.includes(id) ? '' : ' disabled'} aria-label="${statName(id)} +1">${statSquare(id, is.stats[id] || 0)}<small>+1</small></button>`).join('')}</div>${c.ver && !is.ver ? `<p class="rn-neon">${t('run.fireNeon')}</p>` : ''}` : `<span class="rn-flame">${ROOMS.fire}</span>`}${heal && !d ? `<button class="btn rn-heal" data-act="heal">${HEART}${t('run.heal')}</button>` : ''}</div>
${foot(btn('on', t('run.goOn'), { pri: !some && !heal }), ...(some ? [btn('raise', t('run.up'), { off: !pick.stat })] : []))}` };
  },

  shop: (r, s) => {
    const cards = s.goods.map((g, i) => ({ g, i })).filter(x => !x.g.cat), cats = s.goods.map((g, i) => ({ g, i })).filter(x => x.g.cat), g = s.goods[pick.i];
    const tag = x => x.sold ? `<span class="rn-price">${t('run.sold')}</span>` : `<span class="rn-price${R.priceOf(r, x) > r.coins ? ' poor' : ''}">${COIN}${R.priceOf(r, x)}</span>`;
    const need = g && !g.cat, can = need && R.priceOf(r, g) <= r.coins ? () => true : null, poor = g && R.priceOf(r, g) > r.coins;
    return { can, body: `${head(t('run.shopTitle'), t(can ? 'run.cardWhich' : 'run.shopText'))}
<div class="rn-offer n3">${cards.map(({ g, i }) => `<button class="rn-card${pick.i === i ? ' on' : ''}${g.sold ? ' off' : ''}" data-act="offer" data-i="${i}"${g.sold ? ' disabled' : ''} aria-label="${esc(byId(g.id).name)}">${cardHTML(byId(g.id), { mode: 'flat' })}${tag(g)}</button>`).join('')}</div>
<div class="cb-set rn-list small">${cats.map(({ g, i }) => banner(g.id, { tag: 'button', attrs: `data-act="offer" data-i="${i}"${g.sold ? ' disabled' : ''}`, on: pick.i === i, more: tag(g) })).join('')}</div>${can ? lostHTML(r) : ''}
${foot(btn('leave', t('run.leave'), { pri: false }), btn('buy', !g ? t('cats.buy') : t(poor ? 'run.poor' : 'run.buy', { n: R.priceOf(r, g) }), { off: !g || poor || (need && pick.at === undefined) }))}` };
  },
};

/** The choice of a room: the cards of the rooms, who waits at the end of the floor and what is left on it. */
function roomsHTML(r) {
  const last = r.pool.length <= 3;
  const room = (x, i) => `<button class="rn-room ${x.k}${x.k === 'elite' && !last ? ' wide' : ''}" data-act="enter" data-i="${i}" style="--i:${i}">${x.foe ? foeSign(x.foe.id) : ROOMS[x.k]}
<span class="rn-k">${t('run.room.' + x.k)}</span>${x.foe ? `<b>${t('enemy.' + x.foe.id + '.short')}</b>${powerHTML(R.foePower(x.foe, byId))}` : ''}<small>${t('run.gives.' + x.k)}</small></button>`;
  const left = Object.keys(RUN.pool).map(k => [k, r.pool.filter(x => x === k).length]).filter(([, n]) => n);
  const powers = R.powersOf(r, r.boss);
  return `${head(t('run.roomsTitle'), t(last ? 'run.roomsLast' : 'run.roomsBack'))}<div class="rn-rooms">${r.rooms.map(room).join('')}</div>
<button class="bt boss rn-boss" data-act="boss"><span class="bt-in">${foeSign(r.boss.id)}</span><span class="bt-up"><span class="bt-t"><small>${t('run.bossWaits')}</small><b>${enemyName(r.boss.id)}</b></span><span class="rn-pw">${powers.map(id => symbol(id, 2.3)).join('')}</span></span></button>
<div class="rn-left"><span>${t('run.left')}</span>${left.map(([k, n]) => `<i role="img" aria-label="${t('run.room.' + k)}: ${n}" title="${t('run.room.' + k)}">${SMALL[k]}<b>${n}</b></i>`).join('')}</div>`;
}

/** The first screen: what it is, the ascension to play, the records. */
function homeHTML() {
  const rec = runs(), g = { run: rec }, top = R.topAsc(g);
  asc = Math.min(asc ?? top, top);
  const done = rec.beaten.includes(asc), list = R.debuffs(asc);
  return `<div class="rn-top"><button class="icon" data-act="close" aria-label="${t('common.close')}">${X}</button><span class="rn-t"></span><span class="rn-sp"></span></div>
<div class="rn-main home${shown === 'home' ? '' : ' in'}"><span class="rn-hero">${SIGN}</span><h2>${t('run.name')}</h2><p>${t('run.intro')}</p><p>${t('run.lives')}</p><p>${t('run.intro2')}</p>
<div class="rn-asc" role="group" aria-label="${t('run.pickLevel')}">${[0, ...RUN.debuffs.map((_, i) => i + 1)].map(i => `<button class="${i === asc ? 'on' : ''}" data-act="asc" data-i="${i}" aria-pressed="${i === asc}" aria-label="${t('run.level', { n: i + 1 })}"${i > top ? ' disabled' : ''}>${i > top ? LOCK : i + 1}${rec.beaten.includes(i) ? `<i>${TICK}</i>` : ''}</button>`).join('')}</div>
<div class="soft rn-rules"><b>${t('run.level', { n: asc + 1 })}</b>${list.length ? `<ul>${list.map(d => `<li>${t('run.debuff.' + d)}</li>`).join('')}</ul>` : `<p>${t('run.normal')}</p>`}<p class="${done ? 'ok' : 'win'}">${done ? t('run.beaten') : t('run.prize', { n: RUN.packs })}</p></div>
${rec.tries ? `<p class="rn-rec">${t('run.record', { wins: rec.wins, tries: rec.tries })}</p>` : ''}${foot(btn('go', t('run.go')))}</div>`;
}

/** The last screen: how it ended, what you had. */
function overHTML({ r, packs, next }) {
  const won = r.end === 'won', name = `<b>${enemyName(r.by)}</b>`, max = RUN.floors.length;
  return `<div class="rn-main over${shown === 'over' ? '' : ' in'} ${won ? 'won' : 'lost'}"><span class="rn-hero">${foeSign(r.by)}</span><h2>${t(won ? 'run.end.won' : 'run.end.lost')}</h2>
<p>${t(won ? 'run.end.wonText' : 'run.end.lostText', { name, n: r.floor + 1, max })}</p>
${packs ? `<div class="rn-pack">${heldPackHTML()}<b>${t('end.reward', { n: packs })}</b></div>` : ''}${next ? `<p class="rn-next">${t('run.end.next', { n: r.asc + 2 })}</p>` : ''}
<p class="rn-rec">${t('run.level', { n: r.asc + 1 })} · ${t('run.end.fights', { n: r.won })} · ${t('end.turns', { n: r.turns })}</p>
${deckHTML(r)}${catsHTML(r)}${foot(btn('close', t('common.close'), { pri: false }), btn('home', t('run.end.again')))}</div>`;
}

export function render() {
  if (!$('runDlg').open) return;
  const r = now(), box = $('run');
  let key, html;
  if (over) { key = 'over'; html = overHTML(over); }
  else if (!r) { key = 'home'; html = homeHTML(); }
  else {
    const s = r.todo[0], k = s?.k || 'rooms', made = s ? SCREENS[k](r, s) : { body: roomsHTML(r) };
    key = [k, r.floor, r.n, r.todo.length, r.won].join();
    html = `<div class="rn-top"><button class="icon" data-act="close" aria-label="${t('common.close')}">${X}</button><span class="rn-t">${t('run.floor', { n: r.floor + 1, max: RUN.floors.length })}${r.asc ? `<small>${t('run.level', { n: r.asc + 1 })}</small>` : ''}</span><span class="rn-sp"><span class="rn-hp${r.hurt ? ' lost' : ''}" role="img" aria-label="${t(r.hurt ? 'run.noLife' : 'run.life')}">${HEART}</span><span role="img" aria-label="${t('run.coins', { n: r.coins })}">${coinHTML(r.coins)}</span></span></div>
<div class="rn-main ${k}${key === shown ? '' : ' in'}">${made.body}</div>${made.bare ? '' : deckHTML(r, made.can) + catsHTML(r)}`;
  }
  // Chosen something: the same screen again, where it was.
  const y = key === shown ? box.querySelector('.rn-main')?.scrollTop : 0;
  box.innerHTML = html;
  if (y) box.querySelector('.rn-main').scrollTop = y;
  shown = key;
  fitBanners(box);
  holdPacks(box);
}

/* ---- to read ---- */
/** From the top: the dialog gives the focus to its first button, which may be down there. */
const openSee = () => { $('runSeeDlg').showModal(); $('runSeeDlg').scrollTop = 0; };
/** All you have: the cards, larger, and the catalysts, the rarest first. */
function seeAll(r) {
  const cats = [...r.cats].sort((a, b) => rarityOf(b) - rarityOf(a));
  $('runSee').innerHTML = `<div class="grab"></div><h3>${t('run.deck')}</h3><div class="rn-five">${r.deck.map(d => `<span class="rn-card">${cardHTML(R.cardOf(d, byId), { mode: 'flat' })}</span>`).join('')}</div>
${cats.length ? `<ul class="cb-set">${cats.map(id => banner(id, { r })).join('')}</ul>` : `<p class="rn-none">${t('run.noCats')}</p>`}
${over ? '' : `<button class="btn ghost" data-act="giveUp">${t('run.giveUp')}</button>`}<button class="btn pri ghost" data-act="shut">${t('common.close')}</button>`;
  openSee();
  fitBanners($('runSee'));
}
/** The boss at the end of the floor, and its powers. */
function seeBoss(r) {
  const power = R.foePower(r.boss, byId);
  $('runSee').innerHTML = `<div class="grab"></div><div class="rn-foe boss"><span class="rn-sign">${foeSign(r.boss.id)}</span><div class="pre-step">${t('run.room.boss')}</div><h2>${enemyName(r.boss.id)}</h2><p>${t('enemy.' + r.boss.id + '.family')}</p>
<div class="rn-row">${powerHTML(power, { big: true, label: t('pre.foePower', { n: power }) })}</div>${listHTML(R.powersOf(r, r.boss), true)}</div><button class="btn pri ghost" data-act="shut">${t('common.close')}</button>`;
  openSee();
  fitBanners($('runSee'));
}

/* ---- what is done ---- */
/** After a change of the run: saved, and the next screen. */
function done() { pick = {}; saveRun(); render(); }

function finish(r) {
  const before = runs().beaten.length, packs = closeRun(r);
  over = { r, packs, next: runs().beaten.length > before && r.asc < RUN.debuffs.length };
}

function battle(r) {
  const b = R.battleOf(r, byId), shownCats = l => l.filter(id => !onlyRun(id));
  fight.start({
    run: { cards: b.cards, seed: b.seed, own: b.own, end(won, turns) {
      const out = R.endBattle(r, won, turns, catalog);
      if (won && b.enemy.kind === 'boss') bossBeaten(b.enemy.id);
      pick = {};
      if (r.end) finish(r); else saveRun();
      return { ...out, coin: out.saved === 'vita' ? symbol('vita') : out.saved ? HEART : COIN, heart: HEART };
    } },
    enemy: { ...b.enemy, cats: shownCats(b.enemy.cats) }, deck: b.deck, cats: shownCats(b.cats), onClose: render,
  });
}

const ACTS = {
  close: () => $('runDlg').close(),
  home() { over = null; asc = null; render(); },
  asc(r, el) { asc = +el.dataset.i; render(); },
  go() { startRun(asc, catalog); pick = {}; buzz(20); render(); },
  begin(r) { R.begin(r, catalog); done(); },
  enter(r, el) { if (R.enter(r, +el.dataset.i, catalog)) { buzz(12); done(); } },
  boss: r => seeBoss(r),
  see: r => seeAll(r),
  fight: r => battle(r),
  offer(r, el) { const i = +el.dataset.i; pick = pick.i === i && r.todo[0].k !== 'cat' ? {} : { i }; buzz(8); render(); },
  at(r, el) { const at = +el.dataset.at; pick = { ...pick, at: pick.at === at ? undefined : at, stat: undefined }; buzz(8); render(); },
  stat(r, el) { pick.stat = pick.stat === el.dataset.k ? undefined : el.dataset.k; buzz(8); render(); },
  skip(r) { if (R.takeCard(r, null, null, catalog)) done(); },
  swap(r) { if (pick.at !== undefined && R.takeCard(r, pick.i, pick.at, catalog)) { buzz([20, 40, 30]); done(); } },
  take(r) { if (R.takeCat(r, pick.i, catalog)) { buzz([20, 40, 30]); done(); } },
  raise(r) { if (R.raise(r, pick.at, pick.stat, byId, catalog)) { buzz([30, 50, 60]); done(); } },
  heal(r) { if (R.heal(r, byId, catalog)) { buzz([30, 50, 60]); done(); } },
  on(r) { if (R.raise(r, null, null, byId, catalog)) done(); },
  buy(r) { if (R.buy(r, pick.i, pick.at ?? null)) { buzz([20, 40, 30]); done(); } },
  leave(r) { R.leave(r, catalog); done(); },
};

/** Open it, where it was left. */
export function open() {
  const rec = runs();
  if (!rec || !catalog.length) return;
  if (rec.now && !R.sound(rec.now, byId)) { rec.now = null; saveRun(); } // from a backup this version cannot read
  over = null; pick = {}; shown = '';
  $('runDlg').showModal();
  render();
}

export function init(cat, opts) {
  catalog = cat;
  byId = cardIndex(cat);
  onClose = opts.onClose;
  const tap = e => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACTS[el.dataset.act]?.(over?.r || now(), el); };
  $('run').addEventListener('click', tap);
  $('runSee').addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'shut') $('runSeeDlg').close();
    if (act === 'giveUp') $('runUpDlg').showModal();
  });
  $('runUpNo').addEventListener('click', () => $('runUpDlg').close());
  $('runUpYes').addEventListener('click', () => {
    if (!$('runUpDlg').open) return;
    $('runUpDlg').close();
    $('runSeeDlg').close();
    const r = now();
    if (r) closeRun(r);
    pick = {};
    render();
  });
  $('runDlg').addEventListener('cancel', e => { if (e.target !== $('runDlg')) return; e.preventDefault(); $('runDlg').close(); });
  $('runDlg').addEventListener('close', () => { $('run').innerHTML = ''; over = null; shown = ''; onClose(); });
}
