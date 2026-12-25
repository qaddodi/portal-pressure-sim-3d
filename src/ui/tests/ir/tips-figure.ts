// The TIPS figure of Tests > IR > TIPS as one chart frame (tips-figure.js): the stent drawn to scale, the veins either side, the device as a cut view, the waist's and the end stenosis's brackets,
// the three Doppler gates' numbers and the two ends' under it, and (chart) the chart on the same x: Velocity (the scanner's along the path, the usual range as a band, a dot at each gate) or
// Pressure (the pressure along it, the PPG's bracket at the left edge, the drop across the stent at its hepatic end). Every number and every row is the file's own (kit/figure-parts.js:
// figLayout, xOf, vTop, pTop, the words); the pieces are drawn on the shared chart GL as a frame, in the same order and with the same looks (chart-looks/stent.js tf.*), each piece carrying
// the strength the piece held (the lens crossfades by strength, so the frame keeps the same pieces and a Chart glides between two of them).
import { PSG } from '../../../engine/hv-flag.ts';
import { paperOnce } from '../../text/tokens.ts';
import type { ChartCtx } from '../../charts/Chart.tsx';
import { look, type Look } from '../../charts/looks.ts';
import type { Rgba } from '../../charts/colour.ts';
import type { Frame, Shape, TextShape } from '../../charts/scene.ts';
import { STENT_SPANS } from '../../../engine/hales/portal/topology.js';
import { measure } from '../../charts/measure.ts';
import { pressureColour } from '../../charts/profile/pressure-colour.ts';
import { spanRate, spanTail } from '../../charts/profile/model.ts';
import { samplerFor } from '../../../scene/lenses/model.ts';
import { stentColourAt } from '../../../scene/lenses/stent-lens.ts';
import { waistSpan, endSpan, profileAt, lumenShown, waistShown } from '../../../engine/hales/portal/stent-geom.js';
import { stentCutD, bareOf } from '../../../scene/procedures/kit/stent-mesh.js';
import { TRACE_N, makeTrace } from '../../../engine/hales/portal/stent-trace.js';
import {
  N_PROFILE, gateIndex, int, scanK, stentNormal, stentOutline, ten, traceFor, traceIn, type StentState,
} from '../../charts/stent/model.ts';
import {
  GATES, GUTTER, figLayout, mmWord, waistWord, sampleAt, xOf, vTop, pTop,
} from './kit/figure-parts.js';
import { clamp } from '../../../shared/num.ts';

export type TipsLens = 'velocity' | 'pressure';
const H = { host: 'stent' };
const mul = (c: Rgba, k: number): Rgba => [c[0], c[1], c[2], c[3] * k];
const mix = (a: Rgba, b: Rgba, t: number): Rgba => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
/** The figure's word sizes: the gates' and the brackets' numbers 12, the veins' names and the chart's captions 11 (the chart type's floor is 12 px, looks.ts MIN_WORD). */
const W12 = 12, W11 = 12;
const SLICES = 64, VEIN_SLICES = 28;

/** What the SVG kept in closures: the usual-range word's spot and the PPG word's spot are kept between frames so a word never hops about as a slider moves. */
export interface FigKeep {
  usualPick: number;
  /** the y the PPG word stands at (0: not placed yet) */
  ppgPick: number;
}
export const newKeep = (): FigKeep => ({ usualPick: 0, ppgPick: 0 });

/** The wires of the cut stent in the order the piece draws them. */
const WIRES = ['backBare', 'backCov', 'frontBare', 'frontCov', 'glint', 'band', 'tab'] as const;
/** The path strings of the device (M and L only, with Z closing the cover's bands) as polylines, one per sub path. */
export function subPaths(d: string): { pts: number[]; closed: boolean }[] {
  const out: { pts: number[]; closed: boolean }[] = [];
  let cur: { pts: number[]; closed: boolean } | null = null;
  const re = /([MLZ])\s*(-?\d+(?:\.\d+)?)?\s*(-?\d+(?:\.\d+)?)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    if (m[1] === 'Z') { if (cur) cur.closed = true; continue; }
    if (m[2] == null || m[3] == null) continue;
    if (m[1] === 'M') { cur = { pts: [], closed: false }; out.push(cur); }
    cur?.pts.push(+m[2], +m[3]);
  }
  return out.filter((p) => p.pts.length >= 4);
}

/** What the frame is made from, and what it is told about the figure's kind (a vessel card's is the stent alone; Tests > IR > TIPS has the chart). */
export interface FigOpts { lens: TipsLens; labels?: boolean; chart?: boolean; keep?: FigKeep; /** compact */ card?: boolean; /** Doppler third */ gate?: 'proximal' | 'mid' | 'distal' | null;
  /** the room the pane has for the chart's own box and all that stands above it (Tests sheet, ir pane): where it is short the chart gives way, never under TIPS_CHART_MIN */
  room?: number }
/** What stands in the TIPS pane above the stent drawing: the head Seg (50), the stent's title row (44, the lens Seg at the tap size), the numbers line (20) and the two 8 px gaps. */
export const TIPS_ABOVE = 50 + 44 + 8 + 20 + 8;
/** The least the chart gives way to on a short sheet (his pick 9 Dec 2026: "Chart gives way to 150 px"); the pressure ladder's rows (zero line, two brackets) read from there. */
export const TIPS_CHART_MIN = 150;
/** The chart's height in a pane `room` px tall: its own height (figure-parts CHART_H) where the pane holds it, else what is left under the stent, never under TIPS_CHART_MIN. */
export const tipsChartH = (chH: number, heroH: number, room: number | undefined): number => (
  room === undefined ? chH : Math.max(TIPS_CHART_MIN, Math.min(chH, Math.floor(room - TIPS_ABOVE - heroH - 6))));
/** The card figure's rows: the word row 7 px down and its bracket 15, the stent from 20, the gates' ticks 13 under it and 8 px under their numbers (the full figure keeps 9, 21, 26, 15 and 10). Its height is 20 + hvH + 13 + 8 = 41 + hvH. */
export const CARD_ROWS = { labY: 7, brY: 15, top: 20, gate: 13, foot: 8 } as const;

class Pic {
  shapes: Shape[] = [];
  private memo = new Map<string, Look>();
  readonly c: ChartCtx;
  constructor(c: ChartCtx) { this.c = c; }
  lk(key: string): Look { let l = this.memo.get(key); if (!l) { l = look(this.c, H, key); this.memo.set(key, l); } return l; }
  private penOf(l: Look, o: number) { return { color: mul(l.stroke!, o * (l.strokeOpacity ?? 1)), w: l.width ?? 1, dash: l.dash, cap: l.cap, join: l.join }; }
  private fillOf(l: Look, o: number): Rgba { return mul(l.fill ?? [0, 0, 0, 0], o * (l.opacity ?? 1) * (l.fillOpacity ?? 1)); }
  line(pts: readonly number[], key: string, o = 1) { this.shapes.push({ k: 'path', pts: pts.slice(), pen: this.penOf(this.lk(key), o) }); }
  poly(pts: readonly number[], key: string, o = 1) { const l = this.lk(key); this.shapes.push({ k: 'path', pts: pts.slice(), closed: true, ...(l.fill && l.fill[3] > 0 ? { fill: this.fillOf(l, o) } : {}), ...(l.stroke ? { pen: this.penOf(l, o) } : {}) }); }
  fillPoly(pts: readonly number[], colour: Rgba) { this.shapes.push({ k: 'path', pts: pts.slice(), closed: true, fill: colour }); }
  rect(x: number, y: number, w: number, h: number, key: string, o = 1, r = 0) {
    const l = this.lk(key);
    this.shapes.push({ k: 'rect', x, y, w: Math.max(0, w), h, ...(r > 0 ? { r: Math.min(r, w / 2, h / 2) } : {}), fill: this.fillOf(l, o), ...(l.stroke ? { pen: this.penOf(l, o) } : {}) });
  }
  rectFill(x: number, y: number, w: number, h: number, colour: Rgba) { this.shapes.push({ k: 'rect', x, y, w, h, fill: colour }); }
  dot(cx: number, cy: number, r: number, key: string, o = 1) { const l = this.lk(key); this.shapes.push({ k: 'circle', cx, cy, r, ...(l.fill && l.fill[3] > 0 ? { fill: this.fillOf(l, o) } : {}), ...(l.stroke ? { pen: this.penOf(l, o) } : {}) }); }
  text(x: number, y: number, s: string, key: string, size: number, anchor: 'start' | 'middle' | 'end', o = 1) {
    const l = this.lk(key);
    this.shapes.push({ k: 'text', x, y, s, size: Math.max(12, size), weight: l.weight, color: l.fill!, anchor, baseline: 'middle', alpha: o, ...(l.halo ? { halo: l.halo } : {}) });
  }
}

/** The figure as one frame for the stent `st` (charts/stent/model.ts stentState) in a box c.w wide. */
export function tipsFigureFrame(st: StentState, c: ChartCtx, o: FigOpts): Frame {
  const labels = o.labels !== false, chart = !!o.chart, keep = o.keep ?? newKeep();
  const W = Math.max(200, c.w);
  const L = figLayout(W, { labels, chart }) as Record<string, number>;
  if (chart && o.room !== undefined) {
    // (the chart's box shortened: the rows the layout sets from its foot follow it, figure-parts.js figLayout)
    const chH = tipsChartH(L.chH!, L.heroH!, o.room);
    L.chH = chH; L.plotBot = L.cTop! + chH - 4; L.pZero = L.cTop! + chH - 4 - 52; L.h = L.heroH! + 6 + chH;
  }
  if (o.card && labels && !chart) { const half = L.hvH! / 2; L.labY = CARD_ROWS.labY; L.brY = CARD_ROWS.brY; L.cy = CARD_ROWS.top + half; L.gateY = L.cy + half + CARD_ROWS.gate; L.heroH = L.gateY + CARD_ROWS.foot; L.h = L.heroH; }
  const p = new Pic(c), id = st.id, ex = st.have ? 1 : 0, cm = o.lens === 'pressure' ? 1 : 0;
  // (on paper every pressure prints whole, rounded once from the model's number: his ruling, 14 Dec)
  const mmHg = (v: number): string => paperOnce(v, !!c.paper, ten(v));
  const sh = st.sh, len = sh.len, s = st.s, site = st.site, d = st.d, k = L.k!, cy = L.cy!, x0 = L.x0!, x1 = L.x1!, span = x1 - x0, dPx = d * k, ivc = st.ivc;
  const rec = makeTrace(), tin = traceIn(st), t = traceFor(tin, rec);
  const lk = c.look as never, pres = samplerFor(lk, 'pressure');
  const presAt = (mm: number): Rgba => { const q = pres.at(clamp(mm, 0, 35)); return [q[0], q[1], q[2], 1]; };
  const label = st.have
    ? `${id}, drawn to scale: ${ten(d)} mm, ${ten(len)} cm. ${PSG.short} ${mmHg(st.ppg)} mmHg, ${mmHg(st.dp)} mmHg across the stent`
      + `, flow ${ten(st.flow)} L/min.`
      + `${chart ? ` The chart under it shows ${o.lens === 'pressure' ? 'the pressure' : 'the peak velocity'} along it.` : ''}`
    : `${id}: no stent`;

  // the Doppler's slide third, a band behind everything else on the stent
  const band = o.gate ? STENT_SPANS[o.gate] : null;
  if (band) p.rect(x0 + band[0] * span, L.brY! + 5, (band[1] - band[0]) * span, L.gateY! - 8 - (L.brY! + 5), 'stent.gate.band', ex, 6);

  // the veins either side, neutral; in the pressure lens their own pressure fades in over them. Each vein's OUTER end fades to nothing over FADE px (an open end just fades, no cap: a vein that
  // stopped at the box's edge read as cut off, owner 1 Dec 2026); the end at the stent stays whole.
  const FADE = 22, FS = 8;
  const fadeAt = (x: number, left: boolean): number => { const t = clamp((left ? x : W - x) / FADE, 0, 1); return t * t * (3 - 2 * t); };
  /** A vein's box as one solid part and FS thin slices at its outer end, each at the strength the fade gives it there (the count never changes, so a Chart still pairs the frame's pieces). */
  const veinRect = (xa: number, xb: number, y: number, hh: number, key: string, left: boolean) => {
    const sw = FADE / FS;
    if (left) { for (let i = 0; i < FS; i++) p.rect(i * sw, y, sw + 0.4, hh, key, fadeAt((i + 0.5) * sw, true)); p.rect(FADE, y, xb - FADE, hh, key); }
    else {
      for (let i = 0; i < FS; i++) { const xi = W - FADE + i * sw; p.rect(xi, y, Math.min(sw + 0.4, W - xi), hh, key, fadeAt(xi + sw / 2, false)); }
      p.rect(xa, y, W - FADE - xa, hh, key);
    }
  };
  veinRect(0, x0 + 2, cy - L.pvH! / 2, L.pvH!, 'stent.vein.p', true);
  veinRect(x1 - 2, W, cy - L.hvH! / 2, L.hvH!, 'stent.vein.h', false);
  const vein = (xa: number, xb: number, y: number, hh: number, left: boolean) => {
    const w = (xb - xa) / VEIN_SLICES;
    for (let i = 0; i < VEIN_SLICES; i++) {
      const xi = xa + (i + 0.5) * w, q = ex ? presAt(ivc + t.P[sampleAt(xi, len, L)]!) : ([0, 0, 0, 1] as Rgba);
      p.rectFill(xa + i * w, y, Math.min(w + 0.4, xb - (xa + i * w)), hh, mul(q, cm * ex * 0.7 * fadeAt(xi, left)));   // (the overlap that hides the seam stops at the box's edge)
    }
  };
  vein(0, x0 + 2, cy - L.pvH! / 2, L.pvH!, true);
  vein(x1 - 2, W, cy - L.hvH! / 2, L.hvH!, false);
  if (o.card) {   // (the cel veins: each a tube in its own tone, a pale band along its top and a faint shade under it, inked on both walls)
    const tone = (n: string, fb: string): Rgba => c.pal.tok(c.pal.has(n) ? n : fb);
    const tube = (xa: number, xb: number, hh: number, col: Rgba, left: boolean) => {
      const y0 = cy - hh / 2, y1 = cy + hh / 2, sw = FADE / FS;
      const part = (a: number, b: number, al: number) => {
        p.fillPoly([a, y0, b, y0, b, y1, a, y1], mul(col, 0.34 * al));
        p.fillPoly([a, y0, b, y0, b, y0 + hh * 0.38, a, y0 + hh * 0.38], [1, 1, 1, 0.16 * al]);
        p.fillPoly([a, y1, b, y1, b, y1 - hh * 0.3, a, y1 - hh * 0.3], [0, 0, 0, 0.07 * al]);
        for (const y of [y0, y1]) p.line([a, y, b, y], 'stent.lumen', al);
      };
      if (left) { for (let i = 0; i < FS; i++) part(i * sw, (i + 1) * sw + 0.4, fadeAt((i + 0.5) * sw, true)); part(FADE, xb, 1); }
      else { for (let i = 0; i < FS; i++) part(W - FADE + i * sw, Math.min(W, W - FADE + (i + 1) * sw + 0.4), fadeAt(W - FADE + (i + 0.5) * sw, false)); part(xa, W - FADE, 1); }
    };
    tube(0, x0 + 2, L.pvH!, tone('tour-portal', 'text-3'), true);
    tube(x1 - 2, W, L.hvH!, tone('tour-sys', 'text-3'), false);
  }

  // the lumen, to scale; its colours along the picture's width (velocity: the scanner's against the stent's range; pressure: absolute)
  const edge = stentOutline(x0, span, cy, dPx, 0, s, sh, site), n = N_PROFILE;
  // (the strip's colours are the stent's lens colours along it, scene/lenses/stent-lens.ts: the one function the 3D stent is coloured by, so the strip and the stent cannot disagree)
  const slice = (i0: number, i1: number) => {
    const u = (i0 + i1) / (2 * n);
    const cv = stentColourAt('velocity', lk, st, t, u), colV: Rgba = cv ? [cv[0], cv[1], cv[2], 1] : [0, 0, 0, 1];
    const cp = cm > 0.001 ? stentColourAt('pressure', lk, st, t, u) : null, colP: Rgba = cp ? [cp[0], cp[1], cp[2], 1] : colV;
    return mul(mix(colV, colP, cm), ex);
  };
  for (let q = 0; q < SLICES; q++) {
    // (a slice is one or two of the outline's samples, reaching half a sample past its ends so neighbours overlap and no seam shows)
    const a = Math.round((q * n) / SLICES), b = Math.max(a + 1, Math.round(((q + 1) * n) / SLICES));
    const top: number[] = [], bot: number[] = [];
    for (let i = a; i <= b; i++) top.push(edge[2 * i]!, edge[2 * i + 1]!);
    for (let i = b; i >= a; i--) { const j = 2 * n + 1 - i; bot.push(edge[2 * j]!, edge[2 * j + 1]!); }
    p.fillPoly([...top, ...bot], slice(a, b));
  }
  p.poly(edge, 'stent.lumen', ex);
  if (o.card) p.poly(edge, 'stent.dim', ex);   // (the cel ink round the lumen)
  // a soft tube shading over the lumen's flat velocity colour: a pale band along its upper side and a faint shade along the lower, each fading toward the axis (the cel look's two soft tones, never a stripe)
  const side = (up: boolean, col: Rgba, reach: number) => {
    const edgePt = (i: number): [number, number] => { const q = up ? i : 2 * n + 1 - i; return [edge[2 * q]!, edge[2 * q + 1]!]; };
    const midPt = (i: number): [number, number] => { const a = edgePt(i), j = 2 * n + 1 - (up ? i : 2 * n + 1 - i), b: [number, number] = [edge[2 * j]!, edge[2 * j + 1]!]; return [a[0] + (b[0] - a[0]) * reach, a[1] + (b[1] - a[1]) * reach]; };
    const out: number[] = [];
    for (let i = 0; i <= n; i++) out.push(...edgePt(i));
    for (let i = n; i >= 0; i--) out.push(...midPt(i));
    p.fillPoly(out, col);
  };
  if (ex > 0.01) { side(true, [1, 1, 1, 0.2 * ex], 0.42); side(false, [0, 0, 0, 0.09 * ex], 0.38); }

  // The stent as a cut view (stent-mesh.js stentCutD): only its wall on each side, the cover's thin bands and the rings along them, so the lumen shows whole and a narrowing pinches the wall with it.
  const frameAt = (a: number, side: number): [number, number] => { const u = a / span; return [x0 + a, cy + (side * (dPx * profileAt(sh, s, site, u))) / 2]; };
  const mesh = stentCutD(frameAt, span, bareOf(span, len), { t: clamp(0.55 * k, 1.6, 2.6), step: Math.max(3, 0.22 * L.pxCm!), ampB: Math.min(4, 0.9 * k), ampC: Math.min(2.4, 0.5 * k) }) as unknown as Record<string, string>;
  for (const sp of subPaths(mesh.wall || '')) p.poly(sp.pts, 'tf.wall', ex);
  for (const wname of WIRES) for (const sp of subPaths(mesh[wname] || '')) p.line(sp.pts, `stent.wire.${wname}`, ex);

  // the veins' names, inside the veins at the stent's two ends (RPV and RHV for the TIPS, PV and IVC for the DIPS)
  p.text(4, cy, id === 'DIPS' ? 'PV' : 'RPV', 'tf.vein.name', W11, 'start', ex);
  p.text(W - 4, cy, id === 'DIPS' ? 'IVC' : 'RHV', 'tf.vein.name', W11, 'end', ex);

  if (labels) {
    // the waist: a bracket over it with its lumen and length; it fades with the waist (never pops)
    const red = sh.red || 0, wsp = waistSpan(sh) as { a1: number; b1: number }, wa = x0 + wsp.a1 * span, wb = x0 + wsp.b1 * span, yb = L.brY!;
    const wOn = ex * clamp((red - 0.004) / 0.03, 0, 1);
    p.line([wa, yb + 4, wa, yb, wb, yb, wb, yb + 4], 'stent.dim', wOn);
    // (the two words share one row: each stands over its own bracket, and when they would touch they part about their gap, the waist's left and the stenosis's right, never past the box;
    //  with no room for both the waist's word loses its "Waist " (4 Dec: "cm5.0 mm" ran together at 340 px). Each word's own fade is unchanged: the parting is scaled by the weaker of the two.)
    const GAP = 8, EDGE = 4, wordFull = waistWord(lumenShown(d * (1 - red)), waistShown(sh.waist)), eWord = mmWord(lumenShown(d * (1 - s)));
    const ew = measure(eWord, W12, 500);
    const esp = endSpan(sh, site) as { a0: number; b0: number }, ea = x0 + esp.a0 * span, eb = x0 + esp.b0 * span, eOn = ex * clamp((s - 0.004) / 0.03, 0, 1);
    const bothOn = Math.min(wOn, eOn);
    const wordShort = wordFull.slice(6);
    const wordW = (w: string) => measure(w, W12, 500);
    const wWord = wordW(wordFull) + ew + GAP + 2 * EDGE > W ? wordShort : wordFull, ww = wordW(wWord);
    let wx = (wa + wb) / 2, exx = clamp((ea + eb) / 2, 24, W - 24);
    const need = wx + ww / 2 + GAP - (exx - ew / 2);
    if (need > 0 && bothOn > 0) {
      wx -= (need / 2) * bothOn; exx += (need / 2) * bothOn;
      const loW = EDGE + ww / 2, hiE = W - EDGE - ew / 2;
      if (wx < loW) { exx += loW - wx; wx = loW; }
      if (exx > hiE) { wx -= exx - hiE; exx = hiE; }
      wx = Math.max(wx, loW);
    }
    p.text(wx, L.labY!, wWord, 'tf.word', W12, 'middle', wOn);
    // the end stenosis: its lumen over it
    // (the stenosis is a taper now, so its bracket runs from where it starts to narrow to where it is open again)
    p.line([ea, yb + 4, ea, yb, eb, yb, eb, yb + 4], 'stent.dim', eOn);
    p.text(exx, L.labY!, eWord, 'tf.word', W12, 'middle', eOn);
    // the Doppler's three gates: a tick down from the lumen, the number where it is taken (the lens: cm/s, or mmHg at the same three places)
    const ticks: number[][] = [];
    for (let q = 0; q < 3; q++) {
      const u = GATES[q] as number, xg = x0 + u * span, yl = cy + (d * k * profileAt(sh, s, site, u)) / 2 + 2;
      ticks.push([xg, yl, xg, L.gateY! - 8]);
    }
    for (let q = 0; q < 3; q++) p.line(ticks[q]!, 'stent.gate.tick', ex);
    // (with no chart under it, whose axis names the unit, the middle number carries it for the row)
    const unit = (q: number, u: string) => (q === 1 && !chart ? ` ${u}` : '');
    for (let q = 0; q < 3; q++) p.text(ticks[q]![0]!, L.gateY!, int(st.g[q]!) + unit(q, 'cm/s'), 'tf.num', W12, 'middle', ex * (1 - cm));
    for (let q = 0; q < 3; q++) p.text(ticks[q]![0]!, L.gateY!, mmHg(ivc + t.P[gateIndex(GATES[q] as number, len)]!) + unit(q, 'mmHg'), 'tf.num', W12, 'middle', ex * cm);
    // the stent's two ends: the trace's own numbers where blood enters and leaves it
    const kd = scanK(id), ends: number[][] = [];
    for (let q = 0; q < 2; q++) {
      const xe = q ? x1 : x0, yl = cy + (d * k * profileAt(sh, s, site, q)) / 2 + 2;
      ends.push([xe, yl, xe, L.gateY! - 8]);
    }
    for (let q = 0; q < 2; q++) p.line(ends[q]!, 'stent.gate.tick', ex);
    for (let q = 0; q < 2; q++) p.text(ends[q]![0]!, L.gateY!, int(t.v[gateIndex(q, len)]! * kd), 'tf.num', W12, 'middle', ex * (1 - cm));
    for (let q = 0; q < 2; q++) p.text(ends[q]![0]!, L.gateY!, mmHg(ivc + t.P[gateIndex(q, len)]!), 'tf.num', W12, 'middle', ex * cm);
  }
  if (chart) paintChart(p, st, t, L, { lens: o.lens, ex, cm, ivc, len, sh, keep });
  return { w: W, h: Math.ceil(L.h!), shapes: p.shapes, label };
}

interface ChartIn { lens: TipsLens; ex: number; cm: number; ivc: number; len: number; sh: StentState['sh']; keep: FigKeep }
/** The velocity axis's and the pressure axis's round tops for this stent (the follower glided these as they stepped; a Chart glides the frame). */
export function axesOf(st: StentState): { vHi: number; pHi: number } {
  const t = traceFor(traceIn(st), makeTrace()), kd = scanK(st.id);
  let mx = 0;
  for (let i = 0; i <= TRACE_N; i++) mx = Math.max(mx, t.v[i]! * kd);
  return { vHi: vTop(Math.max(mx, st.g[0], st.g[1], st.g[2], 200)), pHi: pTop(st.ivc + st.ppg) };
}

function paintChart(p: Pic, st: StentState, o: ReturnType<typeof traceFor>, L: Record<string, number>, q: ChartIn): void {
  const X = (cm_: number) => xOf(cm_, q.len, L as never, GUTTER) as number;
  // One ladder for both lenses: the Pressure profile's own (owner's P1 and V1, 1 Dec 2026, mocks rounds 2 and 3). Its three zones on their tints (portal vein, stent, hepatic vein), bare
  // gridlines, the unit turned up the left edge, the line in the lens's colours with its soft fill, and two brackets under it. Every look is the profile's (`prof.*`, `plot.*`), so the
  // chart and the ladder cannot drift apart. The zones and the axis are shared and stand at the chart's strength; the rest crossfades with the lens.
  paintLadder(p, st, o, L, q, X, 'pressure');
  paintLadder(p, st, o, L, q, X, 'velocity');
}

/** The ladder's looks: the Pressure profile chart's own host and 12 px type. */
const PROF = { host: 'prof', px: 12, sm: 12 };
const OUTLINE = 2.5;

function paintLadder(p: Pic, st: StentState, o: ReturnType<typeof traceFor>, L: Record<string, number>, q: ChartIn, X: (cm: number) => number, kind: 'pressure' | 'velocity'): void {
  const { ivc } = q, vel = kind === 'velocity', ap = vel ? q.ex * (1 - q.cm) : q.ex * q.cm, c = p.c, W = L.W!, G = GUTTER;
  const { pHi, vHi } = axesOf(st), top = L.ladTop!, Z = L.pZero!, B = L.cTop! + L.chH! - 2;
  const pl = (key: string, state?: Record<string, unknown>) => look(c, PROF, key, state);
  const fade = (col: Rgba | undefined, k = 1, al = ap): Rgba => mul(col ?? [0, 0, 0, 0], al * k);
  const word = (x: number, y: number, s: string, k: Look, anchor: 'start' | 'middle' | 'end', extra: Partial<TextShape> = {}, al = ap) => {
    const h = k.halo ? { ...k.halo, w: Math.min(k.halo.w, OUTLINE) } : undefined;
    p.shapes.push({ k: 'text', x, y, s, size: 12, weight: k.weight, color: k.fill!, anchor, baseline: 'middle', alpha: al, ...(h ? { halo: h } : {}), ...extra });
  };
  const zy = top - 16, sa = q.ex;
  // the zones and the axis are one thing under both lenses: drawn once, at the chart's strength
  if (!vel) {
    // the zones: the portal vein, the stent, the hepatic vein, each named over the plot, rounded with the plot's band
    p.shapes.push({ k: 'clip', x: 0, y: zy, w: W, h: B - zy, r: 10 });
    const zones: [number, number, string, string][] = [[0, L.x0!, 'PORTAL', 'prof.zone.pre'], [L.x0!, L.x1!, 'STENT', 'prof.zone.liver'], [L.x1!, W, 'HEPATIC', 'prof.zone.post']];
    for (const [xa, xb, , key] of zones) p.shapes.push({ k: 'rect', x: xa, y: zy, w: xb - xa, h: B - zy, fill: fade(pl(key).fill, 1, sa) });
    p.shapes.push({ k: 'unclip' });
    const zt = pl('prof.zone.text');
    // (a name stands whole inside the card: centred on its zone, never past either edge)
    for (const [xa, xb, name] of zones) {
      const nw = measure(name, 12, zt.weight ?? 600) + 0.06 * 12 * name.length;
      word(clamp((xa + xb) / 2, nw / 2 + 2, W - nw / 2 - 2), top - 8, name, zt, 'middle', { ls: 0.06 }, sa);
    }
    const ax = pl('prof.axis');
    p.shapes.push({ k: 'line', x1: G - 6, x2: W, y1: Z, y2: Z, pen: { color: fade(ax.stroke, 1, sa), w: ax.width ?? 1 } });
  }
  // the gridlines, bare, and the unit turned up the left edge
  const gl = pl('plot.grid.line'), hi_ = vel ? vHi : pHi, step = vel ? vHi / 3 : 12, yv = (v: number) => clamp(Z - ((Z - top) * v) / hi_, top - 2, Z);
  for (let g = step; g < hi_ - 0.01; g += step) p.shapes.push({ k: 'line', x1: G - 6, x2: W, y1: yv(g), y2: yv(g), pen: { color: fade(gl.stroke), w: gl.width ?? 1 } });
  const uk = pl('plot.unit');
  word(G / 2 + 0.26 * 12, (top + Z) / 2, vel ? 'cm/s' : 'mmHg', uk, 'middle', { rot: -90 });
  // the line, a piece to every fourth sample, each in the lens's colour at its middle, with the soft fill under it
  const kd = scanK(st.id), nmr = stentNormal(st.id, st.d), lo = nmr ? nmr[0] : 90, hi = nmr && Number.isFinite(nmr[1]) ? nmr[1] : 190;
  const val = (i: number) => (vel ? o.v[i]! * kd : ivc + o.P[i]!);
  const colAt = (i: number, j: number): Rgba => {
    if (!vel) return pressureColour(c.look, ivc + (o.P[i]! + o.P[j]!) / 2);
    // (the stent's own velocity colour at that place along it, the one function the 3D stent and the strip above are coloured by)
    const u = clamp((X(o.x[(i + j) >> 1]!) - L.x0!) / (L.x1! - L.x0!), 0, 1), cv = stentColourAt('velocity', c.look, st, o, u);
    return cv ? [cv[0], cv[1], cv[2], 1] : [0.5, 0.5, 0.5, 1];
  };
  // (the usual range, behind the line, over the stent)
  if (vel) p.rect(L.x0!, yv(hi), L.x1! - L.x0!, Math.max(0, yv(lo) - yv(hi)), 'tf.band', ap, 6);
  const ln = pl('prof.line'), fillK = pl('prof.fill').opacity ?? 0.16, STEP = 4;
  for (let i = 0; i < TRACE_N; i += STEP) {
    const j = Math.min(TRACE_N, i + STEP), xa = X(o.x[i]!), xb = X(o.x[j]!), col = colAt(i, j);
    p.shapes.push({ k: 'band', top: [xa, yv(val(i)), xb, yv(val(j))], bottom: [xa, Z, xb, Z], fill: [col[0], col[1], col[2], fillK * (vel ? 1.6 : 1) * ap] });
  }
  for (let i = 0; i < TRACE_N; i += STEP) {
    const j = Math.min(TRACE_N, i + STEP), col = colAt(i, j);
    p.shapes.push({ k: 'path', pts: [X(o.x[i]!), yv(val(i)), X(o.x[j]!), yv(val(j))], pen: { color: mul(col, ap), w: ln.width ?? 3, cap: ln.cap ?? 'round', join: ln.join ?? 'round' } });
  }
  // a ring at each gate, in the line's own colour
  if (vel) for (let g = 0; g < 3; g++) { const j = gateIndex(GATES[g] as number, q.len); p.shapes.push({ k: 'circle', cx: X(o.x[j]!), cy: yv(val(j)), r: 3.4, fill: fade(c.pal.tok('surface')), pen: { color: mul(colAt(j, j), ap), w: 1.8 } }); }
  // the brackets under the plot (ticks up at the ends, the bar broken round "name value")
  const bracket = (name: string, vs: string, xa: number, xb: number, y: number, rate: string, tone?: Rgba) => {
    const bp = pl('prof.br.path', { rate }), bt = pl('prof.br.text', { rate }), bk = pl('prof.br.k');
    const pen = { color: fade(tone ?? bp.stroke), w: bp.width ?? 1.5, cap: 'round' as const, join: 'round' as const };
    const nm = `${name} `, nw = measure(nm, 12, bk.weight ?? 600), vw = measure(vs, 12, bt.weight ?? 700), mid = (xa + xb) / 2, ww = nw + vw;
    // (centred on its bracket, but never past the figure's edges: the PSG's label carries its target and is the widest)
    const lx = Math.max(2, Math.min(mid - ww / 2, W - 2 - ww));
    const gapL = Math.max(xa, Math.min(lx - 7, xb)), gapR = Math.min(xb, Math.max(lx + ww + 7, xa));
    p.shapes.push({ k: 'path', pts: [xa, y - 3.6, xa, y, gapL, y], pen }, { k: 'path', pts: [xb, y - 3.6, xb, y, gapR, y], pen });
    word(lx, y + 4.3, nm, bk, 'start');
    word(lx + nw, y + 4.3, vs, tone ? { ...bt, fill: tone } : bt, 'start');
  };
  if (vel) {
    let mx = 0;
    for (let i = 0; i <= TRACE_N; i++) mx = Math.max(mx, val(i));
    bracket('Usual', `${Math.round(lo)} to ${Math.round(hi)}`, L.x0!, L.x1!, Z + 20, 'none', c.pal.tok('ok'));
    bracket('Peak', `${Math.round(mx)} cm/s`, L.x0! / 2, L.x1! + (W - L.x1!) / 2, Z + 42, 'none');
  } else {
    bracket('Across stent', paperOnce(st.dp, !!p.c.paper, ten(st.dp)), L.x0!, L.x1!, Z + 20, 'none');
    // (the stent is in: the gradient is the PSG, named and rated as the pressure chart's PSG bracket is, green under 12 and red from 12,
    // the gradient only with no target after it: ruling Q11; his 4 Dec 10:14 AM)
    bracket(PSG.short, `${paperOnce(st.ppg, !!p.c.paper, ten(st.ppg))}${spanTail(PSG.short)}`, L.x0! / 2, L.x1! + (W - L.x1!) / 2, Z + 42, spanRate('ppg', PSG.short, st.ppg));
  }
}
