// "i" sheet of a card: every statistic with its value and the official classifications behind it, notes, sources.
// Reasons come from tools/build-cards.mjs (card.why); here they only get a readable sentence.
import { RARITIES, STATS, STAT_MAX } from '../cards.js';
import { esc } from '../util.js';
import { ICONS } from './card.js';

const FDA = {
  cancer: 'cancerogeno',
  lungs: 'tossico per le vie respiratorie',
  heart: 'tossico per cuore e vasi',
  repro: 'tossico per la riproduzione o lo sviluppo',
  addict: 'crea dipendenza',
};
const IARC = { '1': 'cancerogeno per l’uomo', '2A': 'probabilmente cancerogeno', '2B': 'possibilmente cancerogeno', '3': 'non classificabile' };
const CLP = { '1A': 'accertato', '1B': 'presunto', '2': 'sospetto' };

function reason(stat, r) {
  let m;
  if (r === 'FDA') return `<b>FDA</b>: ${FDA[stat]}`;
  if ((m = r.match(/^IARC (\S+)$/))) return `<b>IARC gruppo ${m[1]}</b>: ${IARC[m[1]] || ''}`;
  if ((m = r.match(/^CLP Repr (\S+)$/))) return `<b>CLP Repr. ${m[1]}</b>: tossico per la riproduzione ${CLP[m[1]] || ''}`;
  if ((m = r.match(/^CLP (1A|1B)$/))) return `<b>CLP Carc. ${m[1]}</b>: cancerogeno ${CLP[m[1]]}`;
  if (r === 'CLP inalazione') return '<b>CLP</b>: tossico se inalato';
  if (r === 'lista ridotta FDA') return '<b>Lista ridotta FDA</b>: tra le sostanze che i produttori devono misurare';
  if (r === 'stima') return '<b>Stima</b>: le fonti ufficiali non bastano, valore stimato da noi';
  if (r === 'valore fissato') return '<b>Valore fissato</b> a mano, oltre le regole';
  return esc(r);
}

export function infoSheetHTML(c) {
  const R = RARITIES[c.rarity];
  // Only the statistics the substance actually has.
  const stats = STATS.filter(st => c.stats[st.id] > 0).map(st => {
    const v = c.stats[st.id] || 0, est = c.est?.includes(st.id), why = c.why?.[st.id] || [];
    return `<li><div class="st-h">${ICONS[st.id]}<b>${st.name}</b><span>${est ? 'stima · ' : ''}${v}/${STAT_MAX}</span></div>
<b class="sbar${est ? ' est' : ''}" style="--v:${v / STAT_MAX}"></b>
${why.length ? `<ul>${why.map(r => `<li>${reason(st.id, r)}</li>`).join('')}</ul>` : ''}</li>`;
  }).join('');
  return `<h3 class="if-t">${esc(c.full || c.name)}</h3>
<p class="meta">${esc(c.formula)} · CAS ${esc(c.cas || '')} · <span style="color:${R.color}">${R.name}</span></p>
${stats ? `<ul class="stinfo">${stats}</ul>` : '<p class="if-p">Nessuna classificazione ufficiale per questa sostanza.</p>'}
<p class="if-legend">Ogni statistica va da 0 a ${STAT_MAX} e si basa su classificazioni ufficiali.${c.est?.length ? ' Barra a strisce: valore stimato.' : ''}</p>
${c.note ? `<h5>Note</h5><p class="if-p">${esc(c.note)}</p>` : ''}
<h5>Fonti</h5><ul class="if-src">${(c.sources || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul>`;
}
