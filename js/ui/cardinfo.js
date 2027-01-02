// "i" sheet of a card: every statistic with its value and the official classifications behind it, notes, sources.
// Reasons come from tools/build-cards.mjs (card.why); here they only get a readable sentence. A value set by hand
// (card.man) says it is ours, with the reason and a link to where to read it.
import { STATS, STAT_MAX } from '../cards.js';
import { esc } from '../util.js';
import { t } from '../i18n.js';
import { formulaHTML, ICONS, statName } from './card.js';

const line = (label, text) => `<b>${label}</b>: ${text}`;

// r is a reason code written by build-cards (card.why): 'FDA', 'IARC 2B', 'CLP 1A', 'CLP Repr 2', 'potenza 15',
// 'OEHHA resp', ... A value set by hand keeps the official ones and adds 'stima' or 'valore fissato': not listed
// here, byHand() says it all.
function reason(stat, r) {
  let m;
  if (r === 'FDA') return line('FDA', t('why.fda.' + stat));
  if ((m = r.match(/^IARC (\S+)$/))) return line(t('why.iarcLabel', { g: m[1] }), t('why.iarc.' + m[1]));
  if ((m = r.match(/^CLP Repr (\S+)$/))) return line(t('why.reprLabel', { c: m[1] }), t('why.repr.' + m[1]));
  if ((m = r.match(/^CLP (1A|1B)$/))) return line(t('why.carcLabel', { c: m[1] }), t('why.carc.' + m[1]));
  if (r === 'CLP inalazione') return line('CLP', t('why.inhal'));
  if ((m = r.match(/^potenza (\S+)$/))) return line(t('why.potencyLabel', { v: m[1] }), t('why.potency'));
  if ((m = r.match(/^OEHHA (\w+)$/))) return line(t('why.oehhaLabel'), t('why.oehha.' + m[1]));
  return esc(r);
}

const HAND = ['stima', 'valore fissato'];

/** Our reason and its source, for a value (or the potency) set by hand: m is one entry of card.man. */
function byHand(m) {
  const site = new URL(m.url).hostname.replace(/^www\./, '');
  return `<p>${esc(m.why)}</p><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(site)}</a>`;
}

// The potency we estimated ourselves (card.man.potenza, no rule behind it) says so, with its reason right below.
function item(c, stat, r) {
  const own = r.startsWith('potenza ') && c.man?.potenza;
  if (!own) return reason(stat, r);
  return `${line(t('why.potencyEstLabel', { v: r.slice(8) }), t('why.potency'))}<div class="st-man">${byHand(own)}</div>`;
}

export function infoSheetHTML(c) {
  // Only the statistics the substance actually has, and those we lowered to zero by hand.
  const stats = STATS.filter(st => c.stats[st.id] > 0 || c.man?.[st.id]).map(st => {
    const v = c.stats[st.id] || 0, est = c.est?.includes(st.id), man = c.man?.[st.id];
    const why = (c.why?.[st.id] || []).filter(r => !HAND.includes(r));
    return `<li><div class="st-h">${ICONS[st.id]}<b>${statName(st.id)}</b><span>${t(est ? 'info.valueEst' : 'info.value', { v, max: STAT_MAX })}</span></div>
<b class="sbar v${v}${est ? ' est' : ''}" style="--v:${v / STAT_MAX}"></b>
${why.length ? `<ul>${why.map(r => `<li>${item(c, st.id, r)}</li>`).join('')}</ul>` : ''}${man ? `<div class="st-man">
${why.length ? '' : `<p class="st-none">${t('why.none.' + st.id)}</p>`}<p class="st-vs">${t('info.byHand')}</p>${byHand(man)}</div>` : ''}</li>`;
  }).join('');
  return `<h3 class="if-t">${esc(c.full || c.name)}</h3>
<p class="meta">${formulaHTML(c.formula)} · CAS ${esc(c.cas || '')}</p>
${stats ? `<ul class="stinfo">${stats}</ul>` : `<p class="if-p">${t('info.none')}</p>`}
<p class="if-legend">${t('info.legend', { max: STAT_MAX })}${c.est?.length ? ' ' + t('info.legendEst') : ''}${c.man ? ' ' + t('info.legendMan') : ''}</p>
${c.note ? `<h5>${t('info.notes')}</h5><p class="if-p">${esc(c.note)}</p>` : ''}
<h5>${t('info.sources')}</h5><ul class="if-src">${(c.sources || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(t('source.' + s.id))}</a></li>`).join('')}</ul>`;
}
