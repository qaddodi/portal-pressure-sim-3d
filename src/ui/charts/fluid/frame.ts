// The fluid balance as a frame (the original: tool-fluid.js, looks chart-looks/fluid.js, host 'fluid'). Three pictures in one card: the flow picture (the lymph made and where it goes), the day card
// (window: two tiles, a number and a thin gauge each, the answer in a sentence) and the forces strip across the sinusoid wall. The page rules of the original card (app-11-deck-visuals.css .gf, .gs,
// .gc-*) are written here as em of the host size: the same rows, gaps, paddings and multipliers. Pieces that carry a look entry ask the original table for their colour, width, dash and size.
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import { look, type Look } from '../looks.ts';
import type { Rgba } from '../colour.ts';
import type { Frame, Shape } from '../scene.ts';
import { wrapWords } from '../trial/model.ts';
import {
  BAND_N, END_POINT, END_ROUND, FLOW_H, NAMES, bandPts, dayWords, fluidDay, fluidFlows, fluidWords, forcesWords, gaugeParts, mlInt, mlMin, nodeValue, partPts, tugParts,
  type EndKind, type Forces, type Fluid, type NodeId,
} from './model.ts';
import { NOT_SHOWN } from '../fmt.ts';
import { wallBlock, wallLabel } from './wall.ts';

export interface FluidOpts {
  /** the day card in place of the flow picture */
  window?: boolean;
  /** the forces across the sinusoid wall (a strip under the flow picture, or the second tile of the day card) */
  forces?: boolean;
  /** the line that the rates are the model's own (a slide whose patient is on diuretics, or that asks for it) */
  caveat?: boolean;
  /** the numbers run live (the Tests card's Fluid balance view): the figures are drawn tabular, one width each (measure.ts measures every digit so),
   *  written in place with no roll, so nothing reflows as they change */
  live?: boolean;
  /** one of the day card's two halves where the card is cut onto two slides (screen-cuts.ts `tools`): the forces across the wall, or the day's rows under them */
  only?: 'forces' | 'day';
}

/** The day card's row type, px, for a card W px wide: the chart's own small size, or a thirtieth of the card's width where that is larger (a Mac's wide card), never under 13.
 *  By the width alone, never by the room a slide leaves, so the card is one size on every slide of a screen (Mohammad, 9 Dec 2026: "There is still a big discrepancy in size!!!
 *  I like the bigger one please"; the room-based grow of a58937be drew Ascites 6 and 7 at two sizes). */
export const fluidRowPx = (W: number, em: number): number => Math.max(13, em, W / 30);

const H = { host: 'fluid' };
const WORDS_CAVEAT = 'Model rates, not clinical figures.';
const a = (c: Rgba, k: number): Rgba => [c[0], c[1], c[2], c[3] * k];
const fillOf = (k: Look): Rgba => a(k.fill ?? [0, 0, 0, 0], (k.opacity ?? 1) * (k.fillOpacity ?? 1));
const penOf = (k: Look, o: number = 1) => ({ color: a(k.stroke!, o * (k.strokeOpacity ?? 1)), w: k.width ?? 1, dash: k.dash, cap: k.cap, join: k.join });
/** words cut with an ellipsis to w px (the original chips never wrap: white-space nowrap, text-overflow ellipsis) */
function ellip(s: string, w: number, size: number, weight: number): string {
  if (measure(s, size, weight) <= w + 1e-6) return s;
  let t = s;
  while (t.length > 1 && measure(`${t}…`, size, weight) > w) t = t.slice(0, -1);
  return `${t}…`;
}


/** The widest numbers the card can print (mL/day, mmHg), for the room its words take: a card keeps the line count of its longest wording at its width, so it never changes size
 *  when the patient moves (owner's rule "grow": a card never changes size on screen; 1 Dec, the lymph card was 18 px shorter on an iPhone once ascites built). */
const ML = '88,888', MM = '88.8';
const DAY_TITLES = ['Ascites accumulating', 'Ascites decreasing', 'Ascites stable', 'No ascites'];
const DAY_DETAILS = [`Transudation ${ML}; peritoneal reabsorption ${ML}.`, `Transudation ${ML}; no peritoneal reabsorption.`, `No transudation; peritoneal reabsorption ${ML}.`,
  `Liver ${ML} + gut ${ML}, all drained; ${ML} capacity unused.`];
const DAY_FOOTS = [`Capacity ${ML} · full`, `ΔP ${MM} − σΔπ ${MM}`];
const FLOW_WORDS = [`Ascites accumulates at about ${ML} mL/day.`, `Ascites decreases by about ${ML} mL/day.`, 'Ascites is stable: peritoneal reabsorption matches transudation.',
  `No ascites: the lymphatics drain all the lymph made, with ${ML} mL/day of capacity unused.`];
const FORCES_NET = `Hydrostatic ${MM} − oncotic ${MM} = net ${MM} outward`;
/** What the lymphatics do with the lymph formed: all of it, or as much as their capacity. */
const RETURN_WORDS = ['All returned by lymphatics', 'Lymphatics returning at capacity'] as const;
/** The most lines any of `all` takes at this width (and never fewer than `now` takes). */
const mostLines = (all: readonly string[], w: number, size: number, wt: number, max: number, now: number, meas: (t: string, sz: number, wt?: number) => number = measure) =>
  Math.max(now, ...all.map((t) => wrapWords(t, w, size, wt, meas, max).length));

/** The fluid balance card for a width: f the balance, forces the sinusoid wall's pressures (null: none yet). Pure.
 *  `live`: the words that carry a digit are tabular (tab), so the text layer writes a changed number where it stands instead of rolling it. */
export function fluidFrame(f: Fluid | null, forces: Forces | null, c: ChartCtx, o: FluidOpts = {}): Frame {
  const fr = fluidBuild(f, forces, c, o);
  if (o.live) for (const sh of fr.shapes) if (sh.k === 'text' && sh.font !== 'math' && /\d/.test(sh.s)) sh.tab = true;
  return fr;
}

function fluidBuild(f: Fluid | null, forces: Forces | null, c: ChartCtx, o: FluidOpts): Frame {
  const W = Math.max(220, c.w), pal = c.pal;
  const lk = (key: string, st: Record<string, unknown> = {}) => look(c, { ...H, fs12: c.type.sm }, key, st);
  const em = lk('fluid.in').size!;
  const text = pal.tok('text'), text2 = pal.tok('text-2'), text3 = pal.tok('text-3');
  const shapes: Shape[] = [];
  const say = (x: number, y: number, s: string, size: number, weight: number, color: Rgba, anchor: 'start' | 'middle' | 'end' = 'start', extra: { baseline?: 'alphabetic' | 'middle'; ls?: number; upper?: boolean; alpha?: number } = {}) =>
    shapes.push({ k: 'text', x, y, s, size, weight, color, anchor, baseline: extra.baseline ?? 'middle', ...(extra.ls ? { ls: extra.ls } : {}), ...(extra.upper ? { upper: true } : {}), ...(extra.alpha !== undefined ? { alpha: extra.alpha } : {}) });
  const LH = 1.3;   // .gs: font 500 var(--gs-fs)/1.3
  const row = em * LH;

  // (on paper no fluid balance is no picture: a box reading "No fluid balance yet" is the card's empty state, not a figure)
  if (!f && c.paper) return { w: W, h: 0, shapes: [], label: '' };
  if (!f) {
    say(0, row / 2, 'No fluid balance yet', em, 500, text3);
    return { w: W, h: Math.ceil(row), shapes, label: 'Fluid balance: no numbers yet.' };
  }

  // ── a strip's part (a coloured arrow or gauge part) ──
  const part = (key: string, x: number, w: number, y0: number, y1: number, ends: [number, number], kinds: [EndKind, EndKind]) => {
    const pts = partPts(x, w, y0, y1, ends[0] * em, ends[1] * em, kinds[0], kinds[1]);
    if (pts.length) shapes.push({ k: 'path', pts, closed: true, fill: fillOf(lk(key)) });
  };
  const slot = (x: number, y: number, w: number, h: number, r: number) => shapes.push({ k: 'rect', x, y, w, h, r, fill: a(text, 0.08) });   // .gs-trk: --gs-slot, 8 % of the text colour
  /** the forces strip's track at (x, y), width w: the push and the pull meeting at the wall; bar in em, thin gauges (the day card's tile) have round ends and no words */
  const tug = (x: number, y: number, w: number, F: Forces, thin: boolean) => {
    const bar = (thin ? 0.5 : 1.25) * em, T = tugParts(F.out, F.pull, w);
    slot(x, y, w, bar, (thin ? 0.3 : 0.4) * em);
    part('fluid.seg.push', x + T.push.x, T.push.w, y, y + bar, thin ? [0.25, 0.25] : [0.4, 0.7], thin ? [END_ROUND, END_ROUND] : [END_ROUND, END_POINT]);
    part('fluid.seg.pull', x + T.pull.x, T.pull.w, y, y + bar, thin ? [0.25, 0.25] : [0.7, 0.4], thin ? [END_ROUND, END_ROUND] : [END_POINT, END_ROUND]);
    if (thin) return;
    const wall = lk('fluid.wall');
    shapes.push({ k: 'line', x1: x + T.wall + 0.75, y1: y, x2: x + T.wall + 0.75, y2: y + bar, pen: penOf(wall) });
    // the words in the arrows: the first that fits (natural width only), faded with the part's own length
    const words = forcesWords(F.out, F.pull), pad = em * 0.7;
    const inWord = (cands: string[], p: { x: number; w: number }, padEm: number) => {
      for (const s of cands) {
        const w0 = measure(s, em, 600);
        if (em >= 9 && w0 + em * 1.05 <= p.w - pad) {
          const k = Math.min(1, Math.max(0, 1 + (p.w - w0 - (padEm + 0.5) * em) / (0.5 * em)));
          const i = lk('fluid.in');
          say(x + p.x + padEm * em, y + bar / 2, s, i.size!, i.weight ?? 600, i.fill ?? text, 'start', { alpha: k });
          return;
        }
      }
    };
    inWord(words.push, T.push, 0.6);
    inWord(words.pull, T.pull, 1.1);
  };

  let y = 0;
  let label = '';

  if (o.window) {
    // ── the day card (Mohammad's pick, 9 Dec 2026, round 4 variation 4; docs/approved/fluid-balance-card.md): with the forces, the Starling equation and the drawn sinusoid on top;
    //    then the lymph formed against the lymphatics' capacity, where the rest goes, and the answer. Every row is always there, so the card keeps its height. ──
    const u = fluidRowPx(W, em) / 13, d = fluidDay(f), sw = dayWords(d);
    if (o.only === 'forces') {
      y += wallBlock(shapes, forces, c, W, u, y, f?.prot ?? null);
      return { w: W, h: Math.ceil(y + 1), shapes, label: dayLabel(f, o, forces) };
    }
    if (o.forces && o.only !== 'day') {
      y += wallBlock(shapes, forces, c, W, u, y, f?.prot ?? null);
      y += 12 * u;
      shapes.push({ k: 'line', x1: 0, y1: y + 0.5, x2: W, y2: y + 0.5, pen: { color: a(text, 0.14), w: 1 } });
      y += 8 * u;
    }
    const rs = 13 * u, cs = 12 * u, lead = 1.3;
    /** a row: words at the left (wrapped to the room the widest value leaves), the value at the right on the first line's baseline; the height is the most lines any wording takes */
    const rowOf = (yb: number, left: string, lefts: readonly string[], size: number, lc: Rgba, right: (xe: number, yb: number) => number, widest: number) => {
      const room = Math.max(40, W - widest - 0.8 * em), lines = wrapWords(left, room, size, 500, measure, Infinity);
      lines.forEach((ln, q) => say(0, yb + q * size * lead, ln, size, 500, lc, 'start', { baseline: 'alphabetic' }));
      right(W, yb);
      return mostLines(lefts, room, size, 500, Infinity, lines.length) * size * lead;
    };
    const valUnit = (v: string, unit: string, vs: number, us: number, vc: Rgba) => (xe: number, yb: number) => {
      const uw = unit ? measure(unit, us, 500) : 0;
      if (unit) say(xe, yb, unit, us, 500, text3, 'end', { baseline: 'alphabetic' });
      say(xe - uw, yb, v, vs, 600, vc, 'end', { baseline: 'alphabetic' });
      return uw + measure(v, vs, 600);
    };
    // the lymph formed, its gauge against the capacity, and what the lymphatics return
    y += rs;
    y += rowOf(y, 'Lymph formed', ['Lymph formed'], rs, text2, valUnit(mlInt(d.made), ' mL/day', rs, rs, text), measure(`${ML} mL/day`, rs, 600)) - rs * lead + 12 * u;
    const bar = 12 * u, P = gaugeParts({ carried: d.carried, over: d.over, room: Math.max(0, d.room) }, W);
    shapes.push({ k: 'rect', x: 0, y, w: W, h: bar, r: 4 * u, fill: a(text, 0.08) });
    if (P.car.w > 0.05) shapes.push({ k: 'rect', x: P.car.x, y, w: P.car.w, h: bar, r: 4 * u, fill: fillOf(lk('fluid.seg.car')) });
    if (P.over.w > 0.05) shapes.push({ k: 'rect', x: P.over.x + 1.5, y, w: Math.max(0, P.over.w - 1.5), h: bar, r: 4 * u, fill: fillOf(lk('fluid.seg.build')) });
    y += bar + 16 * u;
    const returned = d.over > 0 ? RETURN_WORDS[1] : RETURN_WORDS[0], cap = `Capacity ${mlInt(d.limit)}`;
    const capAt = (xe: number, yb: number) => { say(xe, yb, cap, cs, 500, text3, 'end', { baseline: 'alphabetic' }); return measure(cap, cs, 500); };
    y += rowOf(y, returned, RETURN_WORDS, cs, text3, capAt, measure(`Capacity ${ML}`, cs, 500));
    // where the rest goes: into the peritoneum, and back out of it
    y += 21 * u - cs * lead;
    y += rowOf(y, 'Transudation into the peritoneum', ['Transudation into the peritoneum'], rs, text2, valUnit(mlInt(d.over), '', rs, rs, text), measure(ML, rs, 600));
    y += 20 * u - rs * lead;
    y += rowOf(y, 'Peritoneal reabsorption', ['Peritoneal reabsorption'], rs, text2, valUnit(d.back > 0 ? `−${mlInt(d.back)}` : '0', '', rs, rs, text), measure(`−${ML}`, rs, 600));
    y += 12 * u - rs * lead;
    shapes.push({ k: 'line', x1: 0, y1: y + 0.5, x2: W, y2: y + 0.5, pen: { color: a(text, 0.14), w: 1 } });
    // the answer, and the day's change in ascites
    const ts = 15 * u, ns = 18 * u, ms = 13 * u;
    y += 22 * u;
    const unitW = measure(' mL/day', cs, 500), nTxt = d.net ? mlInt(Math.abs(d.net)) : '0', mark = d.net > 0 ? '▲ ' : d.net < 0 ? '▼ ' : '';
    say(W, y, ' mL/day', cs, 500, text3, 'end', { baseline: 'alphabetic' });
    say(W - unitW, y, nTxt, ns, 600, text, 'end', { baseline: 'alphabetic' });
    const nw = unitW + measure(nTxt, ns, 600);
    if (mark) say(W - nw, y, mark, ms, 600, text, 'end', { baseline: 'alphabetic' });
    const worst = unitW + measure(ML, ns, 600) + measure('▲ ', ms, 600) + 0.6 * em;
    const tl = wrapWords(sw.title, W - worst, ts, 600, measure, Infinity);
    tl.forEach((ln, q) => say(0, y + q * ts * lead, ln, ts, 600, text, 'start', { baseline: 'alphabetic' }));
    y += (mostLines(DAY_TITLES, W - worst, ts, 600, Infinity, tl.length) - 1) * ts * lead + 0.35 * ts;
    label = dayLabel(f, o, forces);
  } else {
    // ── the flow picture ──
    const L = fluidFlows(f, W, FLOW_H);
    for (const b of L.bands) {
      const k = lk(`fluid.band.${b.to}`);
      shapes.push({ k: 'path', pts: bandPts(L.xL + L.NW, b.ly, L.xR, b.ry, b.t, BAND_N), closed: true, fill: fillOf(k) });
    }
    const nodeRect = (n: { id: NodeId; y: number; lh: number }, x: number) => {
      const k = lk(`fluid.node.${n.id}`);
      shapes.push({ k: 'rect', x, y: n.y, w: L.NW, h: Math.max(n.lh, 0.01), r: 2, fill: fillOf(k), ...(k.stroke ? { pen: penOf(k) } : {}) });
    };
    const t = lk('fluid.flow.t'), tv = lk('fluid.flow.tv');
    const size = t.size!, wt = t.weight ?? 500, wv = tv.weight ?? 600;
    for (const n of L.left) {
      nodeRect(n, L.xL);
      // the name and its number are one run, set to the node's left: the value's tspan comes dx 5 after the name
      const v = nodeValue(n.id, f), xe = L.xL - 6;
      say(xe, y + n.cy, v, size, wv, tv.fill ?? text, 'end');
      say(xe - measure(v, size, wv) - 5, y + n.cy, NAMES[n.id], size, wt, t.fill ?? text2, 'end');
    }
    for (const n of L.right) {
      nodeRect(n, L.xR);
      const xs = L.xR + L.NW + 6, v = nodeValue(n.id, f);
      say(xs, y + n.cy, NAMES[n.id], size, wt, t.fill ?? text2, 'start');
      say(xs + measure(NAMES[n.id], size, wt) + 5, y + n.cy, v, size, wv, tv.fill ?? text, 'start');
      if (n.id === 'carried' && n.room > 0.5) {
        const r = lk('fluid.room');
        shapes.push({ k: 'rect', x: L.xR + 0.75, y: n.y + n.lh, w: L.NW - 1.5, h: Math.max(0, n.room - 0.75), r: 2, pen: penOf(r) });
      }
    }
    y += FLOW_H + 4;
    say(W, y + row / 2, 'mL/min', em, 500, text3, 'end');
    y += row + 4;
    y += 2;
    const bs = c.type.name, lines = wrapWords(fluidWords(f), W, bs, 600, measure, 4);
    lines.forEach((l, i) => say(0, y + (i + 0.5) * bs * LH, l, bs, 600, text));
    y += mostLines(FLOW_WORDS, W, bs, 600, 4, lines.length) * bs * LH + 2;
    if (o.forces && forces) {
      y += 4;
      const fw = forcesWords(forces.out, forces.pull), fr = em * 1.25;
      y += 0;   // (the margin-top .1em)
      y += 0.1 * em;
      shapes.push({ k: 'line', x1: 0, y1: y + 0.5, x2: W, y2: y + 0.5, pen: { color: pal.tok('border'), w: 1 } });
      y += 1 + 0.3 * em;
      // (laid out for the widest numbers, so the card keeps its height as they change; the words drawn are the patient's)
      const w1 = measure(fw.caption, em, 500), w2 = measure(FORCES_NET, em, 600), wrap = w1 + w2 + 0.6 * em > W;
      say(0, y + fr / 2, fw.caption, em, 500, text3);
      if (wrap) y += fr;
      // (the answer is a sentence: on a card narrower than it, it wraps to its own lines, each ending at the right edge, never past the box)
      const netLines = measure(fw.net, em, 600) <= W ? [fw.net] : wrapWords(fw.net, W, em, 600, measure, 3), y0 = y;
      for (const ln of netLines) { say(W, y + fr / 2, ln, em, 600, text, 'end'); y += fr; }
      y = y0 + fr * mostLines([FORCES_NET], W, em, 600, 3, netLines.length);
      y += 0.3 * em;
      tug(0, y, W, forces, false);
      y += 1.25 * em;
    }
    if (o.caveat) { y += 4; say(0, y + row / 2, WORDS_CAVEAT, em, 500, text3); y += row; }
    label = `Fluid balance, mL/min: lymph formation ${mlMin(f.made)} (hepatic ${mlMin(f.hep)}, splanchnic ${mlMin(f.spl)}); thoracic duct and lymphatic drainage ${mlMin(f.carried)}, capacity ${mlMin(f.cap)}; peritoneal reabsorption ${mlMin(f.back)}. ${fluidWords(f)}`;
  }
  return { w: W, h: Math.ceil(y + 1), shapes, label };
}

/** The day card's sentence for a screen reader: what the card shows, the wall's forces and the lymph's protein with `forces`. The one source: the frame's own label and `fluidLabel` both read it. */
export function dayLabel(f: Fluid, o: FluidOpts = {}, forces: Forces | null = null): string {
  const d = fluidDay(f), sw = dayWords(d), returnedSaid = d.over > 0 ? 'lymphatics returning at capacity' : 'all returned by lymphatics';
  if (o.only === 'forces') return forces ? wallLabel(forces) + (f.prot != null ? ` The lymph carries ${Math.round(f.prot * 100)} % of the plasma's protein.` : '') : '';
  return `${o.forces && forces && o.only !== 'day' ? `${wallLabel(forces)} ` : ''}Fluid balance, mL/day: ${sw.title}${d.net ? `, ${mlInt(Math.abs(d.net))}` : ''}. `
    + `Lymph formed ${mlInt(d.made)} (hepatic ${mlInt(d.liver)}, splanchnic ${mlInt(d.gut)}); ${returnedSaid}, capacity ${mlInt(d.limit)}. `
    + `Transudation into the peritoneum ${mlInt(d.over)}; peritoneal reabsorption ${mlInt(d.back)}.`
    + (o.forces && o.only !== 'day' && f.prot != null ? ` The lymph carries ${Math.round(f.prot * 100)} % of the plasma's protein.` : '');
}

/** The card's sentence for a screen reader (`forces`: the wall's forces the card draws, null where it has none). */
export const fluidLabel = (f: Fluid | null, o: FluidOpts = {}, forces: Forces | null = null): string => {
  if (!f) return 'Fluid balance: no numbers yet.';
  if (o.window) return dayLabel(f, o, forces);
  return `Fluid balance, mL/min: lymph formation ${mlMin(f.made)}; lymphatic drainage ${mlMin(f.carried)}, capacity ${mlMin(f.cap)}; peritoneal reabsorption ${mlMin(f.back)}. ${fluidWords(f)}`;
};
