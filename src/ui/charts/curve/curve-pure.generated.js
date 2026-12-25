// @ts-check
import { TILE, SCALE, RATE, numName } from '../../deck/kit/table-marks.js';
import { HVPG_CUTS, HVPG_WORDS, PV_CUTS, PV_WORDS } from '../../../engine/hales/portal/pressure-cuts.js';
import { READING_COLOUR } from '../plot/reading-colours.generated.js';
import { minusFixed as fmt, clamp } from '../kit/num.js';   // (a true minus; −0.0 and toFixed's NaN kept as this chart has always printed them)
import { airRatio } from '../../tests/kit/endo-size.js';
import { NODES } from '../../../engine/hales/portal/topology.js';
import { measure } from '../measure.ts';
import { tickDecimals, axisNumber } from '../axes.ts';
import { safeParamPath, pathOf, getAt, patchOf, mergeOf } from '../../deck/kit/import-safety.js';
/** @import { Tree, Step, Dot, CurveTool, LineMeta, AxisMeta, Cut, Scale, Seg, Obstacles, Cand, DotItem, DotName, TileLike, SeriesLike } from './types.d.ts' */
/** @import { Fp, State } from './data.ts' */
const CV_MIN = 12;   // (px on the screen: the smallest the chart's words are drawn)
const MAX_PTS = 41;

// The settings a curve knows by name: the axis's words, its unit, its decimals and a scale on the model's value.
export const PARAM = /** @type {Record<string, [string, string, number, number?, number?]>} */ ({
  'thrombus.PV_TRUNK': ['Portal vein thrombus', '%', 0, 100], 'stenosis.TIPS': ['TIPS stenosis', '%', 0, 100], habrStrength: ['Hepatic arterial buffer', '%', 0, 100],
  'tips.d': ['TIPS diameter', 'mm', 0], 'dips.d': ['DIPS diameter', 'mm', 0],
  'stentGeom.TIPS.red': ['TIPS waist reduction', '%', 0, 100], 'stenosis.DIPS': ['DIPS stenosis', '%', 0, 100], 'stentGeom.DIPS.red': ['DIPS waist reduction', '%', 0, 100], 'stentGeom.DIPS.waist': ['DIPS waist length', 'cm', 1],
  'stentGeom.TIPS.waist': ['TIPS waist length', 'cm', 1], 'stentGeom.TIPS.len': ['TIPS length', 'cm', 0], 'stentGeom.TIPS.trans': ['TIPS taper', 'cm', 1],
  cirrhosis: ['Cirrhosis', '%', 0, 100], gestation: ['Weeks pregnant', 'weeks', 0], albumin: ['Serum albumin', 'g/dL', 1],
  splanchnicTone: ['Splanchnic tone', '×', 2], systemicTone: ['Systemic tone', '×', 2], contractility: ['RV contractility', '×', 2],
  'scope.air': ['Esophageal insufflation', 'mmHg', 0],
  tr: ['Tricuspid regurgitation', '%', 0, 100], pericardial: ['Pericardial constraint', '%', 0, 100], apShunt: ['Arterioportal shunting', '%', 0, 100],
});
// Readings a chart can draw that have no tile: the varix wall's stress, as a share of the point where it tears; and on a curve
// over the scope's air (param 'scope.air'), the varix's diameter as the scope sees it and the pressure across its wall.
const LINE_ONLY = { wall: { t: 'Wall stress', u: '% of tear stress', x: 100, d: 0 }, seen: { t: 'Varix diameter seen', u: 'mm', d: 1 }, across: { t: 'Transmural pressure', u: 'mmHg', d: 1 } };
// A line's colour by reading (the app's trace colours); any other reading takes its place's.
// (Platelets are cyan, --tr-ivc, not the place's blue: beside the HVPG's violet the blue read as one colour (normal-vision ΔE 28, deuteranopia 4); cyan keeps ΔE 29 or more in every vision and stays clear of the amber and coral cut-off lines.)
// (A reading wears its one colour on every chart and monitor: the WHVP orchid, the FHVP blue, the portal vein magenta, the IVC cyan (theme-tokens.js tr-*; the monitor's
// mon-* are the same values). The sinusoidal pressure has its own token, tr-sin, so the WHVP's colour means the WHVP alone. Unification audit, finding 2.)
const COLOR = /** @type {Record<string, string>} */ (READING_COLOUR);
// (one table for every chart, reading-colours.js: a reading with no entry fell back to its place in the chart, which is how two lines came out the same colour)
const PLACE = ['--tr-pv', '--tr-hv'];

export { pathOf, getAt, patchOf };
const ownKey = (/** @type {unknown} */ o, /** @type {string} */ k) => o !== null && typeof o === 'object' && Object.hasOwn(o, k);
/** The setting's values along the axis, from `from` to `to` (both kept), at most 41 of them. */
export function curveXs(/** @type {CurveTool} */ t) {
  const a = +/** @type {number} */ (t.from), b = +/** @type {number} */ (t.to);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === b) return [];
  const step = Math.max(Math.abs(+/** @type {number} */ (t.step) || (b - a) / 10), Math.abs(b - a) / (MAX_PTS - 1)), n = Math.max(1, Math.round(Math.abs(b - a) / step));
  return Array.from({ length: n + 1 }, (_, k) => +(a + (b - a) * (k / n)).toPrecision(10));
}
/** The x reading's key (x: a fingerprint key with a tile), or null for a curve across its setting. */
export const xKeyOf = (/** @type {CurveTool | undefined} */ t) => (typeof t?.x === 'string' && (TILE[t.x] || LINE_ONLY[/** @type {keyof typeof LINE_ONLY} */ (t.x)]) ? t.x : null);
/** The changes along the curve: each point's { params?, action?, days? } (the setting's values, or the slide's own list). */
function pointSteps(/** @type {CurveTool} */ t, /** @type {Tree | undefined} */ also) {
  const days = +/** @type {number} */ (t.days) > 0 ? Math.round(+/** @type {number} */ (t.days)) : 0, pt = patientOf(t);
  // (On a patient of its own, each point loads that patient afresh: its preset, then its params under the point's own.)
  const on = (/** @type {Step} */ st) => (pt ? { preset: pt.preset, presetDays: pt.presetDays, ...st, params: mergeOf(pt.params, st.params), restart: true } : st);
  if (Array.isArray(t.points) && xKeyOf(t)) return t.points.slice(0, MAX_PTS).map((q) => on({ ...q, params: mergeOf(also, q?.params), restart: true }));
  return curveXs(t).map((x) => on({ params: patchOf(/** @type {string} */ (t.param), x, also), ...(days ? { days, restart: true } : {}) }));
}
/** The patient the curve is drawn on, when not the slide's own: { preset, params?, presetDays? }, or null. */
export const patientOf = (/** @type {CurveTool | undefined} */ t) => (typeof t?.patient?.preset === 'string' ? t.patient : null);
/** Whether the curve runs over the scope's air (param 'scope.air'): an instrument option, the model untouched. */
export const overScope = (/** @type {CurveTool | undefined} */ t) => pathOf(t?.param)[0] === 'scope';
const VAR = NODES.findIndex((n) => n.id === 'VAR');
/** A curve over the scope's air, worked out from the slide's own reading as the scope works it (instruments.js): at each air
 *  pressure the varix seen (its size at rest times the model's share for that air, endo-size.js airRatio) and the pressure
 *  across its wall (the pressure inside less the air's). States as a run gives them, or null without the slide's reading. */
export function scopeStates(/** @type {CurveTool} */ t, /** @type {Fp | undefined} */ fp) {
  const pIn = fp?.at?.P?.[VAR];
  if (!Number.isFinite(fp?.varix) || !Number.isFinite(pIn)) return null;
  return curveXs(t).map((a) => ({ fp: { seen: /** @type {number} */ (/** @type {Fp} */ (fp).varix) * airRatio(/** @type {Fp} */ (fp).varixAir, a), across: /** @type {number} */ (pIn) - a } }));
}
/** The steps for ctx.run: each point the slide's state with the setting changed (every step carries its full patch, so no
 *  point depends on the one before; with days or points each starts again from the slide's state). */
export const curveSteps = (/** @type {CurveTool} */ t) => {
  const ags = againstsOf(t), own = pointSteps(t, t.also);
  // (Each second sweep starts again from the slide's state, so one sweep's params never carry into the next.)
  return [...own, ...ags.flatMap((a) => pointSteps(t, mergeOf(t.also, a.params)).map((/** @type {Step} */ st, /** @type {number} */ i) => (i ? st : { ...st, restart: true })))];
};
/** The second sweeps: [{ label, params, pair }] (one or two, each with a label and a params object). */
export function againstsOf(/** @type {CurveTool | undefined} */ t) {
  return /** @type {import('./types.d.ts').Against[]} */ ([]).concat(t?.against || [])
    .filter((a) => a && typeof a.label === 'string' && a.label && a.params && typeof a.params === 'object' && !Array.isArray(a.params))
    .slice(0, 2).map((a) => ({ label: a.label, params: a.params, pair: !!a.pair,
      of: typeof a.of === 'string' && (TILE[a.of] || LINE_ONLY[/** @type {keyof typeof LINE_ONLY} */ (a.of)]) ? a.of : null, dash: !!a.dash }));
}
/** The second sweep's { label, params, own }, or null: needs a label and a params object. */
export function againstOf(/** @type {CurveTool | undefined} */ t) {
  const a = againstsOf(t)[0];
  if (!a) return null;
  const own = /** @type {import('./types.d.ts').Against[]} */ ([]).concat(
    /** @type {import('./types.d.ts').Against[]} */ (/** @type {CurveTool} */ (t).against)).find((x) => typeof x?.own === 'string' && x.own)?.own;
  return { label: a.label, params: a.params, own: own || 'This case' };
}
export { mergeOf };
/** The readings plotted (one or two fingerprint keys; one, drawn once per sweep, with against). */
export const curveLines = (/** @type {CurveTool} */ t) => /** @type {string[]} */ ([]).concat(t.lines || 'ppg').filter((k) => typeof k === 'string').slice(0, againstOf(t) ? 1 : 2);
/** Whether the own line is the x reading itself (the diagonal where nothing changed). */
export const ownIsRef = (/** @type {CurveTool} */ t) => !!againstOf(t) && !!xKeyOf(t) && curveLines(t)[0] === xKeyOf(t);
const AG_C = ['--tr-pv', '--tr-hv'];
/** The lines drawn: each reading's meta, or with against the one reading once per sweep, named and coloured by its sweep. */
export function drawnLines(/** @type {CurveTool} */ t) {
  const ls = curveLines(t).map(lineMeta).map((l) => (typeof t?.names?.[l.k] === 'string' ? { ...l, name: t.names[l.k] } : l)), ag = againstOf(t);   // (names: { tipsFlow: 'In the patient' } renames a line)
  if (!ag) return ls;
  const l = ls[0], ags = againstsOf(t), of = (/** @type {{ of?: string | null }} */ a) => (a.of ? lineMeta(a.of) : l);   // (a sweep may draw another reading, of)
  if (ownIsRef(t)) return [{ ...l, name: ag.own, c: '--text-3', ref: true }, ...ags.map((a, j) => ({ ...of(a), name: a.label, c: AG_C[j] }))];
  // (A dashed sweep (dash: true, the state after a change, named in the key row by styles) of the same reading keeps the own line's colour:
  // the colour says which reading, the dashes which state.)
  const cOf = (/** @type {{ dash?: boolean, of?: string | null }} */ a, /** @type {string} */ c) => (a.dash && !a.of ? l.c : c);
  if (ags.length > 1) return [{ ...l, name: ag.own }, ...ags.map((a, j) => ({ ...of(a), name: a.label, dash: a.dash, c: cOf(a, [l.c === '--tr-hv' ? '--tr-pv' : '--tr-hv', '--tr-cav'][j]) }))];
  return [{ ...l, name: ag.own }, { ...of(ags[0]), name: ag.label, dash: ags[0].dash, c: cOf(ags[0], l.c === '--tr-hv' ? '--tr-pv' : '--tr-hv') }];
}
/** With against, the key row's names for the solid and the dashed lines (styles: ['GRS open', 'GRS closed']), or null. */
export const stylesOf = (/** @type {CurveTool} */ t) => (againstOf(t) && Array.isArray(t.styles) && t.styles.length === 2 && t.styles.every((x) => typeof x === 'string' && x) ? t.styles : null);
/** The name the key row and the cut-offs carry when sweeps draw different readings: the slide's `reading`, else the first's own. */
export const readingName = (/** @type {CurveTool} */ t) => (typeof t?.reading === 'string' && t.reading ? t.reading : lineMeta(curveLines(t)[0]).name);
/** Readings that are no patient's but a bench's (the stent's tube alone, fixed pressure across it): drawn dashed in their reading's colour, the dashes saying which state. */
const DASHED = new Set(['tipsBench', 'dipsBench']);
/** A reading's name, unit, decimals, scale and colour (from its tile). */
export function lineMeta(/** @type {string} */ k, j = 0) {
  const tl = /** @type {TileLike} */ (TILE[k] || LINE_ONLY[/** @type {keyof typeof LINE_ONLY} */ (k)] || {});
  return { k, name: (tl.bp ? tl.meanN : /** @type {number} */ (tl.t?.length) <= 14 ? tl.t : tl.n || tl.t) || k,
    unit: tl.u || '', d: tl.d ?? 1, x: tl.x ?? 1, c: COLOR[k] || PLACE[j] || PLACE[0], ...(DASHED.has(k) ? { dash: true } : null) };
}
/** The x axis's words, unit, decimals and scale. */
export function axisMeta(/** @type {CurveTool} */ t) {
  const xk = xKeyOf(t);
  if (xk) { const m = lineMeta(xk); return { name: t.label || numName(xk) || m.name, unit: t.unit ?? m.unit, d: m.d, x: m.x, k: xk }; }
  const p = PARAM[/** @type {string} */ (t.param)] || /** @type {[string?, string?, number?, number?]} */ ([]);
  return { name: t.label || p[0] || pathOf(t.param).at(-1) || '', unit: t.unit ?? p[1] ?? '', d: p[2] ?? (curveXs(t).some((x) => x % 1) ? 1 : 0), x: p[3] ?? 1 };
}
const valOf = (/** @type {State | undefined} */ s, /** @type {LineMeta} */ l) => (Number.isFinite(s?.fp?.[l.k]) ? /** @type {number} */ (/** @type {State} */ (s).fp[l.k]) * l.x : null);
/** The series: { xs, ys: [[…] per line] } in shown units, from the run's states (null where a point failed). With x, also lx: each
 *  line's own xs, every line in order of x (a point with no reading left out). */
export function curveSeries(/** @type {CurveTool} */ t, /** @type {State[] | null} */ states) {
  const ls = curveLines(t).map(lineMeta), ax = axisMeta(t), ags = againstsOf(t), xk = xKeyOf(t);
  const n = xk && Array.isArray(t.points) ? Math.min(MAX_PTS, t.points.length) : curveXs(t).length, sweeps = 1 + ags.length;
  if (!n || !Array.isArray(states) || states.length !== n * sweeps) return null;
  const part = (/** @type {number} */ h) => states.slice(h * n, (h + 1) * n);
  const yss = ags.length ? Array.from({ length: sweeps }, (_, h) => {
    const l = h && ags[h - 1].of ? lineMeta(/** @type {string} */ (ags[h - 1].of)) : ls[0]; return part(h).map((s) => valOf(s, l));
  }) : ls.map((l) => states.map((s) => valOf(s, l)));
  if (!xk) return { xs: curveXs(t).map((x) => x * ax.x), ys: yss };
  const xm = lineMeta(xk), own = part(0).map((s) => valOf(s, xm));
  const lxs = yss.map((_, j) => (ags.length ? (j && !ags[j - 1].pair ? part(j).map((s) => valOf(s, xm)) : own) : own));
  const lx = /** @type {number[][]} */ ([]), ys = /** @type {number[][]} */ ([]), tags = /** @type {number[][]} */ ([]), pv = curveXs(t);
  yss.forEach((yv, j) => {
    const pts = yv.map((y, i) => /** @type {[number, number, number]} */ ([lxs[j][i], y, pv[i]])).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)).sort((a, b) => a[0] - b[0]);
    lx.push(pts.map((p) => p[0])); ys.push(pts.map((p) => p[1])); tags.push(pts.map((p) => p[2]));
  });
  return { xs: lx[0], ys, lx, ...(t.pointTag && !Array.isArray(t.points) ? { tags } : null) };
}

// ── Scales ──
const NICE = [1, 2, 2.5, 5, 10];
export const niceStep = (/** @type {number} */ raw) => {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(1e-9, raw)))); return /** @type {number} */ (NICE.find((s) => s * p >= raw - 1e-9)) * p;
};
const ticksOf = (/** @type {number} */ lo, /** @type {number} */ step, /** @type {number} */ n) => Array.from({ length: n }, (_, k) => +(lo + k * step).toPrecision(8));
/** A reading's cut-offs in shown units, each with its rating ('mid', 'hi'), from its tile's scale bar. */
export function cutsOf(/** @type {string} */ k) {
  const s = SCALE[k], x = TILE[k]?.x ?? 1;
  if (!s || !RATE[k]) return [];
  // (A cut-off takes the worse of the two ratings either side of it: 12 mmHg starts the PPG's red, 55 % ends the liver flow's. Each side is read past the
  // printed step, SIDE: a reading is rated as it prints (I-04, 4 Dec), so a hair either side of 5 prints "5.0" on both and would find no line there.)
  const SIDE = 0.6;
  const rate = (/** @type {number} */ v) => RATE[k](v / x, { asc: 1e9 })[0],
    worse = (/** @type {string | null} */ a, /** @type {string | null} */ b) => (a === 'hi' || b === 'hi' ? 'hi' : a === 'mid' || b === 'mid' ? 'mid' : null);
  return /** @type {Cut[]} */ (s[2].map((c) => ({ v: c, rate: worse(rate(c - SIDE), rate(c + SIDE)) })).filter((c) => c.rate));
}
const PRESSURE = new Set(['ppg', 'pv', 'hvpg', 'whvp', 'fhvp', 'sin', 'ivc', 'ra']);
/** The first line's scale: a pressure from zero (so a rise keeps its true size), up to a cut-off that lies close above its
 *  values (so its band shows); any other reading on a tight scale around its values. About four steps. */
export function leftScale(/** @type {string} */ k, /** @type {(number | null | undefined)[]} */ vals, most = 7,
  /** @type {number[]} */ must = [], loose = false) {
  const v = /** @type {number[]} */ (vals.filter(Number.isFinite));
  if (!v.length) return { min: 0, max: 1, ticks: [0, 1] };
  let a = Math.min(...v), b = Math.max(...v);
  // (A size that barely moves is drawn from zero, as a pressure is: Pregnancy 3 and 9 plotted a varix of 3.40 to 3.44 mm on a tight scale, a 0.04 mm change as a full rise.
  // One that moves a good deal keeps its tight scale.)
  const flatSize = (k === 'varix' || k === 'gv') && b - a < 0.25 * Math.abs(b);
  if (PRESSURE.has(k) || flatSize) {
    a = 0;
    for (const c of cutsOf(k)) if (c.v > b && c.v <= b * 1.6) b = c.v;
  }
  if (b - a < 1e-6) { b = a + Math.max(1, Math.abs(a) * 0.2); }
  // (Of the nice steps giving three to six gaps and at most `most` numbers (seven, fewer on a short chart), the one whose top wastes least above the values
  // while leaving a little room over them for a cut-off's name: 0 to 25 for an HVPG of 22, not 0 to 30. Whole numbers win
  // over halves when the range is wide.)
  // (With must, the cut-offs inside the values that a chart wants as numbers on the axis: a scale holding every one of them wins, halves
  // allowed when one of them is a half.)
  const want = must.filter((c) => c >= a - 1e-9 && c <= b + 1e-9), half = want.some((c) => Math.abs(c - Math.round(c)) > 1e-9);
  let best = /** @type {{ score?: number, ticks: number[] } | null} */ (null);
  for (const gaps of [3, 4, 5, 6]) {
    const bh = b + 0.06 * (b - a), step = niceStep((b - a) / gaps), lo = Math.floor(a / step + 1e-9) * step, n = Math.max(2, Math.ceil((bh - lo) / step - 1e-9) + 1);
    const top = lo + step * (n - 1), waste = (top - b) / (b - a);
    if (n > most) continue;
    const held = want.filter((c) => Math.abs((c - lo) / step - Math.round((c - lo) / step)) < 1e-6).length;
    const score = waste + (b - a >= 4 && step % 1 && !half ? 0.5 : 0) + 0.6 * (want.length - held);
    if (!best || score < /** @type {number} */ (best.score) + 1e-9) best = { score, ticks: ticksOf(lo, step, n) };   // (a tie goes to more numbers)
  }
  // (loose: cut-offs no even scale can hold (ascites 1.5 and 5) are the numbers themselves, the baseline and then each cut-off, uneven, the top a
  // half over the values: 0, 1.5, 5 on a scale to 6.)
  if (loose && want.length && want.some((c) => !best?.ticks.some((v) => Math.abs(v - c) < 1e-6))) {
    const st = niceStep((b - a) / 4), lo = a >= 0 && a <= (b - a) / 3 ? 0 : +(Math.floor(a / st + 1e-9) * st).toPrecision(8),
      top = Math.max(+/** @type {number} */ (want.at(-1)), Math.ceil((b + 0.05 * (b - a)) * 2 - 1e-9) / 2);
    if (lo < want[0] - 1e-9) return { min: lo, max: top, ticks: [lo, ...want] };
  }
  // (A chart too short for any of them: the next nice steps up, until the numbers fit.)
  for (let step = niceStep((b - a) / 2); !best; step = niceStep(step * 1.01)) {
    const lo = Math.floor(a / step + 1e-9) * step, n = Math.max(2, Math.ceil((b + 0.06 * (b - a) - lo) / step - 1e-9) + 1);
    if (n <= Math.max(2, most)) best = { ticks: ticksOf(lo, step, n) };
  }
  return { min: best.ticks[0], max: /** @type {number} */ (best.ticks.at(-1)), ticks: best.ticks };
}
/** The second line's scale, with as many ticks as the first (so they share its gridlines), around its own values. */
export function rightScale(/** @type {(number | null | undefined)[]} */ vals, /** @type {number} */ n) {
  const v = /** @type {number[]} */ (vals.filter(Number.isFinite));
  let a = v.length ? Math.min(...v) : 0, b = v.length ? Math.max(...v) : 1;
  if (b - a < 1e-6) { a -= 1; b += 1; }
  for (let step = niceStep((b - a) / Math.max(1, n - 1)); ; step = niceStep(step * 1.01)) {
    const lo = Math.max(a >= 0 ? 0 : -Infinity, Math.floor(a / step + 1e-9) * step);
    if (lo + step * (n - 1) >= b - 1e-9) return { min: lo, max: +(lo + step * (n - 1)).toPrecision(8), ticks: ticksOf(lo, step, n) };
  }
}
/** The x axis's ticks: its two ends and nice steps between, at most `most` of them. */
/** A nice step an axis printed to `d` decimals can show exactly: a whole number (at least 1) for d 0 (the 2.5 step printed 72.5, 75, 77.5, 80 as 73, 75, 78, 80: 4 Dec 2026, the shunted-share axis),
 *  a multiple of 1/10^d for d 1 or more (the 0.25 step on a one-decimal axis printed 3.75 as "3.8" and 4.25 as "4.3": Bleed 72 h 5, blood volume, 15 Dec 2026). Any step when d is null. */
/** @param {number} raw @param {number|null} [d] */
export function wholeStep(raw, d = null) {
  let s = niceStep(raw);
  if (d === 0) { s = Math.max(1, s); while (Math.abs(s - Math.round(s)) > 1e-9) s = niceStep(s * 1.01); }
  else if (d != null && d > 0) { const k = 10 ** d; s = Math.max(1 / k, s); while (Math.abs(s * k - Math.round(s * k)) > 1e-6) s = niceStep(s * 1.01); }
  return s;
}
/** @param {number} a @param {number} b @param {number} [most] @param {number|null} [d] */
export function xTicks(a, b, most = 6, d = null) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  for (let step = wholeStep((hi - lo) / Math.max(1, most - 1), d); ; step = wholeStep(step * 1.01, d)) {
    const t = []; for (let x = Math.ceil(lo / step - 1e-9) * step; x <= hi + 1e-9; x += step) t.push(+x.toPrecision(8));
    if (t.length <= most) return t;
  }
}
// (one axis, one count of decimals: src/ui/charts/axes.ts tickDecimals / axisNumber)
export const tickDec = tickDecimals;
const dec = (/** @type {Scale} */ sc) => tickDecimals(sc.ticks);
export const axisTick = axisNumber;
/** A number that is its own thing, not one of an axis's ticks: a whole number stays whole whatever the decimals given (0, 5, 10, not 0.0, 5.0, 10.0). */
export const fmtTick = (/** @type {number} */ v, /** @type {number} */ d) => fmt(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : d);
// (a word's width as Inter draws it, laid out before it is drawn: measure(), never a guess from its letter count; lint rule guessed-text-width)
/** @type {(t: unknown, f: number, b?: unknown) => number} */
const cw = (t, f, b) => measure(String(t), f, b ? 700 : 500);
/** The x axis's name as written under the numbers: the unit after it unless the name already holds it. */
// (The unit counts as held when it stands in the name as a word of its own: "Blood volume" holds no "L", though the letter is in it: Variceal bleed 17, 16 Nov 2026.)
const holds = (/** @type {string} */ name, /** @type {string} */ unit) => new RegExp(`(^|[^A-Za-z])${unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z])`, 'i').test(name);
export const xAxisName = (/** @type {Pick<AxisMeta, 'name' | 'unit'>} */ ax) => (ax.unit && ax.unit !== '×' && !holds(ax.name, ax.unit) ? `${ax.name}, ${ax.unit}` : ax.name);
/** An axis named by an abbreviation is written out as the app defines it ("HVPG (wedged − free), mmHg"), so the axis reads plainly to
 *  anyone: the x axis's meta with its words spelled out (the same object when there is nothing to add). */
const X_SPELT = /** @type {Record<string, string>} */ ({ hvpg: 'HVPG (wedged − free)', ppg: 'PPG (PV − IVC)', shunt: 'Shunted share of the blood' });
export const spellAxis = (/** @type {AxisMeta} */ ax) => (X_SPELT[/** @type {string} */ (ax.k)] ? { ...ax, name: X_SPELT[/** @type {string} */ (ax.k)] } : ax);
/** The name a cut-off on the x reading goes by on the chart, or '': the HVPG 10 line is the CSPH line ("CSPH ≥10"). */
/** What an unnamed cut-off line of a reading marks, in the app's own words ("High >10"), or '' for the reading's name and number: the portal vein
 *  pressure's two lines are the tile's bands (pressure-cuts.js), a bare "Portal 10" says nothing of them (Variceal bleed 17, 16 Nov 2026). */
export const cutWords = (/** @type {string} */ k, /** @type {number} */ v) =>
  (k === 'pv' ? (Math.abs(v - PV_CUTS.amber) < 1e-6 ? `${PV_WORDS.caution} >${v}` : Math.abs(v - PV_CUTS.red) < 1e-6 ? `${PV_WORDS.danger} ≥${v}` : '') : '');
export const xCutName = (/** @type {string | undefined} */ k, /** @type {number} */ v) => (k === 'hvpg' && Math.abs(v - HVPG_CUTS.red) < 1e-6 ? HVPG_WORDS.danger[0] : '');
/** The x axis's numbers and where its name stands (his G2 look, 27 Oct: the name on the numbers' row, as the planes' x name is, so the plot gains
 *  the row it had of its own). The name takes the widest stretch between the numbers (each 6 px clear, and 8 px in from the panel's edges) when it
 *  fits there with at least three numbers kept: the most numbers that leave it room, `most` at the most. { xt, nameAt }: nameAt the name's centre
 *  in px, null where it fits nowhere (it then stands on a row of its own under the numbers, centred, with the numbers `most` at the most). */
export function xAxisRow(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ L, /** @type {number} */ R, /** @type {number} */ w,
  /** @type {number} */ f, /** @type {Omit<AxisMeta, 'x' | 'k'>} */ ax, /** @type {number} */ most, last = false, paper = false) {
  const nameW = cw(xAxisName(ax), f, 1), at = (/** @type {number} */ v) => L + (R - L) * (v - x0) / ((x1 - x0) || 1),
    gap = paper ? Math.round(1.6 * f) : Math.max(6, Math.round(0.9 * f));
  // (clear of each number by most of a letter's height: 6 px had the name touching the 0 and the 25; on paper by a word's space and more: it read jammed between the numbers, circulation 15)
  // (the widest gap between the numbers ts that holds the name, as its middle; null where none does)
  const nameIn = (/** @type {number[]} */ ts) => {
    const td = tickDec(ts), boxes = ts.map((v) => { const x = at(v), tw = cw(axisTick(v, td), f); return x <= L + 1 ? [x, x + tw] : x >= R - 1 ? [x - tw, x] : [x - tw / 2, x + tw / 2]; });
    let best = null;
    for (const [a, b] of [...boxes.map((q, i) => [i ? boxes[i - 1][1] + gap : 8, q[0] - gap]), [/** @type {number[]} */ (boxes.at(-1))[1] + gap, w - 8]]) {
      if (b - a >= nameW && (!best || b - a > best[1] - best[0])) best = [a, b];
    }
    return best ? (best[0] + best[1]) / 2 : null;
  };
  for (let m = most; m >= 3; m--) {
    const ts = xTicks(x0, x1, m, ax.d);
    if (ts.length < 3) continue;
    const nameAt = nameIn(ts);
    if (nameAt != null) return { xt: ts, nameAt };
  }
  // (the last try of a crowded chart, curve/frame.ts LAST_NEAR: the two ends and a whole-number middle, 0, 30, 60, where no nice step leaves the name room)
  const mid = (x0 + x1) / 2, ends = [x0, mid, x1], endsAt = last && Number.isInteger(mid) ? nameIn(ends) : null;
  if (endsAt != null) return { xt: ends, nameAt: endsAt };
  return { xt: xTicks(x0, x1, most, ax.d), nameAt: null };
}

// ── Where words go: clear of the lines, the cut-offs, the axes and each other ──
/** @typedef {{ x: number, y: number, anchor: Cand['anchor'], box: number[], lead: number[]|null, n: number, d: number, cross: number, cost: number, at?: Cand }} Placed */
const hitBox = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
/**
 * Whether the segment p–q crosses or touches the box [x0, y0, x1, y1] (Liang–Barsky).
 * @param {number[]} seg
 * @param {number[]} box
 */
export function segHits([x1, y1, x2, y2], [bx0, by0, bx1, by1]) {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  for (const [p, q] of [[-dx, x1 - bx0], [dx, bx1 - x1], [-dy, y1 - by0], [dy, by1 - y1]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
/** How badly a box [x0, y0, x1, y1] lands: on a horizontal line ({ y, x0, x1, w }) its weight w (1 if unset), on a data
 *  line's segment its weight w (2 if unset), on other words boxW (3 unless the caller asks for more), outside the bounds 10. A line with side (the y of the ring
 *  the word names) also costs 20 when the word's middle is across it from that ring: a value over a cut-off it is under
 *  reads as the wrong side of it. */
export function boxScore(/** @type {number[]} */ b, /** @type {Obstacles} */ { lines = [], segs = [], boxes = [], bounds = null, boxW = 3, segPad = 0 }) {
  let n = 0;
  if (bounds && (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3])) n += 10;
  for (const l of lines) {
    if (l.y > b[1] - 3 && l.y < b[3] + 3 && l.x0 < b[2] && b[0] < l.x1) n += l.w ?? 1;   // (and 3 px clear of a line)
    if (l.side != null && ((b[1] + b[3]) / 2 - l.y) * (l.side - l.y) < 0) n += 20;
  }
  const sb = segPad ? [b[0], b[1] - segPad, b[2], b[3] + segPad] : b;   // (segPad: clear air above and below the word that a data line must keep)
  for (const sg of segs) if (segHits(sg, sb)) n += sg.w ?? 2;
  for (const o of boxes) if (hitBox(b, o)) n += boxW;   // (boxW: what a word on a word costs; the cut-off names ask 8, so they lose to a spot that crosses a gridline or a data line)
  return n;
}
/** A word's place: of the candidates ({ x, y, anchor }, in order of liking), the first that lands on the fewest things.
 *  w: its width, fs: its type size. With near ({ x, y, k }) a spot also costs k for each unit of its box's distance from
 *  that point, so a word strays from what it names only to get clear of something that counts more. With obstacles.inside
 *  ([x0, y0, x1, y1], the drawing's own edges) no word ever leaves it: a spot that would is slid back in before it is
 *  weighed, so it lands on what is there instead. Returns the candidate with its box and n, what it lands on.
 *  @template {Cand} C @param {{ x: number, y: number, k: number, hard?: boolean } | null} [near] */
export function placeWord(/** @type {C[]} */ cands, /** @type {number} */ w, /** @type {number} */ fs,
  /** @type {Obstacles} */ obstacles, near = null) {
  let best = /** @type {(C & { box: number[], n: number, cost: number }) | null} */ (null);
  const lim = obstacles.inside;
  for (let c of cands) {
    let x0 = c.anchor === 'end' ? c.x - w : c.anchor === 'middle' ? c.x - w / 2 : c.x;
    if (lim) {
      const dx = clamp(x0 - 3, lim[0], Math.max(lim[0], lim[2] - w - 6)) - (x0 - 3);
      const dy = clamp(c.y - 0.85 * fs - 1, lim[1], Math.max(lim[1], lim[3] - 1.15 * fs - 2)) - (c.y - 0.85 * fs - 1);
      if (dx || dy) { c = { ...c, x: c.x + dx, y: c.y + dy }; x0 += dx; }
    }
    const box = [x0 - 3, c.y - 0.85 * fs - 1, x0 + w + 3, c.y + 0.3 * fs + 1];   // (with room for a line's stroke and a g's tail)
    const n = boxScore(box, obstacles);
    // (near.hard: a spot that lands on anything loses to any that lands on nothing, however far that one is.)
    const cost = (near?.hard && n ? 1e3 : 0) + n + (near ? near.k * Math.hypot(Math.max(0, box[0] - near.x, near.x - box[2]), Math.max(0, box[1] - near.y, near.y - box[3])) : 0);
    if (!best || cost < best.cost) best = { ...c, box, n, cost };
    if (!near && n === 0) break;
  }
  return /** @type {NonNullable<typeof best>} */ (best);   // (null only for no candidates)
}

/**
 * Whether the segments a–b and c–d cross (end to end of each, not just touching).
 * @param {number[]} ab
 * @param {number[]} cd
 */
const segsCross = ([ax, ay, bx, by], [cx, cy, dx, dy]) => {
  const o = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ qx, /** @type {number} */ qy,
    /** @type {number} */ rx, /** @type {number} */ ry) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0;
};
/** The arrowhead on a walk's step from p to q (points [x, y] in px): a small triangle on the middle of the step, pointing the way he went.
 *  { d, seg }: the path, and a short segment through it for the words to keep off; null when the step is too short to hold it clear of
 *  both dots (dr, a dot's radius). f is the type size, which the head grows with. */
export function walkArrow(/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number} */ dr, /** @type {number} */ f) {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy), k = Math.max(1, f / 12), hl = 9 * k, hw = 4.2 * k;
  if (len < 2 * dr + 2 * hl + 6) return null;
  const ux = dx / len, uy = dy / len, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, n = (/** @type {number} */ v) => v.toFixed(1);
  const tip = [mx + ux * hl / 2, my + uy * hl / 2], bx = mx - ux * hl / 2, by = my - uy * hl / 2;
  return { d: `M${n(tip[0])} ${n(tip[1])}L${n(bx - uy * hw)} ${n(by + ux * hw)}L${n(bx + uy * hw)} ${n(by - ux * hw)}Z`, seg: [bx, by, tip[0], tip[1]] };
}
// (The last try for a name the crowd left no spot, a dot among several nearly on it in a small card: every ten degrees round the dot, not the sixteen angles of the first tries.)
const DOT_ANGLES_FINE = Array.from({ length: 36 }, (_, i) => i * 10);
const DOT_ANGLES = [0, 180, 270, 90, 315, 225, 45, 135, 340, 200, 20, 160, 295, 245, 65, 115];   // (degrees from the right, clockwise on the screen)
/** The names of the dots, each beside its dot: items [{ x, y, w }] (the dot's centre and its name's width), f the type size, half the
 *  dot's clear box (a dot is a box 2 × half wide to every word). Each name takes the nearest spot, round the dot at a few distances and
 *  sixteen angles, that lands on nothing (no word, data line, walk, dot, ring, cut-off, or the chart's edge), and past a short way from
 *  its dot a thin leader joins them; the leader keeps off every other word too. The most hemmed-in dots choose first. A name with no
 *  clear spot is left out (ok: false), never drawn over something. Returns, in item order, { x, y, anchor, box, lead, ok, cross } (cross:
 *  how many lines its leader crosses, weighted). */
export function placeDotNames(/** @type {DotItem[]} */ items, /** @type {number} */ f, /** @type {number} */ half, /** @type {Obstacles} */ ob) {
  const boxes = [...(ob.boxes || [])], segs = [...(ob.segs || [])], lim = ob.inside, out = /** @type {DotName[]} */ (new Array(items.length));
  const o = half + 3, gap = half + 4;   // (the word's padded box starts at the dot's box; a leader past a short way)
  const spotsOf = (/** @type {DotItem} */ it, fine = false) => {
    const cs = /** @type {Cand[]} */ ([]);
    for (const r of [o, o + 0.7 * f, o + 1.5 * f, o + 2.5 * f, o + 3.6 * f, o + 5 * f, o + 7 * f, o + 9.5 * f, o + 12.5 * f]) for (const a of fine ? DOT_ANGLES_FINE : DOT_ANGLES) {
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), px = it.x + r * c, py = it.y + r * s;
      const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle';
      cs.push({ x: px, y: s > 0.35 ? py + 0.9 * f : s < -0.35 ? py - 0.2 * f : py + 0.35 * f, anchor });
    }
    return cs;
  };
  const trial = (/** @type {DotItem} */ it, /** @type {Cand} */ c, /** @type {number[][]} */ bx, /** @type {Seg[]} */ sg, tight = 0) => {
    let x0 = c.anchor === 'end' ? c.x - it.w : c.anchor === 'middle' ? c.x - it.w / 2 : c.x, y = c.y;
    if (lim) {
      const dx = clamp(x0 - 3, lim[0], Math.max(lim[0], lim[2] - it.w - 6)) - (x0 - 3), dy = clamp(y - 0.85 * f - 1, lim[1], Math.max(lim[1], lim[3] - 1.15 * f - 2)) - (y - 0.85 * f - 1);
      x0 += dx; y += dy;
    }
    const pd = 3 - 2 * tight, box = [x0 - pd, y - 0.85 * f - 1 + 0.2 * f * tight, x0 + it.w + pd, y + 0.3 * f + 1 - 0.1 * f * tight], rect = [x0, y - 0.8 * f, x0 + it.w, y + 0.25 * f];
    const qx = clamp(it.x, rect[0], rect[2]), qy = clamp(it.y, rect[1], rect[3]), d = Math.hypot(qx - it.x, qy - it.y);
    const lead = d > gap ? [it.x + (qx - it.x) / d * (half - 1), it.y + (qy - it.y) / d * (half - 1), qx, qy] : null;
    let n = boxScore(box, { ...ob, boxes: bx, segs: sg });
    // (A leader may not run across another word, and each line it crosses costs a little: a data line or another leader a bit more
    // than the upright cut-off line.)
    let cross = 0;
    if (lead) {
      for (const b of bx) if (segHits(lead, b) && !hitBox(b, [it.x - half, it.y - half, it.x + half, it.y + half])) n += 3;
      for (const q of sg) if (q.w !== 3 && segsCross(lead, q)) cross += q.w === 5 ? 0.4 : 0.8;
    }
    return { x: x0, y, anchor: 'start', box, lead, n, d, cross };
  };
  const hemmed = items.map((it) => spotsOf(it).filter((c) => trial(it, c, boxes, segs).n === 0).length);
  items.map((_, i) => i).sort((a, b) => hemmed[a] - hemmed[b] || a - b).forEach((i) => {
    const it = items[i];
    /** @type {Placed|null} */
    let best = null;
    for (const c of spotsOf(it)) {
      const t = trial(it, c, boxes, segs), cost = (t.n ? 1e3 + t.n : 0) + t.d + (t.lead ? 0.6 * f : 0) + t.cross * f;
      if (!best || cost < best.cost) best = { ...t, cost, anchor: c.anchor, at: c };
    }
    const ok = !!best && best.n === 0;
    // (Drawn from its left edge, middle or right edge as its spot says; x is the text's anchor point.)
    const pick = /** @type {Placed} */ (best);
    const ax = pick.anchor === 'end' ? pick.box[2] - 3 : pick.anchor === 'middle' ? (pick.box[0] + pick.box[2]) / 2 : pick.box[0] + 3;
    out[i] = { x: ax, y: pick.y, anchor: pick.anchor, box: pick.box, lead: ok ? pick.lead : null, ok, cross: pick.cross };
    if (ok) { boxes.push(pick.box); if (pick.lead) segs.push(Object.assign([...pick.lead], { w: 2 })); }
  });
  // (A name the crowd left no clear spot gets one more try with the padding round words and dots drawn in to a point: close, but clear.)
  const shrink = (/** @type {number[]} */ b) => [b[0] + 2, b[1] + 2, b[2] - 2, b[3] - 2];
  out.forEach((q, i) => {
    if (q.ok) return;
    const it = items[i], bx = boxes.map(shrink), sg = segs;
    let best = null;
    for (const c of spotsOf(it, true)) {
      const t = trial(it, c, bx, sg, 1), cost = (t.n ? 1e3 + t.n : 0) + t.d + (t.lead ? 0.6 * f : 0) + t.cross * f;
      if (!best || cost < best.cost) best = { ...t, cost, anchor: c.anchor };
    }
    if (!best || best.n) return;
    const ax = best.anchor === 'end' ? best.box[2] - 1 : best.anchor === 'middle' ? (best.box[0] + best.box[2]) / 2 : best.box[0] + 1;
    out[i] = { x: ax, y: best.y, anchor: best.anchor, box: best.box, lead: best.lead, ok: true, cross: best.cross };
    boxes.push(best.box); if (best.lead) segs.push(Object.assign([...best.lead], { w: 2 }));
  });
  uncross(items, out, half);
  return out;
}
/** Leaders that cross are untangled the way a label maker does it: two names of one width swap places (each leader then runs to the
 *  other's spot), which shortens both and uncrosses them; kept only when no leader crosses more than before. Mutates out. */
function uncross(/** @type {DotItem[]} */ items, /** @type {DotName[]} */ out, /** @type {number} */ half) {
  const leadTo = (/** @type {DotItem} */ it, /** @type {number[]} */ b, /** @type {number} */ w) => {
    const rect = [b[0] + 3, b[1] + 1 + 0.05 * (b[3] - b[1]), b[0] + 3 + w, b[3] - 1 - 0.05 * (b[3] - b[1])];
    const qx = clamp(it.x, rect[0], rect[2]), qy = clamp(it.y, rect[1], rect[3]), d = Math.hypot(qx - it.x, qy - it.y);
    return d > half + 4 ? [it.x + (qx - it.x) / d * (half - 1), it.y + (qy - it.y) / d * (half - 1), qx, qy] : null;
  };
  const crossings = () => {
    let n = 0; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++)
      if (out[i]?.lead && out[j]?.lead && segsCross(/** @type {number[]} */ (out[i].lead), /** @type {number[]} */ (out[j].lead))) n++; return n;
  };
  const len = (/** @type {number[] | null} */ l) => l ? Math.hypot(l[2] - l[0], l[3] - l[1]) : 0;
  for (let pass = 0; pass < 8; pass++) {
    let changed = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j];
      if (!a?.ok || !b?.ok || !a.lead || !b.lead || !segsCross(a.lead, b.lead) || Math.abs(items[i].w - items[j].w) > 1.5) continue;
      const before = crossings(), la = leadTo(items[i], b.box, items[i].w), lb = leadTo(items[j], a.box, items[j].w);
      const keep = [a, b];
      out[i] = { ...b, lead: la, cross: 0 }; out[j] = { ...a, lead: lb, cross: 0 };
      if (crossings() < before && len(la) + len(lb) <= len(a.lead) + len(b.lead) + 1e-6) changed = true;
      else { out[i] = keep[0]; out[j] = keep[1]; }
    }
    if (!changed) break;
  }
}

/** The x the slide's case sits at, and each line's value there (shown units): from the live params and fingerprint while a
 *  what-if slider or compare button drives the model, else the slide's own. */
export function ringAt(/** @type {CurveTool} */ t, /** @type {unknown} */ params, /** @type {Fp | undefined} */ fp) {
  // (ring: false: the slide marks no case of its own, so no ring on any line.)
  if (t?.ring === false) return { x: null, ys: drawnLines(t).map(() => null) };
  const ax = axisMeta(t), xk = xKeyOf(t), x = /** @type {number | null | undefined} */ (xk ? fp?.[xk] : getAt(params, /** @type {string} */ (t.param)));
  const ys = curveLines(t).map((k) => (Number.isFinite(fp?.[k]) ? /** @type {number} */ (/** @type {Fp} */ (fp)[k]) * lineMeta(k).x : null));
  // (With against the other lines' rings are read from their curves; the diagonal has none.)
  const n = drawnLines(t).length;
  return { x: Number.isFinite(+/** @type {number} */ (x)) && x !== null ? +/** @type {number} */ (x) * ax.x : null, ys: againstOf(t) ? [ownIsRef(t) ? null : ys[0], ...Array(n - 1).fill(null)] : ys };
}

/** Whether params are the slide's own (base) with only the curve's setting moved: then the case sits on the curve. */
export function onCurve(/** @type {CurveTool} */ t, /** @type {unknown} */ params, /** @type {unknown} */ base) {
  if (!params || !base || !t.param || Array.isArray(t.points) || +/** @type {number} */ (t.days) > 0 || patientOf(t) || overScope(t)) return false;
  if (!safeParamPath(t.param)) return false;
  const a = /** @type {Tree} */ (structuredClone(params)), keys = pathOf(t.param);
  let at = a;
  for (const k of keys.slice(0, -1)) { if (!ownKey(at, k) || !at[k] || typeof at[k] !== 'object') return false; at = /** @type {Tree} */ (at[k]); }
  at[/** @type {string} */ (keys.at(-1))] = getAt(base, t.param);
  if (keys.length === 2 && (keys[0] === 'tips' || keys[0] === 'dips') && keys[1] === 'd') at.on = getAt(base, `${keys[0]}.on`);
  return JSON.stringify(a) === JSON.stringify(base);
}
const lerpAt = (/** @type {number[]} */ xs, /** @type {(number | null)[]} */ ys, /** @type {number} */ x) => {
  if (!(x >= xs[0] && x <= /** @type {number} */ (xs.at(-1)))) return null;
  let i = 1; while (i < xs.length - 1 && xs[i] < x) i++;
  const u = (x - xs[i - 1]) / ((xs[i] - xs[i - 1]) || 1);
  return Number.isFinite(ys[i - 1]) && Number.isFinite(ys[i])
    ? /** @type {number} */ (ys[i - 1]) + (/** @type {number} */ (ys[i]) - /** @type {number} */ (ys[i - 1])) * u : null;
};
/** Each line's value on the curve at x (shown units), read between its two nearest points (with lx, each on its own xs). */
export function curveAt(/** @type {SeriesLike} */ ser, /** @type {number | null} */ x) {
  if (ser.lx) return ser.ys.map((ys, j) => lerpAt(/** @type {number[][]} */ (ser.lx)[j], ys, /** @type {number} */ (x)));
  const xs = ser.xs;
  if (!(/** @type {number} */ (x) >= xs[0] && /** @type {number} */ (x) <= /** @type {number} */ (xs.at(-1)))) return null;
  return ser.ys.map((ys) => lerpAt(xs, ys, /** @type {number} */ (x)));
}

/** An x axis round a reading's values: nice numbers just outside them, about five steps (from zero for a reading that is never
 *  below it, when zero lies within a third of the range again). from/to (shown units) set either end. */
/** @param {number[]} vals @param {number|null} [from] @param {number|null} [to] @param {number|null} [d] */
export function xDomain(vals, from = null, to = null, d = null) {
  const v = vals.filter(Number.isFinite);
  let a = v.length ? Math.min(...v) : 0, b = v.length ? Math.max(...v) : 1;
  if (b - a < 1e-6) { a -= 1; b += 1; }
  const step = wholeStep((b - a) / 5, d);
  let lo = Math.floor(a / step + 1e-9) * step, hi = Math.ceil(b / step - 1e-9) * step;
  if (a >= 0 && lo > 0 && lo <= (hi - lo) / 3 + 1e-9) lo = 0;
  return [from !== null && Number.isFinite(+from) ? +from : +lo.toPrecision(8), to !== null && Number.isFinite(+to) ? +to : +hi.toPrecision(8)];
}
/** The first line's cut-offs: its tile's (cutsOf), or the slide's list (each with its rating from the tile), or none. */
export function yCutsOf(/** @type {CurveTool} */ t, /** @type {string} */ k) {
  if (t.cuts === false) return [];
  const all = cutsOf(k);
  if (!Array.isArray(t.cuts)) return all;
  return t.cuts.filter(Number.isFinite).map((v) => all.find((c) => Math.abs(c.v - v) < 1e-6) || { v, rate: 'mid' });
}
/** The x reading's cut-offs (xCuts: a list, or true for its tile's), each with its rating. */
export function xCutsOf(/** @type {CurveTool} */ t) {
  const k = xKeyOf(t);
  if (!k || !t.xCuts) return [];
  const all = cutsOf(k);
  return t.xCuts === true ? all : /** @type {number[]} */ ([]).concat(t.xCuts).filter(Number.isFinite).map((v) => all.find((c) => Math.abs(c.v - v) < 1e-6) || { v, rate: 'mid' });
}
/** The zone's top edge from x0 to x1 (shown units): y = max(under, x less fall %), its corner where the two meet. */
export function zoneEdge(/** @type {{ fall?: number | string, under?: number | string } | null | undefined} */ z,
  /** @type {number} */ x0, /** @type {number} */ x1) {
  if (!z || !(+/** @type {number} */ (z.fall) >= 0) || !Number.isFinite(+/** @type {number} */ (z.under))) return null;
  const k = 1 - +/** @type {number} */ (z.fall) / 100, yAt = (/** @type {number} */ x) => Math.max(+/** @type {number} */ (z.under), x * k), xs = [x0];
  const xc = k > 0 ? +/** @type {number} */ (z.under) / k : Infinity;
  if (xc > x0 && xc < x1) xs.push(xc);
  xs.push(x1);
  return xs.map((x) => [x, yAt(x)]);
}
/** The other states shown as points: each { slide } or { preset, params?, presetDays?, days? } with its name. */
/** A curve over a setting drawn against a reading (x) that names each step on its own dot ("8 mm"): `pointTag` is the setting's unit. Each is a dot at that step's reading on every
 *  line, made from the series itself (a step has no state of its own to fetch), so the stent width, off the axis once the shunted share is across, is still read on the chart. */
export function tagDots(/** @type {CurveTool} */ t, /** @type {(SeriesLike & { tags?: number[][] }) | null | undefined} */ ser) {
  const xk = xKeyOf(t);
  if (!xk || !t.pointTag || !ser?.tags?.[0]) return [];
  const ls = curveLines(t).map(lineMeta), xm = lineMeta(xk);
  return ser.tags[0].map((v, i) => {
    const fp = { [xk]: /** @type {number[][]} */ (ser.lx)[0][i] / xm.x };
    ls.forEach((l, j) => { const k = /** @type {number[][]} */ (ser.tags)[j].indexOf(v); if (k >= 0) fp[l.k] = /** @type {number} */ (ser.ys[j][k]) / l.x; });
    return { name: `${fmt(v, 0)} ${t.pointTag}`, fp, tag: true };
  });
}
export const dotsOf = (/** @type {CurveTool} */ t) => (xKeyOf(t) ? /** @type {Dot[]} */ ([]).concat(t.dots || [])
  .filter((d) => d && (typeof d.slide === 'string' || typeof d.preset === 'string')).slice(0, 8) : []);
/** The dots joined by a faint line, as lists of indices into dotsOf(t), in order: every dot with `walk: true` on the chart, else
 *  the dots that share a `walk` name (each name its own patient's visits). A walk of one dot draws nothing. */
export function walksOf(/** @type {CurveTool} */ t) {
  const groups = /** @type {Map<string, number[]>} */ (new Map());
  dotsOf(t).forEach((d, i) => {
    const k = t.walk === true ? '' : typeof d.walk === 'string' && d.walk ? d.walk : null;
    if (k !== null) groups.set(k, [...(groups.get(k) || []), i]);
  });
  return [...groups.values()].filter((g) => g.length > 1);
}
/** The steps that work out the dots made from a preset, each from a fresh model. */
export const dotSteps = (/** @type {CurveTool} */ t) => dotsOf(t).filter((d) => !d.slide).map((d) => ({ preset: d.preset, params: d.params, presetDays: d.presetDays, days: d.days, restart: true }));

