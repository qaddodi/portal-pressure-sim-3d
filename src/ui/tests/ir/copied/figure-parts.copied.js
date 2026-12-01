// Copied from the 2D app at b3058ef3 (tips-figure.js, its layout and axes). Kept here since 28 Nov 2026: edit this file directly.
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
export const GUTTER = 24, CHART_H = 190, CHART_H_WIDE = 196, VEL_H = 140, VEL_H_WIDE = 150, WIDE = 460;

/** The figure's rows for a card W px wide: px a cm along, px a mm across, the stent's two ends, the axis, the rows of words and the heights. Written into o. */
export function figLayout(W, { labels = true, chart = false } = {}, o = {}) {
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
  // (the velocity plot is the one it always was: 18 px under the chart's top, 140 px (150 wide) tall; the pressure ladder, owner's P1 1 Dec 2026, has the taller box: its top, zero line and two brackets)
  o.titleY = o.cTop + 6; o.plotTop = o.cTop + 18; o.plotBot = o.cTop + (W > WIDE ? VEL_H_WIDE : VEL_H) - 4;
  o.ladTop = o.cTop + 22; o.pZero = o.cTop + o.chH - 4 - 52;
  o.h = o.heroH + (chart ? 6 + o.chH : 0);
  return o;
}
/** The x of a place cm along the path (the stent runs 0 to len): the stent between its two ends, each vein squeezed into what is left either side (the trace's
 *  veins are TR.veinCm long; only the chart draws past the stent's ends, from its gutter g). */
export const xOf = (cm, len, L, g = 0) => (cm <= 0 ? L.x0 + ((L.x0 - g) * Math.max(-TR.veinCm, cm)) / TR.veinCm : cm >= len ? L.x1 + ((L.W - L.x1) * Math.min(TR.veinCm, cm - len)) / TR.veinCm : L.x0 + ((L.x1 - L.x0) * cm) / Math.max(1e-9, len));
/** The trace's sample at x px (the inverse of xOf with no gutter: the stent's own stretch, each vein squeezed into its side). */
export function sampleAt(x, len, L) {
  const cm = x <= L.x0 ? ((x - L.x0) / Math.max(1e-6, L.x0)) * TR.veinCm : x >= L.x1 ? len + ((x - L.x1) / Math.max(1e-6, L.W - L.x1)) * TR.veinCm : ((x - L.x0) / Math.max(1e-6, L.x1 - L.x0)) * len;
  return clamp(Math.round((TRACE_N * (cm + TR.veinCm)) / (len + 2 * TR.veinCm)), 0, TRACE_N);
}
/** The velocity axis's top (cm/s): the first that holds the trace; its three gridlines are its thirds, always round numbers. */
export const V_TOPS = [150, 300, 600, 900, 1200, 1800, 2400, 3000, 4500];
export const vTop = (mx) => V_TOPS.find((t) => t >= mx * 1.08) || 4500;
/** The pressure axis's top (mmHg, absolute): the next multiple of 6 over the portal vein's, so its thirds read 6, 12, 18 or the like. */
export const pTop = (pv) => clamp(Math.ceil((pv + 1 + 1e-9) / 6) * 6, 12, 60);

// The words a figure prints that are made of a number: made once each as they first show (a glide prints many; a frame makes none it printed before).
export const memo = (fmt) => { const m = new Map(); return (v) => { const k = Math.round(v * 10); let w = m.get(k); if (w === undefined) { if (m.size > 2000) m.clear(); w = fmt(k / 10); m.set(k, w); } return w; }; };   // alloc-rare: a word made the first time its number shows
export const waistWord = (() => { const m = new Map(); return (dmm, lcm) => { const k = Math.round(dmm * 10) * 1000 + Math.round(lcm * 10); let w = m.get(k); if (w === undefined) { if (m.size > 2000) m.clear(); w = `Waist ${ten(dmm)} mm × ${ten(lcm)} cm`; m.set(k, w); } return w; }; })();   // alloc-rare: made when first met
export const mmWord = memo((v) => `${ten(v)} mm`);
export const dpWord = memo((v) => `Across stent ${ten(v)}`);
export const ppgWord = memo((v) => `PPG ${ten(v)}`);
export const usualWord = (() => { const m = new Map(); return (lo, hi) => { const k = Math.round(lo) * 10000 + Math.round(hi); let w = m.get(k); if (w === undefined) { w = `usual ${Math.round(lo)}–${Math.round(hi)}`; m.set(k, w); } return w; }; })();   // alloc-rare: made when first met

