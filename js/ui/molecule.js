// Draws a real molecule as a skeletal formula (textbook style) for the card art.
// m = { a: [[element, x, y, charge?]], b: [[i, j, order]], iso? } from data/molecole.json (2D coordinates from
// PubChem, hydrogens removed except in molecules with at most 2 heavy atoms). Carbons are implicit (line vertices),
// other atoms are coloured letters with their hydrogens (OH, NH₂, NH). Bonds take the rarity colour.

// Element colours: CPK convention, brightened to read on both themes.
const EL = { C: '#8a97a8', N: '#4d8dff', O: '#ff5a52', S: '#f2c230', Cl: '#3ccf6e', P: '#ff9a3c' };
const elColor = e => EL[e] || 'currentColor';
// Usual valence, for the hydrogens PubChem leaves out on the lettered atoms (a charge adds one: N⁺ 4, O⁻ 1).
const VAL = { N: 3, O: 2, S: 2, P: 3, Cl: 1 };
// Approximate widths of the letters in Nunito 900, in em: enough to place the H beside its atom.
const EM = { H: 0.74, O: 0.8, N: 0.76, S: 0.62, P: 0.66, C: 0.68, Cl: 1.08 };
const em = s => EM[s] ?? 0.62;

const BOX = 92;  // the drawing, letters included, fits this square of the 100 viewBox
const SMAX = 46; // longest bond: tiny molecules don't get huge bonds
const fontOf = sc => Math.max(8, Math.min(16, sc * 0.42)); // letter size, readable even on big molecules
const strokeOf = sc => Math.max(1.6, Math.min(3.4, sc * 0.1));
// The whole drawing 3% smaller (lines and letters alike, still sharp: it is a vector), around its centre (50, 48.5):
// a wider viewBox, so the fit above is unchanged. The atoms' tiles (single) keep the 100 viewBox.
const SHRINK = 0.97, VIEW = [50 - 50 / SHRINK, 48.5 - 48.5 / SHRINK, 100 / SHRINK, 100 / SHRINK].map(v => +v.toFixed(3)).join(' ');

// The drawing depends only on the molecule and the colour, and a card always gives the same one: kept, so building
// the collection's grid (111 molecules) does not draw them all again at every opening.
const drawn = new WeakMap(); // molecule -> Map(colour -> svg)

export function moleculeSVG(m, color) {
  if (!m) return '';
  let byColor = drawn.get(m);
  if (!byColor) drawn.set(m, byColor = new Map());
  let out = byColor.get(color);
  if (out === undefined) byColor.set(color, out = drawMolecule(m, color));
  return out;
}

function drawMolecule(m, color) {
  if (m.a.length === 1) return single(m.a[0][0], m.iso, color);
  const nb = m.a.map(() => []), ord = m.a.map(() => 0);
  for (const [i, j, o] of m.b) { nb[i].push(j); nb[j].push(i); ord[i] += o; ord[j] += o; }
  // Carbons are implicit, except when charged (⁻C≡O⁺) or with hydrogens drawn (HCN, CH₂O).
  const lettered = m.a.map(([e, , , ch], i) => e !== 'C' || !!ch || nb[i].some(k => m.a[k][0] === 'H'));
  // Hydrogens on the lettered atoms, from the valence (none where PubChem drew them: NH₃, N₂H₄).
  const hs = m.a.map(([e, , , ch = 0], i) => e in VAL ? Math.max(0, VAL[e] + ch - ord[i]) : 0);

  // As big as it fits: the panel is square, so turning the drawing (in steps of 30°, which keep the rings
  // upright as in books) makes long molecules bigger. A turn is kept only if it gains at least 10%.
  // The search is the costly part and depends only on the molecule: done once, kept for the next renders.
  let best = fitted.get(m);
  if (!best) {
    for (let k = 0; k < 6; k++) {
      const r = k * Math.PI / 6, c = Math.cos(r), s = Math.sin(r);
      const L = fit(m, m.a.map(a => [a[1] * c - a[2] * s, a[1] * s + a[2] * c]), nb, lettered, hs);
      if (!best || L.sc > best.sc * 1.1) best = L;
    }
    fitted.set(m, best);
  }
  return draw(m, best, nb, lettered, hs, color);
}
const fitted = new WeakMap();

/** The largest bond scale whose drawing, letters included, fits the box (letters grow with it, up to a cap). */
function fit(m, raw, nb, lettered, hs) {
  const xs = raw.map(p => p[0]), ys = raw.map(p => p[1]);
  const ext = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.01);
  const span = sc => {
    const pts = raw.map(p => [p[0] * sc, p[1] * sc]), fs = fontOf(sc);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = ([a, b, c = a, d = b]) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
    pts.forEach(add);
    m.a.forEach((a, i) => { if (lettered[i]) label(a, i, pts, nb, hs, fs).boxes.forEach(add); });
    return { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  };
  // From the old fit (80 units, letters left out) it grows as long as everything fits; it shrinks below it
  // only as much as the hydrogens need not to be cut by the panel's edge (H₂N– on a tiny molecule).
  const fits = sc => { const b = span(sc); return Math.max(b.w, b.h) <= BOX; };
  let lo = Math.min(80 / ext, SMAX), hi = SMAX;
  if (!fits(lo)) { hi = lo; lo = hi / 2; }
  for (let it = 0; it < 12; it++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid; else hi = mid;
  }
  const b = span(lo);
  // A little above the centre: the formula sits in the panel's bottom right corner, just under the box.
  return { sc: lo, raw, ox: 50 - b.cx, oy: 48.5 - b.cy };
}

/** An atom's letters: the element centred on the atom, its hydrogens on the free side, its charge sign. */
function label([e, , , ch], i, pts, nb, hs, fs) {
  const [x, y] = pts[i];
  let vx = 0, vy = 0;
  for (const k of nb[i]) { vx += pts[k][0] - x; vy += pts[k][1] - y; }
  const n = nb[i].length, h = hs[i], c = elColor(e), ew = em(e) * fs;
  const parts = [{ s: e, x, y, size: fs, w: ew }];
  // H beside the letter, away from the bonds: on the right unless the bond comes from the right (HO–);
  // inside a chain or ring, opposite the neighbours (an NH in a ring has its H outside).
  let side = 'r';
  if (n === 1) side = vx > 0.25 * Math.hypot(vx, vy) ? 'l' : 'r';
  else if (n > 1) side = Math.abs(vy) > Math.abs(vx) ? (vy > 0 ? 'u' : 'd') : (vx > 0 ? 'l' : 'r');
  if (h) {
    const hw = em('H') * fs, sub = h > 1 ? String(h) : '', sw = sub ? em(sub) * fs * 0.62 : 0;
    const hx = side === 'r' ? x + (ew + hw) / 2 - fs * 0.04 : side === 'l' ? x - (ew + hw) / 2 - sw + fs * 0.04 : x;
    const hy = side === 'u' ? y - fs * 0.98 : side === 'd' ? y + fs * 0.98 : y;
    parts.push({ s: 'H', x: hx, y: hy, size: fs, w: hw });
    if (sub) parts.push({ s: sub, x: hx + (hw + sw) / 2 - fs * 0.02, y: hy + fs * 0.3, size: fs * 0.62, w: sw });
  }
  if (ch) {
    // Charge sign up and away from the bonds, and from the H.
    let sx = vx > 0.1 ? -1 : 1;
    if (h && side === 'r') sx = -1;
    if (h && side === 'l') sx = 1;
    parts.push({ s: ch > 0 ? '+' : '−', x: x + sx * fs * 0.62, y: y - fs * 0.6, size: fs * 0.6, w: fs * 0.36 });
  }
  const boxes = parts.map(p => [p.x - p.w / 2, p.y - p.size * 0.5, p.x + p.w / 2, p.y + p.size * 0.5]);
  return { parts, boxes, c };
}

function draw(m, L, nb, lettered, hs, color) {
  const { sc } = L, fs = fontOf(sc), w = strokeOf(sc);
  const pts = L.raw.map(p => [p[0] * sc + L.ox, p[1] * sc + L.oy]);

  // Letters always sit clear of the bonds: every line is cut where it enters the box of a letter (widened by the
  // line's half width and a margin), so no line (double bonds, wide symbols like Cl) crosses or touches a letter.
  // Cut here once, in numbers, instead of with an SVG mask: a mask is an offscreen layer to paint on every card.
  let atoms = '';
  const keep = [], tight = []; // tight: with the line's half width alone as a margin, for a bond that would have no room (below)
  const pad = w / 2 + fs * 0.12;
  m.a.forEach((a, i) => {
    if (!lettered[i]) return;
    const lb = label(a, i, pts, nb, hs, fs);
    for (const p of lb.parts) {
      atoms += text(p.x, p.y, p.s, p.size, lb.c);
      for (const [list, by] of [[keep, pad], [tight, w / 2]]) list.push([p.x - p.w / 2 - by, p.y - p.size * 0.4 - by, p.x + p.w / 2 + by, p.y + p.size * 0.4 + by]);
    }
  });

  let bonds = '';
  for (const [i, j, o] of m.b) {
    let [x1, y1] = pts[i], [x2, y2] = pts[j];
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    // Stop the line before a letter.
    const gi = lettered[i] ? fs * 0.55 : 0, gj = lettered[j] ? fs * 0.55 : 0;
    x1 += ux * gi; y1 += uy * gi; x2 -= ux * gj; y2 -= uy * gj;
    // sh shortens the line at both ends, except at a letter: there both lines of a double bond already stop at
    // the same distance from it (an aldehyde's inner line would look like a loose dash beside the O).
    // ti, tj move the ends along the bond (positive: inwards), on top of sh.
    const line = (ox, oy, sh = 0, ti = 0, tj = 0) => {
      const si = (lettered[i] ? 0 : sh) + ti, sj = (lettered[j] ? 0 : sh) + tj;
      const ends = [x1 + ox + ux * si, y1 + oy + uy * si, x2 + ox - ux * sj, y2 + oy - uy * sj];
      // Two letters close together in a large molecule (the N=O of NNK): nearer to them rather than no bond at all, which left the O on its own.
      return cut(...ends, keep, w * 1.5) || cut(...ends, tight, w * 0.5);
    };
    const nx = -uy, ny = ux, d = Math.max(w * 1.6, sc * 0.16);
    if (o === 1) bonds += line(0, 0);
    else if (o === 3) bonds += line(0, 0) + line(nx * d, ny * d) + line(-nx * d, -ny * d);
    else {
      // Between two atoms with other bonds the second line goes on one side, shortened: in a ring towards the
      // ring's centre (also on a bond shared by two rings, or with substituents outside); in a chain on the side
      // of the other neighbours, and when they are on opposite sides (trans, CH₃–CH=CH–CHO) on the side of the
      // first atom's. So does a terminal double bond on a bare carbon with one other bond (R–CH=CH₂, R–CHO).
      // Two symmetric lines there would meet the other bonds between them, with a notch. On a carbon with two
      // other bonds (a ketone's C=O, a branched C=CH₂) the two symmetric lines stay, as in books.
      const proj = k => Math.sign((pts[k][0] - x1) * nx + (pts[k][1] - y1) * ny);
      const ring = ringOf(i, j, nb);
      let side = 0;
      if (ring) side = Math.sign(ring.reduce((s, k) => s + (pts[k][0] - x1) * nx + (pts[k][1] - y1) * ny, 0));
      else {
        for (const k of [...nb[i], ...nb[j]]) if (k !== i && k !== j) side += proj(k);
        if (!side) for (const k of nb[i]) if (k !== j) side += proj(k);
      }
      const bend = (a, b) => !lettered[a] && nb[a].length === 2 && nb[b].length === 1;
      const inner = ((nb[i].length > 1 && nb[j].length > 1) || bend(i, j) || bend(j, i)) && side;
      // The two symmetric lines, at a bare carbon with two other bonds (a ketone's C=O), end where each meets the
      // bond on its side, as in books: ending both at the carbon left a notch between them and two round bumps.
      // meet(a, b, s): how far along a→b the line offset by s·d/2 crosses the axis of a's other bond on side s.
      const meet = (a, b, s) => {
        if (lettered[a] || nb[a].length !== 3) return 0;
        const [ax, ay] = pts[a], vx = (pts[b][0] - ax) / l, vy = (pts[b][1] - ay) / l, ox = s * nx * d / 2, oy = s * ny * d / 2;
        for (const k of nb[a]) {
          if (k === b) continue;
          const kx = pts[k][0] - ax, ky = pts[k][1] - ay;
          if (Math.sign(kx * nx + ky * ny) !== s) continue;
          const den = vx * ky - vy * kx; // t·v − r·k = −o, solved for t
          if (Math.abs(den) < 1e-6) return 0;
          const t = (-ox * ky + oy * kx) / den;
          return Math.abs(t) < l * 0.4 ? t : 0;
        }
        return 0;
      };
      bonds += inner
        ? line(0, 0) + line(nx * d * 1.3 * Math.sign(side), ny * d * 1.3 * Math.sign(side), l * 0.14)
        : line(nx * d / 2, ny * d / 2, 0, meet(i, j, 1), meet(j, i, 1)) + line(-nx * d / 2, -ny * d / 2, 0, meet(i, j, -1), meet(j, i, -1));
    }
  }
  // All the bonds are one path (a subpath for each line): the same drawing as a <line> each (opaque stroke, round
  // caps at every subpath's ends), with one element instead of dozens, on every card of a grid.
  return `<svg viewBox="${VIEW}" aria-hidden="true">${bonds ? `<path d="${bonds}" style="stroke:${color}" stroke-width="${f(w)}" stroke-linecap="round"/>` : ''}${atoms}</svg>`;
}

/** The atoms of the smallest ring (up to 8 atoms) through the bond i–j, or null if the bond is not in a ring:
 *  the shortest path from i to j that does not take the bond itself (breadth-first). */
function ringOf(i, j, nb) {
  const prev = new Map([[i, -1]]);
  let level = [i];
  for (let depth = 1; depth < 8 && level.length; depth++) {
    const next = [];
    for (const a of level) for (const b of nb[a]) {
      if (prev.has(b) || (a === i && b === j)) continue;
      prev.set(b, a);
      if (b === j) { const ring = []; for (let k = j; k !== -1; k = prev.get(k)) ring.push(k); return ring; }
      next.push(b);
    }
    level = next;
  }
  return null;
}

/** The segment (x1,y1)-(x2,y2) as subpaths (M…L…), without the parts inside the boxes (each box cuts out an interval);
 *  pieces shorter than min are dropped (a scrap between two letters, like N and its +, would look like a dot). */
function cut(x1, y1, x2, y2, boxes, min) {
  const dx = x2 - x1, dy = y2 - y1;
  let parts = [[0, 1]];
  for (const [bx0, by0, bx1, by1] of boxes) {
    // Liang-Barsky: the interval [t0, t1] of the segment inside the box.
    let t0 = 0, t1 = 1;
    for (const [p, q] of [[-dx, x1 - bx0], [dx, bx1 - x1], [-dy, y1 - by0], [dy, by1 - y1]]) {
      if (p === 0) { if (q < 0) { t0 = 1; t1 = 0; } continue; }
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
    }
    if (t0 >= t1) continue;
    parts = parts.flatMap(([a, b]) => [[a, Math.min(b, t0)], [Math.max(a, t1), b]].filter(([u, v]) => v - u > 1e-3));
  }
  const len = Math.hypot(dx, dy);
  return parts.filter(([a, b]) => (b - a) * len > min).map(([a, b]) =>
    `M${f(x1 + dx * a)} ${f(y1 + dy * a)}L${f(x1 + dx * b)} ${f(y1 + dy * b)}`).join('');
}

// Atomic numbers of the pure elements of the catalogue.
const Z = { As: 33, Be: 4, Cd: 48, Cr: 24, Co: 27, Pb: 82, Hg: 80, Ni: 28, Po: 84, Se: 34, U: 92 };
// Widths of the symbol letters in Nunito 900, in em, to set the isotope numbers beside the symbol.
const SYM = { U: 0.74, P: 0.66, o: 0.6 };

/** A pure element (metal, isotope): a tile of the periodic table, opaque over the panel's hexagons, with the
 *  symbol and the atomic number in the corner. An isotope uses the nuclear notation instead (²³⁵₉₂U): mass
 *  number up, in full ink, atomic number down, fainter, both right-aligned in a column kept apart from the symbol. */
function single(e, iso, color) {
  const z = String(Z[e] ?? ''), FS = 30, NS = 11, cy = 53;
  let body;
  if (!iso) body = num(24, 27, z, 'start', 0.7) + text(50, cy + 1, e, FS, 'currentColor');
  else {
    const sw = [...e].reduce((a, ch) => a + (SYM[ch] ?? 0.7), 0) * FS;
    const col = Math.max(String(iso).length, z.length) * 0.6 * NS, gap = 2.6, xr = 50 - (col + gap + sw) / 2 + col;
    body = num(xr, cy - 9.6, iso, 'end', 1) + num(xr, cy + 9.4, z, 'end', 0.6) + text(xr + gap + sw / 2, cy + 1, e, FS, 'currentColor');
  }
  const r = 'x="15" y="15" width="70" height="70" rx="13"';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect ${r} style="fill:var(--card)"/>`
    + `<rect ${r} fill="url(#art-tile)"/><rect ${r} style="fill:${color};stroke:${color}" fill-opacity=".16" stroke-width="3"/>`
    + body + '</svg>';
}
const num = (x, y, s, anchor, op) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="11" font-weight="900" fill="currentColor"${op < 1 ? ` opacity="${op}"` : ''} text-anchor="${anchor}" dominant-baseline="central" font-family="Nunito,system-ui,sans-serif">${s}</text>`;

const f = v => Math.round(v * 10) / 10;
const text = (x, y, s, size, fill) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${f(size)}" font-weight="900" fill="${fill}" text-anchor="middle" dominant-baseline="central" font-family="Nunito,system-ui,sans-serif">${s}</text>`;
