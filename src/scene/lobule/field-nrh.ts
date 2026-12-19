// The wide field's nodules (docs/approved/nrh-field.md): rounded nodules round the tracts that keep a venule, and between them one band, dark and compressed (NRH) or blue collagen (septa).
// The same nodules and the same band at every `septa`, so NRH and cirrhosis differ only in what the band is made of. A fixed seed; pure: no page, no GPU object.
import { lookColours, type RGB } from './lz-colours.ts';
import { hnePalette, retPalette, triPalette, RET_HEX, type StainKind } from './trichrome.ts';
import type { LookId } from '../../looks/looks.ts';

/** The colours the field is painted in (0..1 each), one set per look and stain (field-tile.ts nrhPaint). */
export interface NrhPaint {
  cellPale: RGB; cellDark: RGB; gap: RGB; line: RGB; lineA: number; nucleus: RGB; collagen: RGB; cv: RGB; pv: RGB; art: RGB; duct: RGB; dark: boolean;
  /** Reticulin: the black lattice, laid along every plate's edge and crowded where the plates are. */
  silver: boolean;
  /** Gross: a cut liver's surface, not a section: domed nodules, no cell plates, a deep groove (NRH) or a pale fibrous band (scar) between them. */
  gross?: boolean;
}
/** The `nrh` at which the lesion is drawn whole: the engine's drawing upper end (PSVD.nrh 0.8, hales/portal/scenario.js), so the presets read at full strength. */
const NRH_FULL = 0.8;
/** The band between two nodules, in lobule radii: the same at every `septa`, so the nodules never move when the band changes its tissue. */
export const BAND_W = 0.17;
const S3 = Math.sqrt(3), TAU = Math.PI * 2;
const hash = (i: number, j: number, k = 0): number => { let q = (i * 374761393 + j * 668265263 + k * 2147483647) >>> 0; q = ((q ^ (q >>> 13)) * 1274126177) >>> 0; return (q >>> 8) / 16777216; };
const css = (c: RGB, a = 1): string => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
type Pt = readonly [number, number];

/** The lattice's lobule centres and tract corners about one tile (6 R wide, 2 sqrt3 R high, eight lobules), with the margin the tile's edges need to wrap. A corner is open (its venule survives:
 *  the even corners of every lobule) or shut. */
export function fieldLattice(R: number): { centres: Pt[]; open: Pt[]; shut: Pt[]; nodes: Nodule[] } {
  const centres: Pt[] = [], open: Pt[] = [], shut: Pt[] = [], seen = new Set<string>();
  for (let i = -2; i <= 5; i++) for (let j = -2; j <= 3; j++) centres.push([1.5 * R * i, S3 * R * (j + (i & 1 ? 0.5 : 0))]);
  for (const [x, y] of centres) for (let k = 0; k < 6; k++) {
    const p: Pt = [x + Math.cos((k * Math.PI) / 3) * R, y + Math.sin((k * Math.PI) / 3) * R], key = `${Math.round(p[0] * 4)},${Math.round(p[1] * 4)}`;
    if (seen.has(key)) continue;
    seen.add(key); (k % 2 === 0 ? open : shut).push(p);
  }
  return { centres, open, shut, nodes: open.map((o) => noduleAt(R, o)) };
}

/** A nodule's own drift from its tract, from a fixed seed by the tract's place in the repeating tile (so the tile wraps and a seam cannot show). */
export interface Nodule { ox: number; oy: number }
/** The place of a corner, centre or edge middle in the tile's repeat (the tile is 24 by 8 quarter-steps), the seed of everything random there. */
export const canon = (R: number, x: number, y: number): number => (((Math.round(x / (0.25 * R)) % 24) + 24) % 24) * 8 + (((Math.round(y / (S3 * R * 0.25)) % 8) + 8) % 8);
const noduleAt = (R: number, [x, y]: Pt): Nodule => {
  const c = canon(R, x, y), a = hash(c, 1, 21) * TAU, d = 0.3 * R * hash(c, 2, 21);
  return { ox: Math.cos(a) * d, oy: Math.sin(a) * d };
};

/** One nodule: its seed (the tract it stands round), its cell's corners before the band is taken off, and its outline after. */
export interface Cell { seed: Pt; cell: Pt[]; body: Pt[]; id: number }
/** A convex polygon cut by the half plane (x - m) . u <= 0 (Sutherland-Hodgman). */
function clip(poly: readonly Pt[], m: Pt, u: Pt): Pt[] {
  const out: Pt[] = [], side = (p: Pt): number => (p[0] - m[0]) * u[0] + (p[1] - m[1]) * u[1];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, sa = side(a), sb = side(b);
    if (sa <= 0) out.push(a);
    if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
/** The nodules of a tile and the margin about it: the Voronoi cell of every seed (the open tracts, each drifted), and the cell less half the band all round. */
export function noduleCells(R: number): Cell[] {
  const { open } = fieldLattice(R), seeds = open.map((o, i): Pt => { const n = noduleAt(R, o); return [o[0] + n.ox, o[1] + n.oy]; });
  const cells: Cell[] = [], reach = 2.6 * S3 * R, w = BAND_W * R;
  for (const [i, s] of seeds.entries()) {
    let cell: Pt[] = [[s[0] - reach, s[1] - reach], [s[0] + reach, s[1] - reach], [s[0] + reach, s[1] + reach], [s[0] - reach, s[1] + reach]], body = cell;
    for (const [j, n] of seeds.entries()) {
      if (i === j) continue;
      const d = Math.hypot(n[0] - s[0], n[1] - s[1]);
      if (d > reach * 1.6) continue;
      const u: Pt = [(n[0] - s[0]) / d, (n[1] - s[1]) / d], m: Pt = [(s[0] + n[0]) / 2, (s[1] + n[1]) / 2];
      cell = clip(cell, m, u); body = clip(body, [m[0] - (u[0] * w) / 2, m[1] - (u[1] * w) / 2], u);
    }
    // (a seed near the margin has a cell cut by the square, not by neighbours: the tile never reaches it)
    cells.push({ seed: s, cell, body, id: canon(R, open[i]![0], open[i]![1]) });
  }
  return cells;
}
/** The corners where three cells meet, each told as a central vein (the lattice's centres) or a shut tract (its closed corners): drifted with the seeds, so both lie in the band. */
export function landmarks(R: number, cells: readonly Cell[]): { cv: Pt[]; shut: Pt[] } {
  const { centres, shut } = fieldLattice(R), cv: Pt[] = [], sh: Pt[] = [], seen = new Set<string>(), q = 0.05 * R;
  const nearest = (list: readonly Pt[], x: number, y: number): number => list.reduce((m, [a, b]) => Math.min(m, Math.hypot(a - x, b - y)), Infinity);
  for (const cell of cells) for (const [x, y] of cell.cell) {
    const key = `${Math.round(x / q)},${Math.round(y / q)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    (nearest(centres, x, y) < nearest(shut, x, y) ? cv : sh).push([x, y]);
  }
  return { cv, shut: sh };
}
/** A smooth closed outline through the middles of a polygon's edges, its corners the control points, each middle nudged a little (the same every time): rounded, never a ruler. */
function outline(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, poly: readonly Pt[], R: number, id: number): void {
  const n = poly.length, mids = poly.map((a, i): Pt => {
    const b = poly[(i + 1) % n]!, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nudge = (hash(id, i, 41) - 0.5) * 0.05 * R;
    return [mx + ((b[1] - a[1]) / len) * nudge, my - ((b[0] - a[0]) / len) * nudge];
  });
  c.beginPath(); c.moveTo(mids[n - 1]![0], mids[n - 1]![1]);
  for (let i = 0; i < n; i++) c.quadraticCurveTo(poly[i]![0], poly[i]![1], mids[i]![0], mids[i]![1]);
  c.closePath();
}
const inside = (poly: readonly Pt[], x: number, y: number): boolean => {
  for (let i = 0; i < poly.length; i++) { const a = poly[i]!, b = poly[(i + 1) % poly.length]!; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; }
  return true;
};
/** How far from `s` a ray at angle `th` runs inside the convex polygon (the nodule's reach that way). */
function reachOf(poly: readonly Pt[], s: Pt, th: number): number {
  const dx = Math.cos(th), dy = Math.sin(th);
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!, ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - s[0]) * ey - (a[1] - s[1]) * ex) / den, u = ((a[0] - s[0]) * dy - (a[1] - s[1]) * dx) / den;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, t);
  }
  return Number.isFinite(best) ? best : 0;
}

/** Paints one tile of the nodule field into a 2D context (its pixels `tw` x `th`, lobule radius `R` px): `nrh` 0..1 how hypertrophic the nodules are, `septa` 0..1 how much of the band is collagen. */
export function paintNrhField(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, tw: number, th: number, R: number, p: NrhPaint, nrh: number, septa = 0): void {
  const cells = noduleCells(R), { cv: veins, shut } = landmarks(R, cells), k = Math.min(1, Math.max(0, nrh / NRH_FULL)), s = Math.min(1, Math.max(0, septa)), w = BAND_W * R;
  const gross = p.gross === true;
  // (gross: the compressed band is a deep groove between domes, the scar a pale fibrous cream: the two read apart at a glance)
  const compressed = gross ? mix(p.cellDark, [0.1, 0.02, 0.05], 0.62) : mix(p.cellDark, [0, 0, 0], p.silver ? 0.06 : 0.12);
  const scar = gross ? mix(p.collagen, [0.96, 0.93, 0.85], 0.75) : p.collagen, sb = Math.min(1, s * 1.7), bandCol = mix(compressed, scar, sb);
  const nodCol = mix(mix(p.cellDark, p.cellPale, 0.45), p.cellPale, 0.35 + 0.65 * k);
  c.fillStyle = css(bandCol); c.fillRect(0, 0, tw, th);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // (the band's own tissue along each border between two nodules: flattened plates and crowded cells while it is compressed, wavy collagen fibres as it fills with scar)
  const seen = new Set<string>(), live = cells;
  for (const q of live) for (let e = 0; e < q.cell.length; e++) {
    const a = q.cell[e]!, b = q.cell[(e + 1) % q.cell.length]!, key = `${Math.round(((a[0] + b[0]) / 2) * 2)},${Math.round(((a[1] + b[1]) / 2) * 2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, ce = canon(R, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let f = 0; f < 6; f++) {
      const off = ((f + 0.5) / 6 - 0.5) * w * 0.8, bow = (hash(ce, f, 51) - 0.5) * 0.06 * R, ex = (b[0] - a[0]) * 0.12, ey = (b[1] - a[1]) * 0.12;
      const ax = a[0] + nx * off + ex, ay = a[1] + ny * off + ey, bx = b[0] + nx * off - ex, by = b[1] + ny * off - ey;
      c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo(ax + (bx - ax) / 3 + nx * bow, ay + (by - ay) / 3 + ny * bow, ax + ((bx - ax) * 2) / 3 - nx * bow, ay + ((by - ay) * 2) / 3 - ny * bow, bx, by);
      c.strokeStyle = css(mix(p.cellDark, [0, 0, 0], 0.45), 0.42 * (1 - sb)); c.lineWidth = R * 0.008; c.stroke();
      c.strokeStyle = css(mix(p.collagen, [1, 1, 1], 0.4), 0.55 * sb); c.lineWidth = R * (p.silver ? 0.006 : 0.011); c.stroke();
    }
  }
  // (the nodules: a soft shadow into the band, the body, broad plates running out from the tract, then the nodule's edge)
  for (const q of live) {
    // (gross: a dome lit from the upper left, its rim falling into the groove)
    const lx = gross ? q.seed[0] - R * 0.18 : q.seed[0], ly = gross ? q.seed[1] - R * 0.2 : q.seed[1];
    const tractBall = c.createRadialGradient(lx, ly, R * 0.05, q.seed[0], q.seed[1], R * (gross ? 0.95 : 0.85));
    tractBall.addColorStop(0, css(mix(nodCol, [1, 1, 1], gross ? 0.28 : 0.1))); tractBall.addColorStop(1, css(mix(nodCol, [0, 0, 0], gross ? 0.3 : 0.06)));
    c.save();
    c.shadowColor = css(mix(compressed, [0, 0, 0], 0.4), 0.45); c.shadowBlur = R * 0.05;
    outline(c, q.body, R, q.id); c.fillStyle = tractBall; c.fill();
    c.restore();
    outline(c, q.body, R, q.id); c.fillStyle = tractBall; c.fill();
    c.save(); outline(c, q.body, R, q.id); c.clip();
    // (reticulin: a fine net of short silver fibres across the nodule, thicker toward its margin, not spokes from the tract)
    if (p.silver) {
      const g = R * 0.055, xs = q.body.map((v) => v[0]), ys = q.body.map((v) => v[1]);
      c.strokeStyle = css(p.line, 0.32); c.lineWidth = R * 0.0042;
      for (let y = Math.min(...ys); y < Math.max(...ys); y += g) for (let x = Math.min(...xs); x < Math.max(...xs); x += g) {
        const gx = Math.round(x / g), gy = Math.round(y / g), px = x + (hash(gx, gy, 91) - 0.5) * g, py = y + (hash(gx, gy, 92) - 0.5) * g;
        const a = hash(gx, gy, 93) * Math.PI, l = g * (0.5 + hash(gx, gy, 94));
        c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(a + 0.8) * l * 0.5, py + Math.sin(a + 0.8) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke();
      }
    }
    const m = gross || p.silver ? 0 : 23;
    for (let a = 0; a < m; a++) {
      const th0 = ((a + 0.5 * hash(q.id, a, 61)) / m) * TAU, ln = reachOf(q.body, q.seed, th0) * 0.93, r0 = R * 0.11, sx = q.seed[0] + Math.cos(th0) * r0, sy = q.seed[1] + Math.sin(th0) * r0;
      const ex = q.seed[0] + Math.cos(th0) * ln, ey = q.seed[1] + Math.sin(th0) * ln, bend = (hash(q.id, a, 62) - 0.5) * 0.16 * ln;
      const fade = c.createLinearGradient(sx, sy, ex, ey), ink = p.silver ? p.line : p.gap, al = p.silver ? 0.2 : 0.16 * p.lineA;
      fade.addColorStop(0, css(ink, 0)); fade.addColorStop(0.22, css(ink, al)); fade.addColorStop(0.85, css(ink, al * 0.9)); fade.addColorStop(1, css(ink, 0));
      c.strokeStyle = fade; c.lineWidth = R * (p.silver ? 0.007 + 0.004 * k : 0.009 + 0.006 * k);
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + ex) / 2 - Math.sin(th0) * bend, (sy + ey) / 2 + Math.cos(th0) * bend, ex, ey); c.stroke();
    }
    c.restore();
    outline(c, q.body, R, q.id);
    c.strokeStyle = p.silver ? css(p.line, 0.6) : gross ? css(mix(compressed, [0, 0, 0], 0.3), 0.55) : css(mix(nodCol, [1, 1, 1], 0.5), 0.5);
    c.lineWidth = R * (p.silver ? 0.011 : gross ? 0.012 : 0.007); c.stroke();
  }
  // (the cells' nuclei: few and large across a nodule, small and crowded in the band while it is compressed, long and thin among collagen)
  const nIn = R * 0.062, nBand = R * 0.03;
  const near = (x: number, y: number): Cell => {
    let b = live[0]!, bd = Infinity;
    for (const q of live) { const d = (q.seed[0] - x) ** 2 + (q.seed[1] - y) ** 2; if (d < bd) { bd = d; b = q; } }
    return b;
  };
  for (let gy = 0; gy * nIn < th + nIn; gy++) for (let gx = 0; gx * nIn < tw + nIn; gx++) {
    const x = (gx + hash(gx, gy, 71)) * nIn, y = (gy + hash(gx, gy, 72)) * nIn;
    if (hash(gx, gy, 73) > 0.5 || !inside(near(x, y).body, x, y)) continue;
    c.fillStyle = css(p.nucleus, p.dark ? 0.62 : 0.5); c.beginPath(); c.ellipse(x, y, R * (0.0105 + 0.003 * k), R * (0.0085 + 0.002 * k), hash(gx, gy, 74) * Math.PI, 0, TAU); c.fill();
  }
  for (let gy = 0; gy * nBand < th + nBand; gy++) for (let gx = 0; gx * nBand < tw + nBand; gx++) {
    const x = (gx + hash(gx, gy, 81)) * nBand, y = (gy + hash(gx, gy, 82)) * nBand;
    if (hash(gx, gy, 83) > 0.55 || inside(near(x, y).body, x, y)) continue;
    const spindle = hash(gx, gy, 84) < s;   // (a fibroblast in the scar: long, thin, pale)
    c.fillStyle = css(p.nucleus, (spindle ? 0.42 : 0.55) * (p.dark ? 1.1 : 1));
    c.beginPath(); c.ellipse(x, y, R * (spindle ? 0.014 : 0.0055), R * (spindle ? 0.0032 : 0.0048), hash(gx, gy, 85) * Math.PI, 0, TAU); c.fill();
  }
  // (the tracts: a patent venule, an arteriole and a duct at each nodule's seed; a shut tract in the band with only the arteriole and the duct and a cuff of collagen that grows with the scar)
  const cuff = (px: number, py: number, rad: number, a: number): void => {
    const g = c.createRadialGradient(px, py, rad * 0.15, px, py, rad);
    g.addColorStop(0, css(p.collagen, a)); g.addColorStop(1, css(p.collagen, 0));
    c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, TAU); c.fill();
  };
  for (const q of live) cuff(q.seed[0], q.seed[1], R * (0.11 + 0.05 * s), 0.85);
  for (const [px, py] of shut) cuff(px, py, R * (0.2 + 0.12 * s), 0.95);
  for (const [px, py] of veins) cuff(px, py, R * (0.05 + 0.2 * s), 0.35 + 0.5 * s);
  c.fillStyle = css(p.cv);
  for (const [x, y] of veins) {
    c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, R * 0.12, 0, TAU); c.fill();
    c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, R * 0.075, 0, TAU); c.fill();
  }
  c.globalAlpha = 0.85;
  const vessels = (px: number, py: number, venule: number): void => {
    if (venule > 0) { c.fillStyle = css(p.pv); c.beginPath(); c.ellipse(px, py, R * 0.055 * venule, R * 0.04 * venule, 0.6, 0, TAU); c.fill(); }
    c.fillStyle = css(p.art); c.beginPath(); c.arc(px + R * 0.06, py - R * 0.035, R * 0.022, 0, TAU); c.fill();
    c.fillStyle = css(p.duct); c.beginPath(); c.arc(px - R * 0.05, py + R * 0.045, R * 0.018, 0, TAU); c.fill();
  };
  for (const q of live) vessels(q.seed[0], q.seed[1], 1);
  for (const [px, py] of shut) vessels(px, py, hash(canon(R, px, py), 9) < 0.5 ? 0.3 : 0);
  c.globalAlpha = 1;
}
const hex3 = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
/** The field's colours for a look and stain: the stains' own tables (trichrome.ts), Gross the look's tissue tokens.
 *  Every lumen is pale and empty under a stain (stainVessels), the live colours in Gross. */
export function nrhPaintOf(look: LookId, kind: StainKind | null): NrhPaint {
  const L = lookColours(look), live = { cv: L.rgb01('--vein-systemic'), pv: L.rgb01('--vein-portal'), art: L.rgb01('--artery'), duct: L.rgb01('--bile-duct') };
  const lumen = hex3(RET_HEX.lumen), pale = (c: RGB): RGB => mix(c, [1, 1, 1], 0.12);
  if (kind === 'reticulin') {
    const P = retPalette();
    const empty = { cv: lumen, pv: lumen, art: lumen, duct: lumen };
    return { cellPale: pale(P.cyto1), cellDark: P.cyto3, gap: P.disse, line: P.fibre, lineA: 0.7, nucleus: P.nucFill, collagen: P.collM, ...empty, dark: false, silver: true };
  }
  if (kind === 'hne') {
    const P = hnePalette();
    const empty = { cv: lumen, pv: lumen, art: lumen, duct: lumen };
    return { cellPale: pale(P.cyto1), cellDark: mix(P.cyto3, P.nucFill, 0.12), gap: P.disse, line: P.disse, lineA: 0.8, nucleus: P.nucFill, collagen: P.collM, ...empty, dark: false, silver: false };
  }
  if (kind === 'trichrome') {
    const P = triPalette(L.dark);
    const empty = { cv: lumen, pv: lumen, art: lumen, duct: lumen };
    return { cellPale: pale(P.cyto1), cellDark: P.cyto3, gap: P.disse, line: P.disse, lineA: 0.8, nucleus: P.nucFill, collagen: P.collagen, ...empty, dark: L.dark, silver: false };
  }
  const c1 = L.rgb01(L.text('--og-field-1') ? '--og-field-1' : '--og-liver-1'), c2 = L.rgb01(L.text('--og-field-2') ? '--og-field-2' : '--og-liver-2');
  const collagen = L.rgb01('--lz-septum'), nucleus = mix(c1, [0, 0, 0], 0.3);
  return { cellPale: mix(c1, [1, 1, 1], 0.1), cellDark: mix(c1, c2, 0.5), gap: c2, line: c2, lineA: 0.8, nucleus, collagen, ...live, dark: L.dark, silver: false, gross: true };
}
