// Card markup: front, info back, opening cover, missing silhouette.
import { RARITIES, STATS, STAT_MAX } from '../cards.js';
import { esc } from '../util.js';

const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;

export const ICONS = {
  cancer: svg('<path d="M12 3c-2 0-3.2 1.6-3.2 3.6 0 2.6 3.2 6.6 3.2 6.6s3.2-4 3.2-6.6C15.2 4.6 14 3 12 3z"/><path d="M10.3 11.6 6.5 20.5l3-.8 1.6 2.3 2.4-6"/><path d="M13.7 11.6l3.8 8.9-3-.8-1.6 2.3"/>'),
  lungs: svg('<path d="M12 3v7"/><path d="M12 10c-.8 1.2-2 1.6-3 1.4M12 10c.8 1.2 2 1.6 3 1.4"/><path d="M8.5 6.5C5.5 6.5 3 12 3 16.5c0 2.2 1 3.5 3 3.5 2.2 0 3.5-1.3 3.5-3.5V7.5a1 1 0 0 0-1-1z"/><path d="M15.5 6.5c3 0 5.5 5.5 5.5 10 0 2.2-1 3.5-3 3.5-2.2 0-3.5-1.3-3.5-3.5V7.5a1 1 0 0 1 1-1z"/>'),
  heart: svg('<path d="M12 20.5s-7.5-4.6-9.2-9.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.2 4.5c-1.7 4.8-9.2 9.4-9.2 9.4z"/><path d="M6 12h3l1.5-2.5 2 5 1.5-2.5h4"/>'),
  repro: svg('<circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V22M8.5 18.5h7"/>'),
  addict: svg('<path d="M9.5 14.5l5-5"/><path d="M11 6.5l1.6-1.6a4 4 0 0 1 5.6 5.6L16.6 12"/><path d="M13 17.5l-1.6 1.6a4 4 0 0 1-5.6-5.6L7.4 12"/>'),
  dust: svg('<path d="M12 2.5l1.8 5.2 5.2 1.8-5.2 1.8L12 16.5l-1.8-5.2L5 9.5l5.2-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>', ' fill="currentColor" stroke-width="1"'),
  hex: svg('<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4z"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2.8v6.6M20 16.6l-5.7-3.3M4 16.6l5.7-3.3"/>'),
};

const pad3 = n => String(n).padStart(3, '0');

/** Deterministic pseudo-random generator from a seed. */
function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/**
 * Placeholder molecule drawn from the card id: atoms on a hexagonal lattice, linked in a chain
 * with a few branches. Replaced by the real structure when the substance sheet is ready.
 */
export function molecule(id, color) {
  const r = rng(id + 11);
  const dirs = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];
  const atoms = [[0, 0]], bonds = [];
  const n = 4 + Math.floor(r() * 5);
  const seen = new Set(['0,0']);
  for (let i = 1; i < n * 3 && atoms.length < n; i++) {
    const from = atoms.length > 2 && r() < 0.3 ? Math.floor(r() * atoms.length) : atoms.length - 1;
    const d = dirs[Math.floor(r() * 6)];
    const p = [atoms[from][0] + d[0], atoms[from][1] + d[1]];
    const k = p.map(v => Math.round(v * 10)).join();
    if (seen.has(k)) continue;
    seen.add(k);
    atoms.push(p);
    bonds.push([from, atoms.length - 1, r() < 0.2]);
  }
  const xs = atoms.map(a => a[0]), ys = atoms.map(a => a[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
  const sc = 64 / span, P = a => [50 + (a[0] - cx) * sc, 50 + (a[1] - cy) * sc];
  const sizes = atoms.map(() => 6 + Math.floor(r() * 3) * 2);
  let out = '';
  for (const [a, b, dbl] of bonds) {
    const [x1, y1] = P(atoms[a]), [x2, y2] = P(atoms[b]);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".55"/>`;
    if (dbl) {
      const dx = (y2 - y1), dy = -(x2 - x1), l = Math.hypot(dx, dy) || 1;
      out += `<line x1="${x1 + dx / l * 4}" y1="${y1 + dy / l * 4}" x2="${x2 + dx / l * 4}" y2="${y2 + dy / l * 4}" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".4"/>`;
    }
  }
  atoms.forEach((a, i) => {
    const [x, y] = P(a), s = sizes[i];
    out += `<circle cx="${x}" cy="${y}" r="${s}" fill="${i % 3 ? 'var(--card)' : color}" stroke="${color}" stroke-width="2.5"/>`;
    out += `<circle cx="${x - s * 0.35}" cy="${y - s * 0.35}" r="${s * 0.28}" fill="#fff" opacity=".55"/>`;
  });
  return `<svg viewBox="0 0 100 100" style="color:var(--mute)" aria-hidden="true">${out}</svg>`;
}

const bar = (v, est) => `<b class="sbar${est ? ' est' : ''}" style="--v:${v / STAT_MAX}"></b>`;

function statsRow(c) {
  return STATS.map(st => {
    const v = c.stats[st.id] || 0, est = c.est?.includes(st.id);
    return `<span class="${v ? '' : 'off'}" title="${st.name}: ${v}/${STAT_MAX}${est ? ' (stima)' : ''}">${ICONS[st.id]}${bar(v, est)}</span>`;
  }).join('');
}

export function front(c, total) {
  const R = RARITIES[c.rarity];
  return `<div class="face front"><div class="c-top"><span>${pad3(c.id)} / ${total}</span><span class="c-rar" title="${R.name}">${'<i></i>'.repeat(c.rarity + 1)}</span></div>
<div class="c-art">${molecule(c.id, R.color)}</div>
<div class="c-name">${esc(c.name)}</div><div class="c-formula">${esc(c.formula)}</div>
<div class="c-stats">${statsRow(c)}</div></div>`;
}

const host = u => new URL(u).hostname.replace(/^www\./, '');

export function info(c) {
  const rows = STATS.map(st => {
    const v = c.stats[st.id] || 0, est = c.est?.includes(st.id);
    const why = (c.why?.[st.id] || []).join(' · ') || 'nessuna classificazione';
    return `<li><span>${ICONS[st.id]}${st.name}</span>${bar(v, est)}<em>${v}</em><small>${esc(why)}</small></li>`;
  }).join('');
  const src = (c.sources || []).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(' · ');
  return `<div class="face b info"><h4>${esc(c.full || c.name)}</h4><p>${esc(c.desc)}</p>
<h5>Dove si trova</h5><p>${esc(c.where)}</p>
<h5>Effetti (0–${STAT_MAX})</h5><ul class="slist">${rows}</ul>
${c.est?.length ? '<p class="estnote"><b class="sbar est" style="--v:1"></b> a strisce: valore stimato, mancano dati ufficiali</p>' : ''}
<h5>Fonti</h5><p>${src}</p></div>`;
}

export const cover = () => `<div class="face b cover">${ICONS.hex}</div>`;

/**
 * Full card. mode 'album': front + info back. mode 'deal': cover first, front on flip.
 */
export function cardHTML(c, total, { mode = 'album', tag = 'div', attrs = '' } = {}) {
  const R = RARITIES[c.rarity];
  const faces = mode === 'deal'
    ? front(c, total).replace('face front', 'face b front') + cover().replace('face b cover', 'face cover')
    : front(c, total) + info(c);
  return `<${tag} class="tcard r-${c.rarity}" style="--rc:${R.color}" ${attrs}><div class="in">${faces}</div></${tag}>`;
}

export const missingHTML = (c, canCraft) =>
  `<div class="miss${canCraft ? ' can' : ''}">${ICONS.hex}<b>${pad3(c.id)}</b></div>`;

export const packHTML = (label = '') =>
  `<div class="pack">${ICONS.hex}${label ? `<span class="band">${label}</span>` : ''}</div>`;
