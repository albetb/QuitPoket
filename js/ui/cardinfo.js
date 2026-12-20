// "i" sheet of a card: every statistic with its value and the official classifications behind it, notes, sources.
// Reasons come from tools/build-cards.mjs (card.why); here they only get a readable sentence.
import { RARITIES, STATS, STAT_MAX } from '../cards.js';
import { esc } from '../util.js';
import { t } from '../i18n.js';
import { ICONS, rarityName, statName } from './card.js';

const line = (label, text) => `<b>${label}</b>: ${text}`;

// r is a reason code written by build-cards (card.why): 'FDA', 'IARC 2B', 'CLP 1A', 'CLP Repr 2', ...
function reason(stat, r) {
  let m;
  if (r === 'FDA') return line('FDA', t('why.fda.' + stat));
  if ((m = r.match(/^IARC (\S+)$/))) return line(t('why.iarcLabel', { g: m[1] }), t('why.iarc.' + m[1]));
  if ((m = r.match(/^CLP Repr (\S+)$/))) return line(t('why.reprLabel', { c: m[1] }), t('why.repr.' + m[1]));
  if ((m = r.match(/^CLP (1A|1B)$/))) return line(t('why.carcLabel', { c: m[1] }), t('why.carc.' + m[1]));
  if (r === 'CLP inalazione') return line('CLP', t('why.inhal'));
  if (r === 'lista ridotta FDA') return line(t('why.shortLabel'), t('why.short'));
  if (r === 'stima') return line(t('why.estLabel'), t('why.est'));
  if (r === 'valore fissato') return `<b>${t('why.fixedLabel')}</b> ${t('why.fixed')}`;
  return esc(r);
}

export function infoSheetHTML(c) {
  const R = RARITIES[c.rarity];
  // Only the statistics the substance actually has.
  const stats = STATS.filter(st => c.stats[st.id] > 0).map(st => {
    const v = c.stats[st.id] || 0, est = c.est?.includes(st.id), why = c.why?.[st.id] || [];
    return `<li><div class="st-h">${ICONS[st.id]}<b>${statName(st.id)}</b><span>${t(est ? 'info.valueEst' : 'info.value', { v, max: STAT_MAX })}</span></div>
<b class="sbar${est ? ' est' : ''}" style="--v:${v / STAT_MAX}"></b>
${why.length ? `<ul>${why.map(r => `<li>${reason(st.id, r)}</li>`).join('')}</ul>` : ''}</li>`;
  }).join('');
  return `<h3 class="if-t">${esc(c.full || c.name)}</h3>
<p class="meta">${esc(c.formula)} · CAS ${esc(c.cas || '')} · <span style="color:${R.color}">${rarityName(c.rarity)}</span></p>
${stats ? `<ul class="stinfo">${stats}</ul>` : `<p class="if-p">${t('info.none')}</p>`}
<p class="if-legend">${t('info.legend', { max: STAT_MAX })}${c.est?.length ? ' ' + t('info.legendEst') : ''}</p>
${c.note ? `<h5>${t('info.notes')}</h5><p class="if-p">${esc(c.note)}</p>` : ''}
<h5>${t('info.sources')}</h5><ul class="if-src">${(c.sources || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(t('source.' + s.id))}</a></li>`).join('')}</ul>`;
}
