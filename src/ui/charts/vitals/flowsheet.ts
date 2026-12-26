// The flowsheet (tool { kind: 'vitals', course }): heart rate, blood pressure and hemoglobin, or with `pressures` the portal pressures, one column a step, filling in as the talk goes
// (owner, 25 Dec 2026, of the old card: "the data card with vitals suck"; docs/approved/vitals-flowsheet.md). Every mark carries its number, so there is no axis. A pure frame.
import { hvpgBesideStent, hvpgNotMeasurable, psgSev, PSG } from '../../../engine/hv-flag.ts';
import { MAP_BETA_CUT, SBP_BETA_CUT } from '../../../engine/model/kidney-cuts.ts';
import { TRANSFUSE } from '../../../engine/model/transfusion-cuts.ts';
import { tenthGap } from '../../text/line.ts';
import { VITALS } from '../../tests/kit/vital-read.js';
import type { ChartCtx } from '../Chart.tsx';
import type { Rgba } from '../colour.ts';
import { fmt } from '../fmt.ts';
import { meanOf } from '../mean.ts';
import { measure } from '../measure.ts';
import { fitHeight, paperAsk, type Frame, type Shape, type TextShape } from '../scene.ts';

export type Fp = Readonly<Record<string, number | null | undefined>>;
/** One step of the course: its column's name and the model's readings there (null until they are worked out). */
export interface Moment { name: string; fp: Fp | null }
export interface FlowSpec {
  /** every step of the course, the ones not reached yet included: the columns and scales are sized for all of them, so nothing moves as the chart fills */
  moments: readonly Moment[];
  /** the step this slide stands at (an index into moments) */
  now: number;
  /** the portal pressures in place of the blood pressure: HVPG over wedged and free, portal vein, heart rate (his "instead of BP show the HVPG", 26 Dec) */
  pressures?: boolean;
  /** shade the transfusion target under the hemoglobin */
  target?: boolean;
  /** show where the hemoglobin settles by 48 hours (held back until the talk has asked about it) */
  later?: boolean;
  /** the room the data card leaves the chart (px): the strips give up height to stand in it, never the words */
  room?: number;
}

/** The hours by which the plasma has all but refilled, and the fall from which the hemoglobin's later value is worth a column of its own. */
export const HB_LATER_H = 48, HB_LAG = 0.3;

const HR_CUT = VITALS.find((v: { id: string }) => v.id === 'hr')!.cut;
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : NaN);
export interface Reading { hr: number; sbp: number; dbp: number; map: number; hb: number; hbTo: number;
  pv: number; whvp: number; fhvp: number; hvpg: number; psg: number; gone: 'stent' | 'blocked' | null }
export const readingOf = (fp: Fp | null): Reading => {
  // (no HVPG, wedged or free where a catheter does not read it: beside a stent the PSG stands there, hv-flag.ts)
  const gone = hvpgNotMeasurable(fp) ? 'blocked' : hvpgBesideStent(fp) ? 'stent' : null;
  const whvp = gone ? NaN : num(fp?.whvp), fhvp = gone ? NaN : num(fp?.fhvp);
  // (the gradient of the two printed tenths, as every HVPG on a card: the engine's own when a side is missing)
  return { hr: num(fp?.hr), sbp: num(fp?.sbp), dbp: num(fp?.dbp), map: num(fp?.map), hb: num(fp?.hb), hbTo: num(fp?.hbTo), pv: num(fp?.pv), whvp, fhvp,
    hvpg: gone ? NaN : num(tenthGap(whvp, fhvp, num(fp?.hvpg))), psg: gone === 'stent' ? num(fp?.ppg) : NaN, gone };
};
const gradientWords = (r: Reading): string => {
  if (r.gone === 'stent') return `${PSG.name.toLowerCase()} ${fmt(r.psg, 1)}`;
  return r.gone ? 'HVPG not measurable' : `HVPG ${fmt(r.hvpg, 1)}, wedged ${fmt(r.whvp, 1)}, free ${fmt(r.fhvp, 1)}`;
};
const lagOf = (r: Reading): boolean => Math.abs(r.hbTo - r.hb) >= HB_LAG;
const bp = (r: Reading): string => (Number.isFinite(r.sbp) && Number.isFinite(r.dbp) ? `${fmt(r.sbp, 0)}/${fmt(r.dbp, 0)}` : '—');
const mapWords = (r: Reading): string => (Number.isFinite(r.sbp) && Number.isFinite(r.dbp) ? `(${meanOf(r.sbp, r.dbp, r.map)})` : '');
/** Which readings are past the bedside monitor's own cut-offs. */
export const alarms = (r: Reading) => ({ hr: r.hr > HR_CUT, bp: r.sbp < SBP_BETA_CUT || r.map < MAP_BETA_CUT, hb: r.hb < TRANSFUSE.lo });

export function flowLabel(spec: FlowSpec): string {
  const said = spec.moments.slice(0, spec.now + 1).map((m) => {
    const r = readingOf(m.fp);
    if (spec.pressures) return `${m.name}, ${gradientWords(r)}, portal vein ${fmt(r.pv, 1)}, heart rate ${fmt(r.hr, 0)}`;
    return `${m.name}, heart rate ${fmt(r.hr, 0)}, blood pressure ${bp(r)}, hemoglobin ${fmt(r.hb, 1)}`;
  });
  const last = readingOf(spec.moments[spec.now]?.fp ?? null);
  // (a later chart says an earlier one in full, so the notes print the later alone: handout.ts supersededCharts, which passes over a "this case" sentence)
  const to = spec.later && lagOf(last) ? ` This case settles near ${fmt(last.hbTo, 1)} g/dL of hemoglobin by ${HB_LATER_H} hours.` : '';
  return `${spec.pressures ? 'Portal pressures' : 'Vital signs'} at each step: ${said.join('; ')}.${spec.pressures ? '' : to}`;
}

/** The scale of one strip: the course's own lowest and highest, never closer than `span` apart, so a small change is not drawn as a large one. */
export function scaleOf(values: readonly number[], span: number): { lo: number; hi: number } {
  const v = values.filter(Number.isFinite);
  if (!v.length) return { lo: 0, hi: span };
  const min = Math.min(...v), max = Math.max(...v), extra = Math.max(0, span - (max - min)) / 2;
  return { lo: min - extra, hi: max + extra };
}

export function flowsheetFrame(spec: FlowSpec, c: ChartCtx): Frame {
  const fs = c.type.sm, W = Math.max(240, Math.round(c.w)), pal = c.pal;
  const text = pal.tok('text'), text2 = pal.tok('text-2'), text3 = pal.tok('text-3'), border = pal.tok('border');
  const bpInk = pal.tok('tr-cav'), hbInk = pal.tok('tr-ra'), alarm = pal.tok('danger'), good = pal.tok('tr-cav'), ground = pal.tok('surface-2');
  const tint = (col: Rgba, a: number): Rgba => [col[0], col[1], col[2], col[3] * a];

  const all = spec.moments.map((m) => readingOf(m.fp)), shown = all.slice(0, spec.now + 1), now = spec.now;
  const press = !!spec.pressures, lag = !press && all.some(lagOf), cols = spec.moments.length + (lag ? 1 : 0), later = lag && !!spec.later && lagOf(shown[now]!);
  // (the units are set at the smallest size a chart word takes, so the columns get the width)
  const unit = 12, wedged = all.some((r) => !r.gone), gap = all.every((r) => r.gone === 'stent') ? PSG.short : 'HVPG';
  const names = press ? [measure(gap, fs, 600), measure('WHVP', unit, 600)] : [measure('g/dL', unit, 500)];
  const gutter = Math.ceil(Math.max(measure('mmHg', unit, 500), measure('/min', unit, 500), ...names)) + 6;
  const cw = (W - gutter) / cols, cx = (i: number) => gutter + cw * (i + 0.5);
  // the numbers grow with the column, never past it: the step now is read from the back of the room
  const fit = (s: string, size: number, wt: number, room: number) => Math.max(unit, Math.min(size, Math.floor((size * room) / Math.max(1, measure(s, size, wt)))));
  const big = fit('108/88', Math.round(fs * 1.5), 600, cw - 4), mid = fit('108/88', Math.round(fs * 1.1), 600, cw - 4);

  const line = fs + 4, headH = line + 8;
  // each strip: its number's line, then the plot (the capsule's two end numbers take a line each)
  const want = press ? { hr: 26, bp: 50, hb: 30 } : { hr: 34, bp: 46, hb: spec.target ? 52 : 26 };
  const words = headH + 3 * (big + 8) + (press ? 2 : 1) * line + 8;
  const full = words + want.hr + want.bp + want.hb;
  const room = spec.room && spec.room > 0 ? fitHeight(spec.room, c) : full;
  const k = Math.max(0.5, Math.min(1, (room - words) / (full - words)));
  const h = { hr: Math.round(want.hr * k), bp: Math.round(want.bp * k), hb: Math.round(want.hb * k) };
  const own = words + h.hr + h.bp + h.hb, H = Math.round(paperAsk(own, c));
  // (on paper the page may ask for a taller figure: the plots take it, so no blank stands under the last strip)
  if (H > own + 1) for (const s of ['hr', 'bp', 'hb'] as const) h[s] *= (H - words) / (own - words);

  const shapes: Shape[] = [];
  const say = (x: number, y: number, s: string, color: Rgba, o: Partial<TextShape> = {}) => shapes.push({ k: 'text', x, y, s, size: fs, weight: 500, color, anchor: 'middle', ...o });
  // the step now stands on a soft ground, the height of the chart
  shapes.push({ k: 'rect', x: cx(now) - cw / 2 + 1, y: 0, w: cw - 2, h: H, r: 10, fill: ground, key: 'now' });
  spec.moments.slice(0, now + 1).forEach((m, i) => say(cx(i), fs + 5, m.name, i === now ? text : text3, { weight: i === now ? 600 : 500, key: `head-${i}` }));
  if (later) say(cx(spec.moments.length), fs + 5, `${HB_LATER_H} h`, text3, { key: 'head-later' });

  let top = headH;
  const strip = (name: string, units: string, height: number) => {
    const at = { num: top + big + 2, top: top + big + 8, bottom: top + big + 8 + height };
    shapes.push({ k: 'line', x1: 0, y1: top + 1, x2: W, y2: top + 1, pen: { color: border, w: 1 }, key: `rule-${name}` });
    say(0, at.num - (big - fs) / 2, name, text2, { anchor: 'start', weight: 600, key: `name-${name}` });
    if (units) say(0, at.num - (big - fs) / 2 + line, units, text3, { anchor: 'start', size: unit, key: `unit-${name}` });
    top = at.bottom;
    return at;
  };
  const value = (i: number, y: number, s: string, ink: Rgba, bad: boolean, key: string) => say(cx(i), y, s, bad ? alarm : i === now ? ink : text3,
    { size: i === now ? big : mid, weight: 600, reading: true, key: `${key}-${i}` });
  const dotsLine = (pts: readonly number[], color: Rgba, key: string) => { if (pts.length > 2) shapes.push({ k: 'path', pts, pen: { color, w: 2, cap: 'round', join: 'round' }, key }); };
  const dot = (x: number, y: number, i: number, color: Rgba, key: string) => shapes.push(
    { k: 'circle', cx: x, cy: y, r: i === now ? 5 : 3.5, fill: i === now ? color : tint(color, 0.55), key: `${key}-${i}` });

  // heart rate
  const heart = () => {
    const hrAt = strip('HR', '/min', h.hr), hrS = scaleOf(all.map((r) => r.hr), 40);
    const hrY = (v: number) => hrAt.bottom - 6 - ((v - hrS.lo) / (hrS.hi - hrS.lo)) * (h.hr - 12);
    dotsLine(shown.flatMap((r, i) => (Number.isFinite(r.hr) ? [cx(i), hrY(r.hr)] : [])), tint(text, 0.55), 'hr-line');
    shown.forEach((r, i) => {
      value(i, hrAt.num, fmt(r.hr, 0), text, alarms(r).hr, 'hr');
      if (Number.isFinite(r.hr)) dot(cx(i), hrY(r.hr), i, alarms(r).hr ? alarm : text, 'hr-dot');
    });
  };

  // blood pressure: a bar from diastolic to systolic, the mean marked across it
  const blood = () => {
    const bpAt = strip('BP', 'mmHg', h.bp + line), bpS = scaleOf(all.flatMap((r) => [r.sbp, r.dbp]), 60);
    const bpY = (v: number) => bpAt.top + 4 + (1 - (v - bpS.lo) / (bpS.hi - bpS.lo)) * (h.bp - 8);
    shown.forEach((r, i) => {
      value(i, bpAt.num, bp(r), bpInk, alarms(r).bp, 'bp');
      say(cx(i), bpAt.bottom - 4, mapWords(r), alarms(r).bp ? alarm : i === now ? bpInk : text3, { key: `map-${i}` });
      if (!Number.isFinite(r.sbp) || !Number.isFinite(r.dbp)) return;
      const col = alarms(r).bp ? alarm : bpInk, x = cx(i), y0 = bpY(r.sbp), y1 = bpY(r.dbp), bw = i === now ? 12 : 9;
      shapes.push({ k: 'rect', x: x - bw / 2, y: y0, w: bw, h: Math.max(bw, y1 - y0), r: bw / 2, fill: tint(col, i === now ? 0.45 : 0.25), key: `bp-bar-${i}` });
      if (Number.isFinite(r.map)) shapes.push({ k: 'rect', x: x - bw / 2 - 2, y: bpY(r.map) - 1.5, w: bw + 4, h: 3, r: 1.5, fill: i === now ? col : tint(col, 0.7), key: `bp-map-${i}` });
    });
  };

  // the gradient as a bar from the free pressure to the wedged, its length the HVPG, then the portal vein's own pressure
  const gradient = () => {
    const wedge = pal.tok('tr-wedge'), free = pal.tok('tr-hv'), wedgeInk = pal.tok('tr-wedge-ink'), freeInk = pal.tok('tr-hv-ink');
    const at = strip(gap, '', h.bp + 2 * line), top = at.top + line, ys = scaleOf(all.flatMap((r) => [r.whvp, r.fhvp]), 24);
    const y = (v: number) => top + 3 + (1 - (v - ys.lo) / (ys.hi - ys.lo)) * (h.bp - 6);
    if (wedged) {
      say(0, at.top + line - 5, 'WHVP', wedgeInk, { anchor: 'start', size: unit, weight: 600, key: 'name-WHVP' });
      say(0, at.bottom - 4, 'FHVP', freeInk, { anchor: 'start', size: unit, weight: 600, key: 'name-FHVP' });
    }
    shown.forEach((r, i) => {
      if (r.gone) {
        // (the column says which gradient it is where the wedged pressure would stand)
        value(i, at.num, fmt(r.gone === 'stent' ? r.psg : NaN, 1), text, psgSev(r.psg) === 'danger' && r.gone === 'stent', 'hvpg');
        if (r.gone === 'stent' && gap !== PSG.short) say(cx(i), at.top + line - 5, PSG.short, i === now ? text2 : text3, { key: `psg-${i}` });
        return;
      }
      value(i, at.num, fmt(r.hvpg, 1), text, false, 'hvpg');
      say(cx(i), at.top + line - 5, fmt(r.whvp, 1), i === now ? wedgeInk : text3, { reading: true, key: `whvp-${i}` });
      say(cx(i), at.bottom - 4, fmt(r.fhvp, 1), i === now ? freeInk : text3, { reading: true, key: `fhvp-${i}` });
      if (!Number.isFinite(r.whvp) || !Number.isFinite(r.fhvp)) return;
      const x = cx(i), y0 = y(r.whvp), y1 = y(r.fhvp), bw = i === now ? 12 : 9, a = i === now ? 1 : 0.65;
      shapes.push({ k: 'rect', x: x - bw / 2, y: y0, w: bw, h: Math.max(6, y1 - y0), r: 3, fill: tint(text, i === now ? 0.2 : 0.12), key: `gap-${i}` });
      shapes.push({ k: 'rect', x: x - bw / 2 - 3, y: y0 - 1.5, w: bw + 6, h: 3, r: 1.5, fill: tint(wedge, a), key: `gap-wedge-${i}` });
      shapes.push({ k: 'rect', x: x - bw / 2 - 3, y: y1 - 1.5, w: bw + 6, h: 3, r: 1.5, fill: tint(free, a), key: `gap-free-${i}` });
    });
  };
  const portal = () => {
    const ink = pal.tok('tr-pv'), at = strip('PV', 'mmHg', h.hb), ys = scaleOf(all.map((r) => r.pv), 12);
    const y = (v: number) => at.bottom - 6 - ((v - ys.lo) / (ys.hi - ys.lo)) * (h.hb - 12);
    dotsLine(shown.flatMap((r, i) => (Number.isFinite(r.pv) ? [cx(i), y(r.pv)] : [])), tint(ink, 0.55), 'pv-line');
    shown.forEach((r, i) => {
      value(i, at.num, fmt(r.pv, 1), pal.tok('tr-pv-ink'), false, 'pv');
      if (Number.isFinite(r.pv)) dot(cx(i), y(r.pv), i, ink, 'pv-dot');
    });
  };

  // hemoglobin: level while the bleed is fresh, then (dashed) where it settles once the plasma has refilled
  const haemoglobin = () => {
    const hbAt = strip('Hb', 'g/dL', h.hb);
    const hbS = scaleOf([...all.flatMap((r) => [r.hb, r.hbTo]), ...(spec.target ? [TRANSFUSE.lo, TRANSFUSE.hi] : [])], spec.target ? 2.4 : 4);
    const hbY = (v: number) => hbAt.bottom - 7 - ((v - hbS.lo) / (hbS.hi - hbS.lo)) * (h.hb - 12);
    if (spec.target) {
      const y0 = hbY(TRANSFUSE.hi), y1 = hbY(TRANSFUSE.lo);
      shapes.push({ k: 'rect', x: gutter, y: y0, w: W - gutter, h: y1 - y0, r: Math.min(4, (y1 - y0) / 2), fill: tint(good, 0.2), zone: true, key: 'target' });
      // (a band thinner than its words carries them just above it)
      const at = y1 - y0 < fs + 2 ? y0 - 4 : (y0 + y1) / 2 + fs * 0.35;
      say(gutter + 4, at, `Target ${TRANSFUSE.lo} to ${TRANSFUSE.hi}`, text2, { anchor: 'start', weight: 600, key: 'target-name' });
    }
    dotsLine(shown.flatMap((r, i) => (Number.isFinite(r.hb) ? [cx(i), hbY(r.hb)] : [])), tint(hbInk, 0.55), 'hb-line');
    shown.forEach((r, i) => {
      value(i, hbAt.num, fmt(r.hb, 1), hbInk, alarms(r).hb, 'hb');
      if (Number.isFinite(r.hb)) dot(cx(i), hbY(r.hb), i, hbInk, 'hb-dot');
    });
    const last = shown[now]!;
    if (later) {
      const x = cx(spec.moments.length), y = hbY(last.hbTo);
      shapes.push({ k: 'line', x1: cx(now) + 7, y1: hbY(last.hb), x2: x - 7, y2: y, pen: { color: tint(hbInk, 0.7), w: 2, dash: [4, 4], cap: 'round' }, key: 'hb-later-line' });
      shapes.push({ k: 'circle', cx: x, cy: y, r: 4, pen: { color: hbInk, w: 2 }, key: 'hb-later-dot' });
      say(x, hbAt.num, fmt(last.hbTo, 1), last.hbTo < TRANSFUSE.lo ? alarm : hbInk, { size: mid, weight: 600, reading: true, key: 'hb-later' });
    }
  };
  if (press) { gradient(); portal(); heart(); }
  else { heart(); blood(); haemoglobin(); }
  return { w: W, h: H, shapes, label: flowLabel(spec) };
}
