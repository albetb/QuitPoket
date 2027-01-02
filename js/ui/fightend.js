// The end screen of a battle (fight.js): the title, the scoreboard, the prize, the battle unlocked and the buttons. Only its
// HTML: the battle is recorded, and the buttons listened to, in fight.js.
import { esc } from '../util.js';
import { t } from '../i18n.js';
import { packHTML, heldPackHTML, ICONS } from './card.js';
import { svg } from './icons.js';
import { still } from './drag.js';
import { foeArt, foeSign, FRIENDS } from './foes.js';

const RETRY = svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>', 2.6);
const CLOCK = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
const UNLOCK = svg('<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>', 2.4);

function confetti() {
  const colors = ['var(--accent)', '#e0a92a', '#22b26a', '#8b5cf6', '#e5534b'];
  return `<span class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--c:${colors[i % 5]};--d:${(1.8 + Math.random() * 1.4).toFixed(2)}s;--t:${(Math.random() * .8).toFixed(2)}s;--r:${Math.floor(Math.random() * 360)}deg"></i>`).join('')}</span>`;
}

/** The bar of the end: your cards, the other's, and the cards left in the pot as an empty piece, so the whole bar is
 *  every card of the game. The empty piece sits between the two, or on the side of whoever has no cards left. */
function endBar(p, e, pot) {
  const piece = (cls, n) => n ? `<i class="${cls}" style="flex:${n}"></i>` : '';
  const parts = !p ? [['pot', pot], ['p', p], ['e', e]] : !e ? [['p', p], ['e', e], ['pot', pot]] : [['p', p], ['pot', pot], ['e', e]];
  return parts.map(([cls, n]) => piece(cls, n)).join('');
}

/** A panel that slides in from the left, or from the right (cls 'r'), after `d` seconds; art: a drawing cut off in its shape. */
const panel = (cls, d, body, art = '') => `<div class="ec ${cls}" style="--d:${d}s"><span class="ec-s" aria-hidden="true">${art}</span>${body}</div>`;

/** The prize: the pack and three lines; 'taken' when the win gave none (the pack grey, with a check). */
const prizeHTML = (cls, kicker, value, hint = '') => panel('r ep ' + cls, .5, `<div><div class="ep-k">${kicker}</div><div class="ep-v">${value}</div>${hint ? `<div class="ep-s">${hint}</div>` : ''}</div>
<div class="ep-pack">${cls ? `${packHTML()}<span class="ep-ok">${ICONS.owned}</span>` : heldPackHTML(true)}</div>`);

/** Between two phones: no prize; the rematch needs no new QR: both tap it, and the other player starts. */
const pvpEnd = () => ({
  prize: panel('r eu pvp', .5, `<div>${t('pvp.noReward')}</div>`, FRIENDS),
  buttons: `<button class="btn pri end-wide" data-act="again">${t('pvp.again')}</button><p class="end-note small">${t('pvp.againHint')}</p><button class="btn" data-act="back">${t('pvp.exit')}</button>`,
});

/** Against the computer. before: the battle's reward before it was won. */
function cpuEnd(won, packs, before) {
  let prize = '';
  if (packs) prize = prizeHTML('', t('end.prize'), t('end.reward', { n: packs }));
  // No pack: the boss gives one a day (come back tomorrow); the other battles only on the first win, said nowhere.
  else if (won) prize = before === 'done'
    ? prizeHTML('taken', t('end.takenDay'), t('end.taken'), t('end.takenBoss'))
    : prizeHTML('taken', t('end.prize'), t('end.taken'));
  const back = `<button class="btn" data-act="back">${t('end.back')}</button>`;
  const buttons = !won ? `<div class="row">${back}<button class="btn pri" data-act="again">${RETRY}${t('end.again')}</button></div>`
    : packs ? `<div class="row">${back}<button class="btn pri" data-act="open">${ICONS.hex}${t('end.open')}</button></div>`
      : `<button class="btn pri end-wide" data-act="back">${t('end.back')}</button>`;
  return { prize, buttons };
}

/** In a run (ui/run.js): the coins won, and the life back from a boss, or what saved you (the life, or the catalyst Vita in più); then the run goes on. */
function runEnd({ coins, saved, healed, coin, heart }) {
  const prize = saved ? panel('r eu', .5, `<div>${t('run.end.savedText')}<b>${t(saved === 'life' ? 'run.end.hurt' : 'run.end.saved')}</b></div>`, coin)
    : coins ? panel('r eu', .5, `<div>${t('end.prize')}<b>${t('run.end.coins', { n: coins })}</b></div>`, coin) + (healed ? panel('r eu', .7, `<div>${t('run.end.healedText')}<b>${t('run.end.healed')}</b></div>`, heart) : '') : '';
  return { prize, buttons: `<button class="btn pri end-wide" data-act="back">${t('run.end.on')}</button>` };
}

/**
 * The whole screen. over: who won ('p' | 'e' | 'draw'); name: the other's, already escaped; p, e, pot: the cards each side
 * holds and those left in the pot; turns. Between two phones pvp is true; against the computer foe is its id, packs those
 * won, before and unlocked as from fight.js settle(); run: in a run, { coins, saved, healed, coin, heart: the drawings }.
 */
export function endHTML({ over, name, p, e, pot, turns, pvp = false, foe = '', packs = 0, before = '', unlocked = '', run = null }) {
  const won = over === 'p', { prize, buttons } = pvp ? pvpEnd() : run ? runEnd(run) : cpuEnd(won, packs, before);
  const title = t(won ? 'end.win' : over === 'e' ? 'end.lose' : 'end.draw');
  const text = t(won ? 'end.winText' : over === 'e' ? (pvp ? 'pvp.loseText' : 'end.loseText') : 'end.drawText', { name: `<b>${name}</b>` });
  return `<div class="ft-end ${won ? 'win' : 'lose'}"><span class="end-bg" aria-hidden="true"></span>${won && !still() ? confetti() : ''}
<h2 class="end-t">${title}</h2>
<p class="end-p">${text}</p>
${panel(`es${over === 'e' ? ' lost' : ''}${foeArt(foe) && ' boss'}`, .2, `<div class="es-row"><div class="es-side"><b>${p}</b><span>${t('end.you')}</span></div><span class="es-vs">${t('end.vs')}</span><div class="es-side foe"><b>${e}</b><span>${name}</span></div></div>
<div class="es-bar" aria-hidden="true">${endBar(p, e, pot)}</div>
<div class="es-turns">${CLOCK}${t('end.turns', { n: turns })}</div>`, foe && foeSign(foe))}
${prize}
${unlocked ? panel('eu', .8, `<div>${t('end.unlocked')}<b>${esc(unlocked)}</b></div>`, UNLOCK) : ''}
<div class="end-btns" style="--d:${unlocked ? 1.05 : prize ? .8 : .5}s">${buttons}</div></div>`;
}
