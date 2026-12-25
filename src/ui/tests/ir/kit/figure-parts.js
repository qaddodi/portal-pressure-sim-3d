// @ts-check
import { clamp } from '../ir-shims.js';
import { STENT_SITES } from '../../../../engine/hales/portal/topology.js';
import { TRACE_N } from '../../../../engine/hales/portal/stent-trace.js';
import { TR, ten } from '../../../charts/stent/model.ts';
/** How much of each vein is shown either side of the stent (cm) and the length the scale is set for (cm): the stent spans the same width whatever its length. */
export const VEIN_CM = 1.3, REF_CM = 8;
/** The Doppler's three gates, as fractions of the stent (the engine's own: topology.js STENT_SITES). */
export const GATES = [STENT_SITES.proximal, STENT_SITES.mid, STENT_SITES.distal];
/** The chart's gutter for its tick numbers (px), and its height (px) on a narrow and a wide card. */
export const HEAD = 1.2;
export const GUTTER = 24, CHART_H = 190, CHART_H_WIDE = 196, WIDE = 460;

/** @typedef {{ W: number, pxCm: number, k: number, x0: number, x1: number, pvH: number, hvH: number, labY: number, brY: number, cy: number, gateY: number }} FigRows */
/** @typedef {{ heroH: number, chart: boolean, chH: number, cTop: number, titleY: number, plotTop: number, plotBot: number, ladTop: number, pZero: number, h: number }} FigBoxes */
/** @typedef {FigRows & FigBoxes & { [name: string]: number | boolean }} FigLayout */

/** @typedef {{ x0: number, x1: number, W: number } | Record<string, number>} Ends */

/**
 * The figure's rows for a card W px wide: px a cm along, px a mm across, the stent's two ends, the axis, the rows of words and the heights. Written into o.
 * @param {number} W
 * @param {{ labels?: boolean, chart?: boolean }} [opts]
 * @param {FigLayout} [o]
 * @returns {FigLayout}
 */
export function figLayout(W, { labels = true, chart = false } = {}, o = /** @type {FigLayout} */ ({})) {
  o.W = W;
  o.pxCm = W / (REF_CM + 2 * VEIN_CM); o.k = o.pxCm / 10;
  o.x0 = VEIN_CM * o.pxCm; o.x1 = W - VEIN_CM * o.pxCm;
  o.pvH = 12 * o.k; o.hvH = 13 * o.k;   // (the portal vein and the hepatic vein drawn 12 and 13 mm wide, to the stent's scale)
  const half = o.hvH / 2;
  o.labY = labels ? 9 : 0; o.brY = labels ? 21 : 0;
  o.cy = (labels ? 26 : 1) + half;
  o.gateY = o.cy + half + 15;
  o.heroH = labels ? o.gateY + 10 : o.cy + half + 1;
  o.chart = !!chart;
  o.chH = chart ? (W > WIDE ? CHART_H_WIDE : CHART_H) : 0;
  o.cTop = o.heroH + (chart ? 6 : 0);
  // (the velocity plot keeps its top, 18 px under the chart's top, and runs to the foot of the taller box; the pressure ladder, owner's P1 1 Dec 2026, has its own top, zero line and two brackets)
  o.titleY = o.cTop + 6; o.plotTop = o.cTop + 18; o.plotBot = o.cTop + o.chH - 4;
  o.ladTop = o.cTop + 22; o.pZero = o.cTop + o.chH - 4 - 52;
  o.h = o.heroH + (chart ? 6 + o.chH : 0);
  return o;
}
/** The x of a place cm along the path (the stent runs 0 to len): the stent between its two ends, each vein squeezed into what is left either side (the trace's
 *  veins are TR.veinCm long; only the chart draws past the stent's ends, from its gutter g). */
export const xOf = (/** @type {number} */ cm, /** @type {number} */ len, /** @type {Ends} */ L, g = 0) =>
  (cm <= 0 ? L.x0 + ((L.x0 - g) * Math.max(-TR.veinCm, cm)) / TR.veinCm
  : cm >= len ? L.x1 + ((L.W - L.x1) * Math.min(TR.veinCm, cm - len)) / TR.veinCm : L.x0 + ((L.x1 - L.x0) * cm) / Math.max(1e-9, len));
/** The trace's sample at x px (the inverse of xOf with no gutter: the stent's own stretch, each vein squeezed into its side). */
export function sampleAt(/** @type {number} */ x, /** @type {number} */ len, /** @type {Ends} */ L) {
  const cm = x <= L.x0 ? ((x - L.x0) / Math.max(1e-6, L.x0)) * TR.veinCm : x >= L.x1 ? len + ((x - L.x1) / Math.max(1e-6, L.W - L.x1)) * TR.veinCm : ((x - L.x0) / Math.max(1e-6, L.x1 - L.x0)) * len;
  return clamp(Math.round((TRACE_N * (cm + TR.veinCm)) / (len + 2 * TR.veinCm)), 0, TRACE_N);
}
/** The velocity axis's top (cm/s): the first that holds the trace; its three gridlines are its thirds, always round numbers. */
export const V_TOPS = [150, 300, 600, 900, 1200, 1800, 2400, 3000, 4500];
export const vTop = (/** @type {number} */ mx) => V_TOPS.find((t) => t >= mx * 1.08) || 4500;
/** The pressure axis's top (mmHg, absolute): the next multiple of 6 over the portal vein's, so its thirds read 6, 12, 18 or the like. */
export const pTop = (/** @type {number} */ pv) => clamp(Math.ceil((pv + 1 + 1e-9) / 6) * 6, 12, 60);

// The words a figure prints that are made of a number: made once each as they first show (a glide prints many; a frame makes none it printed before).
export const memo = (/** @type {(v: number) => string} */ fmt) => { const m = /** @type {Map<number, string>} */ (new Map());
  return (/** @type {number} */ v) => { const k = Math.round(v * 10); let w = m.get(k);
  if (w === undefined) { if (m.size > 2000) m.clear(); w = fmt(k / 10); m.set(k, w); } return w; }; };   // alloc-rare: a word made the first time its number shows
export const waistWord = (() => { const m = /** @type {Map<number, string>} */ (new Map());
  return (/** @type {number} */ dmm, /** @type {number} */ lcm) => { const k = Math.round(dmm * 10) * 1000 + Math.round(lcm * 10); let w = m.get(k);
  if (w === undefined) { if (m.size > 2000) m.clear(); w = `Waist ${ten(dmm)} mm × ${ten(lcm)} cm`; m.set(k, w); } return w; }; })();   // alloc-rare: made when first met
export const mmWord = memo((v) => `${ten(v)} mm`);
export const dpWord = memo((v) => `Across stent ${ten(v)}`);
export const ppgWord = memo((v) => `PPG ${ten(v)}`);
export const usualWord = (() => { const m = /** @type {Map<number, string>} */ (new Map());
  return (/** @type {number} */ lo, /** @type {number} */ hi) => { const k = Math.round(lo) * 10000 + Math.round(hi); let w = m.get(k);
  if (w === undefined) { w = `usual ${Math.round(lo)}–${Math.round(hi)}`; m.set(k, w); } return w; }; })();   // alloc-rare: made when first met

