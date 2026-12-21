// Draws a real molecule as a skeletal formula (textbook style) for the card art.
// m = { a: [[element, x, y, charge?]], b: [[i, j, order]], iso? } from data/molecole.json (2D coordinates from
// PubChem, hydrogens removed except in molecules with at most 2 heavy atoms). Carbons are implicit (line vertices),
// other atoms are coloured letters. Bonds take the rarity colour.

// Element colours: CPK convention, brightened to read on both themes.
const EL = { C: '#8a97a8', N: '#4d8dff', O: '#ff5a52', S: '#f2c230', Cl: '#3ccf6e', P: '#ff9a3c' };
const elColor = e => EL[e] || 'currentColor';

export function moleculeSVG(m, color) {
  if (!m) return '';
  if (m.a.length === 1) return single(m.a[0][0], m.iso, color);
  const xs = m.a.map(a => a[1]), ys = m.a.map(a => a[2]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  // PubChem bond length is ~1: fit in the box, but cap the scale so tiny molecules don't get huge bonds
  // (the cap still lets a 3-atom molecule fill the panel instead of floating in it).
  const sc = Math.min(80 / Math.max(maxX - minX, maxY - minY, 0.01), 46);
  const P = a => [50 + (a[1] - (minX + maxX) / 2) * sc, 50 + (a[2] - (minY + maxY) / 2) * sc];
  const pts = m.a.map(P);
  const w = Math.max(1.6, Math.min(3.4, sc * 0.1)); // bond stroke
  const fs = Math.max(8, Math.min(16, sc * 0.42)); // letter size, readable even on big molecules
  const nb = m.a.map(() => []);
  for (const [i, j] of m.b) { nb[i].push(j); nb[j].push(i); }
  // Carbons are implicit, except when charged (⁻C≡O⁺) or with hydrogens drawn (HCN, CH₂O).
  const lettered = m.a.map(([e, , , ch], i) => e !== 'C' || !!ch || nb[i].some(k => m.a[k][0] === 'H'));

  let bonds = '';
  for (const [i, j, o] of m.b) {
    let [x1, y1] = pts[i], [x2, y2] = pts[j];
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    // Stop the line before a letter.
    const gi = lettered[i] ? fs * 0.55 : 0, gj = lettered[j] ? fs * 0.55 : 0;
    x1 += ux * gi; y1 += uy * gi; x2 -= ux * gj; y2 -= uy * gj;
    const line = (ox, oy, sh = 0) =>
      `<line x1="${f(x1 + ox + ux * sh)}" y1="${f(y1 + oy + uy * sh)}" x2="${f(x2 + ox - ux * sh)}" y2="${f(y2 + oy - uy * sh)}"/>`;
    const nx = -uy, ny = ux, d = Math.max(w * 1.6, sc * 0.16);
    if (o === 1) bonds += line(0, 0);
    else if (o === 3) bonds += line(0, 0) + line(nx * d, ny * d) + line(-nx * d, -ny * d);
    else {
      // In a ring (or a chain) the second line goes on the side of the other neighbours, shortened;
      // a terminal double bond (C=O) gets two symmetric lines.
      let side = 0;
      for (const k of [...nb[i], ...nb[j]]) if (k !== i && k !== j) side += Math.sign((pts[k][0] - x1) * nx + (pts[k][1] - y1) * ny);
      const inner = nb[i].length > 1 && nb[j].length > 1 && side;
      bonds += inner
        ? line(0, 0) + line(nx * d * 1.3 * Math.sign(side), ny * d * 1.3 * Math.sign(side), l * 0.14)
        : line(nx * d / 2, ny * d / 2) + line(-nx * d / 2, -ny * d / 2);
    }
  }

  // Letters always sit on top of the bonds: the same letters, drawn thicker, cut the lines out of a mask,
  // so no line (double bonds, wide symbols like Cl) ever crosses or touches a letter.
  let atoms = '', cut = '';
  const halo = f(fs * 0.3);
  const put = (x, y, s, size, c) => {
    atoms += text(x, y, s, size, c);
    cut += text(x, y, s, size, '#000').replace('<text ', `<text stroke="#000" stroke-width="${halo}" stroke-linejoin="round" `);
  };
  m.a.forEach(([e, , , ch], i) => {
    if (!lettered[i]) return;
    const [x, y] = pts[i], c = elColor(e);
    put(x, y, e, fs, c);
    if (ch) {
      // Charge sign up and away from the bonds.
      let vx = 0, vy = 0;
      for (const k of nb[i]) { vx += pts[k][0] - x; vy += pts[k][1] - y; }
      const sx = vx > 0.1 ? -1 : 1;
      put(x + sx * fs * 0.62, y - fs * 0.6, ch > 0 ? '+' : '−', fs * 0.6, c);
    }
  });
  const id = 'mk' + (++uid);
  const mask = cut ? `<mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120"><rect x="-10" y="-10" width="120" height="120" fill="#fff"/>${cut}</mask>` : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${mask}<g style="stroke:${color}" stroke-width="${f(w)}" stroke-linecap="round"${cut ? ` mask="url(#${id})"` : ''}>${bonds}</g>${atoms}</svg>`;
}

/** A pure element (metal, isotope): one big sphere with its symbol and, for isotopes, the mass number. */
function single(e, iso, color) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="32" style="fill:${color}" opacity=".26"/>`
    + `<circle cx="50" cy="50" r="32" fill="none" style="stroke:${color}" stroke-width="3"/>`
    + (iso ? '' : `<circle cx="38" cy="36" r="7" fill="#fff" opacity=".3"/>`)
    + (iso ? `<text x="${e.length > 1 ? 40 : 45}" y="40" font-size="10" font-weight="900" fill="currentColor" text-anchor="end" dominant-baseline="central" font-family="Nunito,system-ui,sans-serif">${iso}</text>` : '')
    + text(50 + (iso ? 6 : 0), 52, e, 26, 'currentColor') + '</svg>';
}

let uid = 0; // unique mask ids: many cards share one page
const f = v => Math.round(v * 10) / 10;
const text = (x, y, s, size, fill) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${f(size)}" font-weight="900" fill="${fill}" text-anchor="middle" dominant-baseline="central" font-family="Nunito,system-ui,sans-serif">${s}</text>`;
