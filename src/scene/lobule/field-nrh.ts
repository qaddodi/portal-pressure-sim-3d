// The wide field of NRH (nodular regenerative hyperplasia): a lattice of lobules sharing tracts, painted sharp (docs/approved/nrh-field.md). Nodules of broad pale plates stand round the
// tracts that keep a venule (the lattice's even corners), crowded dark plates between them, no septum anywhere. A fixed seed: the same picture every time. Pure: no page, no GPU object.
import { lookColours, type RGB } from './lz-colours.ts';
import { hnePalette, retPalette, triPalette, RET_HEX, type StainKind } from './trichrome.ts';
import type { LookId } from '../../looks/looks.ts';

/** The colours the field is painted in (0..1 each), one set per look and stain (field-tile.ts nrhPaint). */
export interface NrhPaint {
  cellPale: RGB; cellDark: RGB; gap: RGB; line: RGB; lineA: number; nucleus: RGB; collagen: RGB; cv: RGB; pv: RGB; art: RGB; duct: RGB; dark: boolean;
  /** Reticulin: the black lattice, laid along every plate's edge and crowded where the plates are. */
  silver: boolean;
}
/** A nodule's reach round an open tract, in lobule radii (the cell layout's, hepatocytes.ts NRH_REACH). */
export const NRH_FIELD_REACH = 0.62;
/** The `nrh` at which the lesion is drawn whole: the engine's drawing upper end (PSVD.nrh 0.8, hales/portal/scenario.js), so the presets read at full strength. */
const NRH_FULL = 0.8;
const S3 = Math.sqrt(3), TAU = Math.PI * 2;
const hash = (i: number, j: number, k = 0): number => { let q = (i * 374761393 + j * 668265263 + k * 2147483647) >>> 0; q = ((q ^ (q >>> 13)) * 1274126177) >>> 0; return (q >>> 8) / 16777216; };
const css = (c: RGB, a = 1): string => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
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

/** A nodule's own size, stretch and drift from its tract, from a fixed seed by the tract's place in the repeating tile (so the tile wraps and a seam cannot show). */
export interface Nodule { rr: number; el: number; ang: number; ox: number; oy: number }
/** The place of a corner, centre or edge middle in the tile's repeat (the tile is 24 by 8 quarter-steps), the seed of everything random there. */
export const canon = (R: number, x: number, y: number): number => (((Math.round(x / (0.25 * R)) % 24) + 24) % 24) * 8 + (((Math.round(y / (S3 * R * 0.25)) % 8) + 8) % 8);
const noduleAt = (R: number, [x, y]: Pt): Nodule => {
  const c = canon(R, x, y), a = hash(c, 1, 21) * TAU, d = 0.1 * R * hash(c, 2, 21);
  return { rr: 0.65 + 0.4 * hash(c, 3, 21), el: 1 + 0.28 * hash(c, 4, 21), ang: hash(c, 5, 21) * Math.PI, ox: Math.cos(a) * d, oy: Math.sin(a) * d };
};

/** How broad a plate is here: 1 across a nodule, 0 in the compressed band between nodules. */
export const nrhShareAt = (open: readonly Pt[], R: number, x: number, y: number, nodes?: readonly Nodule[]): number => {
  let q = Infinity;
  for (const [i, [px, py]] of open.entries()) {
    const n = nodes?.[i], dx = x - px - (n?.ox ?? 0), dy = y - py - (n?.oy ?? 0);
    if (!n) { q = Math.min(q, Math.hypot(dx, dy) / (NRH_FIELD_REACH * R)); continue; }
    const co = Math.cos(n.ang), si = Math.sin(n.ang), u = dx * co + dy * si, v = -dx * si + dy * co;
    q = Math.min(q, Math.hypot(u / n.el, v * n.el) / (NRH_FIELD_REACH * R * n.rr));
  }
  return 1 - smooth((q - 0.8) / 0.4);
};

/** Paints one tile of the NRH field into a 2D context (its pixels `tw` x `th`, lobule radius `R` px, `nrh` 0..1 how much of it). */
export function paintNrhField(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, tw: number, th: number, R: number, p: NrhPaint, nrh: number): void {
  const { centres, open, shut, nodes } = fieldLattice(R), TW = 6 * R, TH = 2 * S3 * R, k = Math.min(1, Math.max(0, nrh / NRH_FULL));
  // (the base, pale across a nodule, dark where the plates crowd and deeper toward each central vein as 2D's tile warms toward it: worked out on a coarse grid, laid per pixel by bilinear reads)
  const Q = 4, gw = Math.ceil(tw / Q) + 2, gh = Math.ceil(th / Q) + 2, shG = new Float32Array(gw * gh), cvG = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = i * Q, y = j * Q;
    let m = Infinity;
    for (const [a, b] of centres) m = Math.min(m, Math.hypot(x - a, y - b));
    shG[j * gw + i] = nrhShareAt(open, R, x, y, nodes) * k; cvG[j * gw + i] = Math.min(1, m / R);
  }
  const img = c.createImageData(tw, th), d = img.data, at = (a: Float32Array, x: number, y: number): number => {
    const fx = x / Q, fy = y / Q, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, o = j * gw + i;
    return (a[o]! * (1 - u) + a[o + 1]! * u) * (1 - v) + (a[o + gw]! * (1 - u) + a[o + gw + 1]! * u) * v;
  };
  // (per pixel, channel by channel: pale across a nodule, dark and a rim between, warmer toward each vein; no array made per pixel)
  const dk = mix(p.cellDark, [0, 0, 0], 0.18), lo = p.cellDark, hi = p.cellPale;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const sh = at(shG, x, y), cv = at(cvG, x, y), rim = 0.3 * 4 * sh * (1 - sh), o = (y * tw + x) * 4;
    const wv = 0.35 * (1 - smooth(cv * 1.6)) * (1 - 0.5 * sh), g = (hash(x >> 1, y >> 1, 7) - 0.5) * 0.025;
    for (let ch = 0; ch < 3; ch++) {
      const t = dk[ch]! + (hi[ch]! - dk[ch]!) * sh, u = t + (lo[ch]! - t) * wv, v = u + (dk[ch]! - u) * rim + g;
      d[o + ch] = Math.round(Math.min(1, Math.max(0, v)) * 255);
    }
    d[o + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  c.lineCap = 'round';
  // (sinusoids: rays from the perimeter of every lobule to its central vein, spaced by the plate there: wide plates across a nodule, narrow ones between; under the silver, the black lattice itself)
  const lw = Math.max(0.7, R * 0.0075), ink = p.silver ? p.line : p.gap, step = R / 90;
  for (const [x, y] of centres) {
    const ci = canon(R, x, y);
    const P = Array.from({ length: 6 }, (_, i): Pt => [x + Math.cos((i * Math.PI) / 3) * R, y + Math.sin((i * Math.PI) / 3) * R]);
    let acc = 0;
    for (let e = 0; e < 6; e++) {
      const A = P[e]!, B = P[(e + 1) % 6]!, n = Math.round(R / step);
      for (let s = 0; s < n; s++) {
        const f = (s + 0.5) / n, px = A[0] + (B[0] - A[0]) * f, py = A[1] + (B[1] - A[1]) * f, sh = nrhShareAt(open, R, px, py, nodes) * k;
        acc += step;
        if (acc < R * (0.026 + 0.085 * sh)) continue;
        acc = 0;
        const hk = hash(ci, e * 97 + s, 5), reach = 0.2 + 0.4 * hk * hk, ex = x + (px - x) * reach, ey = y + (py - y) * reach;
        const bend = (hash(ci, e * 97 + s, 3) - 0.5) * 0.3 * R, mx = (px + x) / 2 + ((y - py) / R) * bend * 0.6, my = (py + y) / 2 + ((px - x) / R) * bend * 0.6;
        // (a ray fades in from the lobule's edge, so two lobules' rays never end in a line along the border they share)
        const ra = p.silver ? p.lineA * (0.9 - 0.55 * sh) : p.lineA * (0.9 - 0.5 * sh), fade = c.createLinearGradient(px, py, ex, ey);
        fade.addColorStop(0, css(ink, 0)); fade.addColorStop(0.3, css(ink, ra)); fade.addColorStop(1, css(ink, ra));
        c.strokeStyle = fade;
        c.lineWidth = lw * (p.silver ? 0.7 + 0.5 * sh : 0.9 + 1.4 * sh);
        c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
      }
    }
  }
  // (the nodules' margins: the reticulin crowds along them in a few broken arcs, and the compressed plates between make a darker rim; no septum, no collagen)
  c.lineJoin = 'round';
  for (const [oi, [px, py]] of open.entries()) {
    const nd = nodes[oi]!, x = px + nd.ox, y = py + nd.oy, cn = canon(R, px, py);
    for (let a = 0; a < 3; a++) {
      const r0 = R * NRH_FIELD_REACH * nd.rr * (0.97 + 0.07 * a), n = 24;
      for (let q = 0; q < n; q++) {
        if (hash(cn, q + 40 * a, 11) < 0.25 * (1 + a)) continue;
        const t0 = ((q + hash(cn, q, 12) * 0.3) / n) * TAU, t1 = t0 + (TAU / n) * (0.7 + 0.5 * hash(cn, q, 13));
        c.strokeStyle = css(p.silver ? p.line : p.gap, (p.silver ? 0.6 : 0.4) * (1 - 0.2 * a)); c.lineWidth = R * (p.silver ? 0.009 : 0.016);
        c.beginPath(); c.ellipse(x, y, r0 * nd.el, r0 / nd.el, nd.ang, t0, t1); c.stroke();
      }
    }
  }
  // (the lines from tract to tract along each lobule's edge, broken and slightly wavy: the limiting plates the tracts keep, not a septum; none is thick and none carries collagen)
  const seenE = new Set<number>();
  for (const [x, y] of centres) for (let e = 0; e < 6; e++) {
    const a0 = (e * Math.PI) / 3, a1 = ((e + 1) * Math.PI) / 3, A: Pt = [x + Math.cos(a0) * R, y + Math.sin(a0) * R], B: Pt = [x + Math.cos(a1) * R, y + Math.sin(a1) * R];
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, ce = canon(R, mx, my);
    if (seenE.has(ce)) continue;
    seenE.add(ce);
    if (hash(ce, 1, 31) < 0.3) continue;
    // (a wandering S, never a ruler: the edge between two lobules would read as a seam where rays meet)
    const nx = (B[1] - A[1]) / R, ny = -(B[0] - A[0]) / R, b1 = (0.12 + 0.2 * hash(ce, 2, 31)) * R * (hash(ce, 4, 31) < 0.5 ? -1 : 1), b2 = -b1 * (0.6 + 0.4 * hash(ce, 3, 31));
    c.strokeStyle = p.silver ? css(p.line, 0.45) : css([1, 1, 1], 0.5); c.lineWidth = R * (p.silver ? 0.008 : 0.012);
    c.beginPath(); c.moveTo(A[0], A[1]);
    c.bezierCurveTo(A[0] + (B[0] - A[0]) / 3 + nx * b1, A[1] + (B[1] - A[1]) / 3 + ny * b1, A[0] + ((B[0] - A[0]) * 2) / 3 + nx * b2, A[1] + ((B[1] - A[1]) * 2) / 3 + ny * b2, B[0], B[1]);
    c.stroke();
  }
  // (the cells' nuclei: sparser and larger across a nodule, crowded and small between; one jittered grid, a fixed seed)
  const ng = R * 0.04;
  c.fillStyle = css(p.nucleus, p.dark ? 0.6 : 0.5);
  for (let gy = 0; gy * ng < TH; gy++) for (let gx = 0; gx * ng < TW; gx++) {
    const x = (gx + hash(gx, gy, 1)) * ng, y = (gy + hash(gx, gy, 2)) * ng, sh = nrhShareAt(open, R, x, y, nodes) * k;
    if (hash(gx, gy, 3) > 0.5 - 0.24 * sh) continue;
    c.beginPath(); c.arc(x, y, R * (0.0065 + 0.006 * sh), 0, TAU); c.fill();
  }
  // (the tracts: collagen stays at the portal tracts, wider round the ones whose venule is gone, and bridges nothing; then the vessels)
  const tract = (px: number, py: number, rad: number, a: number): void => {
    const g = c.createRadialGradient(px, py, rad * 0.15, px, py, rad);
    g.addColorStop(0, css(p.collagen, a)); g.addColorStop(1, css(p.collagen, 0));
    c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, TAU); c.fill();
  };
  for (const [px, py] of open) tract(px, py, R * 0.13, 0.9);
  for (const [px, py] of shut) tract(px, py, R * 0.26, 0.95);
  c.fillStyle = css(p.cv);
  for (const [x, y] of centres) {
    c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, R * 0.12, 0, TAU); c.fill();
    c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, R * 0.075, 0, TAU); c.fill();
  }
  c.globalAlpha = 0.85;
  const vessels = (px: number, py: number, venule: number): void => {
    if (venule > 0) { c.fillStyle = css(p.pv); c.beginPath(); c.ellipse(px, py, R * 0.055 * venule, R * 0.04 * venule, 0.6, 0, TAU); c.fill(); }
    c.fillStyle = css(p.art); c.beginPath(); c.arc(px + R * 0.06, py - R * 0.035, R * 0.022, 0, TAU); c.fill();
    c.fillStyle = css(p.duct); c.beginPath(); c.arc(px - R * 0.05, py + R * 0.045, R * 0.018, 0, TAU); c.fill();
  };
  for (const [px, py] of open) vessels(px, py, 1);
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
  return { cellPale: mix(c1, [1, 1, 1], 0.1), cellDark: mix(c1, c2, 0.5), gap: c2, line: c2, lineA: 0.8, nucleus, collagen, ...live, dark: L.dark, silver: false };
}
