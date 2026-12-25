// @ts-check
// A stent's drawn waist and the pressure colour's steps along it (17 Nov 2026, the TIPS geometry on the figure; plan
// /mnt/project-files/tips-geometry/tips-geometry-plan.md, Phase 3). The stent is always drawn at its anatomical length: a longer waist
// lengthens the narrowed stretch inside it (waist/len of the drawn path, its ends tapering over trans/len) and never stretches the stent.
// The profile is src/engine/portal/stent-geom.js profileAt, the one the engine, the Doppler gates and the cards read; here it is smoothed a little
// (about 0.3 of the drawn width) so the GPU tube has no kinks, and kept as a table made when a number changes, not in a frame.
import { clamp } from '../../../engine/hales/core/physiology.js';
import * as SG from '../../../engine/hales/portal/stent-geom.js';

/** @typedef {{ c: number, a0: number, a1: number, b1: number, b0: number }} Span */
/** @typedef {{ len: number, waist: number, trans: number, red: number }} Geom */
/** @typedef {{ d: number, waist: number | null, wLen: number, sten: number | null, end: string }} StentFacts */
/**
 * The engine's functions that write into a record the caller brings: its `out = null` default types the record as null only and what it returns as `{}`.
 * @typedef {{ geomOf(p: object | null | undefined, id: string, kind: string, out?: Geom | null): object, waistSpan(g: Geom, out?: Span | null): object,
 *   endSpan(g: Geom, site: number, out?: Span | null): object }} StentGeomApi
 */
/** @typedef {{ total: number, jet: number, inlet: number, entry: number, jetEnd?: number, jetWaist?: number }} Parts */
/** @typedef {{ span?: Span, span2?: Span, jet?: number, at?: number, jet2?: number, at2?: number, ends?: number, dir?: number }} Shares */
/** @typedef {Partial<Record<'tips' | 'dips', { d?: number }>> & { customShunts?: Record<string, number>, stenosis?: Record<string, number>, thrombus?: Record<string, number> }} Diameters */
/** @typedef {(Diameters & { stenosisSite?: Record<string, string>, stentGeom?: Record<string, Partial<Geom>> }) | null | undefined} Patient */
/** @typedef {{ id: string, shunt?: string }} StentEdge */
/** @type {StentGeomApi} */
const stentGeomApi = SG;
const { endOf, endSiteOf, kindOf, profileAt, waistShown, lumenShown } = SG;
/** @type {(p: object | null | undefined, id: string, kind: string, out?: Geom) => Geom} */
const geomOf = (p, id, kind, out) => /** @type {Geom} */ (stentGeomApi.geomOf(p, id, kind, out));
/** @type {(g: Geom, out?: Span) => Span} */
const waistSpan = (g, out) => /** @type {Span} */ (stentGeomApi.waistSpan(g, out));
/** @type {(g: Geom, site: number, out?: Span) => Span} */
const endSpan = (g, site, out) => /** @type {Span} */ (stentGeomApi.endSpan(g, site, out));

/** The smoothing, as a share of the stent's drawn width (the Gaussian's sigma). */
export const WAIST_SMOOTH = 0.1;
/** The narrowest flat bottom the drawing keeps, in sigmas: a waist of no length is still drawn, as a pinch. */
const FLAT_MIN = 4;
const M = 128;   // the table's cells

/** @typedef {{ s: number, site: number, w: number, L: number, len: number, waist: number, trans: number, red: number, fn: (u: number) => number }} Kept */
/** @type {Map<string, Kept>} */
const memo = new Map();   // stent id → { key numbers, fn }: the same function while the numbers hold (alloc-rare: one record per stent, ever)
/** @type {Geom} */
const REC = { len: 0, waist: 0, trans: 0, red: 0 };

/**
 * The lumen's radius factor along the stent's drawn path (u from 0, the portal end, to 1): 1 in the open stent, 1 − s in the end stenosis,
 * 1 − g.red in the waist mid stent, the transitions between, smoothed. `g` is the stent's geometry (len, waist, trans in cm, red), `s` its end
 * stenosis, `site` that stenosis's fraction of the path (siteU), `wPx` its drawn width and `lenPx` its drawn length (world units).
 */
export function stentWaist(/** @type {string} */ id, /** @type {Geom} */ g, /** @type {number} */ s, /** @type {number} */ site, /** @type {number} */ wPx, /** @type {number} */ lenPx) {
  let m = memo.get(id);
  if (m && m.s === s && m.site === site && m.w === wPx && m.L === lenPx && m.len === g.len && m.waist === g.waist && m.trans === g.trans && m.red === (g.red || 0)) return m.fn;
  const sig = clamp((WAIST_SMOOTH * wPx) / Math.max(1, lenPx), 1 / M, 0.2);   // (in fractions of the stent)
  REC.len = g.len; REC.trans = g.trans; REC.red = g.red || 0; REC.waist = Math.max(g.waist, FLAT_MIN * sig * g.len);
  const t = new Float64Array(M + 1), K = Math.ceil(3 * sig * M), wt = new Float64Array(2 * K + 1);   // alloc-rare: made when a number changes (a slider's step, an ease's frame), never in a drawn frame otherwise
  let ws = 0;
  for (let k = -K; k <= K; k++) { wt[k + K] = Math.exp(-0.5 * ((k / M) / sig) ** 2); ws += wt[k + K]; }
  for (let j = 0; j <= M; j++) {
    let a = 0;
    for (let k = -K; k <= K; k++) { const u = (j + k) / M; a += wt[k + K] * (u < 0 || u > 1 ? 1 : profileAt(REC, s, site, u)); }
    t[j] = a / ws;
  }
  const fn = (/** @type {number} */ u) => { const x = clamp(u, 0, 1) * M, i = Math.min(M - 1, Math.floor(x)); return t[i] + (t[i + 1] - t[i]) * (x - i); };
  if (!m) { m = /** @type {Kept} */ ({}); memo.set(id, m); }   // alloc-rare: the stent's first draw
  m.s = s; m.site = site; m.w = wPx; m.L = lenPx; m.len = g.len; m.waist = g.waist; m.trans = g.trans; m.red = g.red || 0; m.fn = fn;
  return fn;
}

/**
 * Where a stent's pressure falls, as shares of the stent's whole drop and where along the drawn path (the colour's steps):
 * out.jet, the end stenosis's exit jet and inlet loss (a share, 0 to 1), at out.at (the fraction of the path where it ends downstream, the flow's
 * sign choosing the end); out.jet2 and out.at2 the same for the mid waist; and out.ends, the device's entrance and exit loss, taken half at each
 * end. `parts` is stentParts' record, in any one unit (a pressure each, or a resistance each). `site` is the end stenosis's fraction of the path
 * (siteU). `dir` is the flow's sign along the drawn path (+1: from the portal end).
 */
export function lossShares(/** @type {Parts} */ parts, /** @type {Geom} */ g, /** @type {number} */ site, /** @type {number} */ dir, /** @type {Shares} */ out) {
  const tot = parts.total > 0 ? parts.total : 1;
  const e = endSpan(g, site, out.span || (out.span = { c: 0, a0: 0, a1: 0, b1: 0, b0: 0 }));   // alloc-rare: the record's first use
  const down = dir >= 0;
  // (A record from before the two narrowings had no jetEnd or jetWaist: its jet is the end stenosis's.)
  const jE = parts.jetEnd ?? parts.jet + parts.inlet, jW = parts.jetWaist ?? 0;
  out.jet = clamp(jE / tot, 0, 1);
  out.at = down ? e.b0 : e.a0;
  const w = waistSpan(g, out.span2 || (out.span2 = { c: 0, a0: 0, a1: 0, b1: 0, b0: 0 }));   // alloc-rare: the record's first use
  out.jet2 = clamp(jW / tot, 0, 1);
  out.at2 = down ? w.b0 : w.a0;
  out.ends = clamp(parts.entry / tot, 0, 1);
  out.dir = down ? 1 : -1;
  return /** @type {Shares & { jet: number, at: number, jet2: number, at2: number, ends: number, dir: number }} */ (out);
}

/** The stent's open diameter (mm) in params: the TIPS's and the DIPS's own, a drawn stent's from the stent tool; 0 when there is none. */
/** @param {Patient} p @param {string} id @param {string | null} kind */
export const stentDiameter = (p, id, kind) => (kind === 'tips' ? p?.tips?.d : kind === 'dips' ? p?.dips?.d : p?.customShunts?.[id]) || 0;

/** @type {Geom} */
const GS = { len: 0, waist: 0, trans: 0, red: 0 };   // (read at once by waistText)
/** A stent's figure callouts, as its card names its two narrowings, each the open stent's diameter and the lumen left (Mohammad, 17 Nov: "Narrowed 8.0 to
 *  6.0 mm × 1.5 cm"): the end stenosis "Distal stenosis 10.0 to 5.0 mm" (its end) and the waist "Waist 10.0 to 6.0 mm × 4.0 cm" (with its length, mid
 *  stent). Null for a vessel that is not a stent, or with no such narrowing. */
export function stenosisText(/** @type {StentEdge} */ e, /** @type {Patient} */ p) {
  const kind = kindOf(e);
  if (!kind) return null;
  const s = endOf(p, e.id), d = stentDiameter(p, e.id, kind);
  return s > 0.004 ? `${endSiteOf(p, e.id) === 'proximal' ? 'Proximal' : 'Distal'} stenosis ${d.toFixed(1)} to ${lumenShown(d * (1 - s)).toFixed(1)} mm` : null;
}
export function waistText(/** @type {StentEdge} */ e, /** @type {Patient} */ p) {
  const kind = kindOf(e);
  if (!kind) return null;
  const g = geomOf(p, e.id, kind, GS), d = stentDiameter(p, e.id, kind);
  return g.red > 0.004 ? `Waist ${d.toFixed(1)} to ${lumenShown(d * (1 - g.red)).toFixed(1)} mm × ${waistShown(g.waist).toFixed(1)} cm` : null;
}

/** What a stent's figure label says of its geometry (Mohammad, 17 Nov: "show the diameter and the waist and length", not the velocity): its open diameter, the
 *  waist (the lumen left in mm and its length in cm, mid stent) and the end stenosis (its end and the lumen left), each null where there is none. One record,
 *  rewritten (read at once by velItem). Null for a vessel that is not a stent. */
/** @type {StentFacts} */
const FACTS = { d: 0, waist: null, wLen: 0, sten: null, end: 'distal' };
export function stentFacts(/** @type {StentEdge} */ e, /** @type {Patient} */ p) {
  const kind = kindOf(e);
  if (!kind) return null;
  const g = geomOf(p, e.id, kind, GS), d = stentDiameter(p, e.id, kind), s = endOf(p, e.id);
  FACTS.d = d; FACTS.waist = g.red > 0.004 ? lumenShown(d * (1 - g.red)) : null; FACTS.wLen = waistShown(g.waist);   // (on the slider's 0.5 cm step, an easing glide's too)
  FACTS.sten = s > 0.004 ? lumenShown(d * (1 - s)) : null;   // (the lumens on their 0.5 mm step, a glide's too)
  FACTS.end = endSiteOf(p, e.id) === 'proximal' ? 'proximal' : 'distal';   // (its own statement: it was once left inside the comment above, so the label always said "distal", play-test 17 Nov)
  return FACTS;
}

