// The nightly walk of the Chart across time scales (WS6, 2 Dec 2026): every model patient (every baked history: its days, its events, its medicines), every preset (10 s, 2 min, 1 h, Days, All), every readout rule
// a talk's slides can set on the page (nothing hidden, the true HVPG kept back, a stent in, the right atrium and the portal vein withheld), at the phone, iPad and Mac card widths:
// every lane, word and tick stays inside the Chart's card. Node only; the Chart frame is the one the card draws (bigtime/frame.ts), read from the baked days and a bedside visit at the live edge.
// (A talk plays a patient and sets one of these rules; the Chart reads the record and the rule, not the slide, so the walk covers every talk through them.)
import { measureMath } from '../src/ui/charts/math-metrics.ts';
import { HISTORIES, LOAD } from '../src/ui/histories/index.generated.ts';
import { entriesOf } from '../src/ui/histories/entries.ts';
import { Timeline, type TimelineHost, type Snap } from '../src/ui/timeline/model.ts';
import { buildData, type Data } from '../src/ui/bigtime/data.ts';
import { entryInOf } from '../src/ui/bigtime/marks.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import { PRESETS, SEC } from '../src/ui/bigtime/presets.ts';
import { TRACE_KEY_OF } from '../src/ui/bigtime/measures.ts';
import { fullOf } from '../src/ui/bigtime/use-data.ts';
import { calmedDays } from '../src/engine/hales/portal/trail-calm.js';
import { HV_STENTED } from '../src/engine/hv-flag.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { BASELINE_EM } from '../src/ui/charts/text-layer.ts';
import { tessellate, meshBounds } from '../src/ui/charts/geometry.ts';
import type { Shape, TextShape } from '../src/ui/charts/scene.ts';
import type { Band, RecordSource, TraceKey, Visit } from '../src/ui/bigtime/reader-types.ts';
import { ctxOf } from './charts-helpers.ts';

/** The card's widths on a phone, an iPad and a Mac (the Chart's sheet is the screen less its margins; the least the Chart's card is on each). */
export const CHART_SIZES: Record<string, { w: number; h: number; device: 'phone-portrait' | 'tablet-portrait' | 'desktop' }> = {
  phone: { w: 343, h: 520, device: 'phone-portrait' }, ipad: { w: 700, h: 620, device: 'tablet-portrait' }, mac: { w: 1100, h: 640, device: 'desktop' },
};
/** What a slide can withhold from the readings (hidden.ts): nothing, the true HVPG, a stent's hand-over, the right atrium and the portal vein. */
export const HIDDEN_RULES: Record<string, ReadonlySet<string> | null> = {
  none: null, 'true HVPG kept back': new Set(['trueHVPG']), 'a stent is in': new Set(['trueHVPG', HV_STENTED]), 'RA and PV withheld': new Set(['pv', 'ra']),
};

const S = 1 / 86400;
const host = (): TimelineHost => ({
  snapshot: async () => ({ t: 0, day: 0, params: {} }), restore: (_s: Snap) => undefined, frame: () => null, params: () => ({}), advance: () => undefined, scenarioLabel: () => '',
  labelsOf: () => new Map(), say: () => undefined, announce: () => undefined, now: () => 0, later: () => 0, cancel: () => undefined,
});
const TIERS = [0.004, 0.1, 1, 60].map((s) => s * S);
const wave = (t: number) => Math.sin((t / (0.8 * S)) * Math.PI * 2);
/** a bedside visit of 20 minutes ending at `head`, tiers of 4 ms, 0.1 s, 1 s and 1 min, a beat of 0.8 s in the finest */
const recordAt = (head: number): { rec: RecordSource; visit: Visit } => {
  const visit: Visit = { a: head - 20 * 60 * S, b: head, day: Math.floor(head) };
  const rec: RecordSource = {
    visits: () => [visit],
    band(key: TraceKey, a: number, b: number, maxBin: number): Band {
      const bin = [...TIERS].reverse().find((t) => t <= maxBin + 1e-15) ?? TIERS[0]!;
      const n = Math.max(0, Math.floor((b - a) / bin) + 1), x = new Float64Array(n), lo = new Float32Array(n), hi = new Float32Array(n), mean = new Float32Array(n);
      const amp = bin <= 0.004 * S + 1e-15 ? 0 : Math.min(3, bin / (0.4 * S) * 3), base = key === 'hvpg' ? 12 : 10;
      for (let i = 0; i < n; i++) { x[i] = a + i * bin; const m = base + 2 * (bin < 0.2 * S ? wave(x[i]!) : 0); mean[i] = m; lo[i] = m - amp; hi[i] = m + amp; }
      return { x, lo, hi, mean, n, bin };
    },
    slow(_key: string, a: number, b: number, maxBin: number) {
      const bin = [...TIERS].reverse().find((t) => t <= maxBin + 1e-15 && t >= S) ?? S, n = Math.floor((b - a) / bin) + 1;
      return { x: Array.from({ length: n }, (_, i) => a + i * bin), y: Array.from({ length: n }, () => 1.5) };
    },
  };
  return { rec, visit };
};

export interface Patient { id: string; name: string; data: (hidden: ReadonlySet<string> | null) => Data; head: number }
/** Every baked history as the Chart reads it: its calmed days, its events and medicines, its newest day as the live edge. */
export async function patients(): Promise<Patient[]> {
  const out: Patient[] = [];
  for (const h of HISTORIES) {
    const b = await LOAD[h.id]!();
    const tl = new Timeline(host());
    tl.adopt(entriesOf(b, h.name), b.snap.params);
    const entries = tl.entries().map((e) => entryInOf(e as Parameters<typeof entryInOf>[0]));
    const days = b.days as unknown as Parameters<typeof calmedDays>[0];
    const calm = (key: string) => (days.length && key in (days[days.length - 1] as { v: Record<string, number> }).v ? (calmedDays(days, key) as { x: number[]; mid: number[] }) : null);
    out.push({ id: h.id, name: h.name, head: b.days[b.days.length - 1]!.day, data: (hidden) => buildData({ calm, entries, labelsOf: () => new Map(), hidden }) });
  }
  return out;
}

const wordBox = (t: TextShape) => {
  // (an equation's letters are STIX Two Math, measured as STIX sets them)
  const w = (t.font === 'math' ? measureMath(t.s, t.size) : measure(t.s, t.size, t.weight ?? 500)) + (t.ls ? t.ls * t.size * t.s.length : 0);
  const x0 = t.anchor === 'end' ? t.x - w : t.anchor === 'middle' ? t.x - w / 2 : t.x;
  const top = t.y - (t.baseline === 'top' ? 0 : t.baseline === 'middle' ? 0.5 : BASELINE_EM) * t.size;
  return { x0, x1: x0 + w, y0: top, y1: top + t.size };
};
const paints = (s: Shape): boolean => (s.k === 'text' ? s.s !== '' && (s.alpha ?? 1) > 0 : s.k === 'rect' ? s.w > 0.01 && s.h > 0.01 : s.k === 'circle' ? s.r > 0.01 : true);

/** What stands outside the card in one frame of the Chart, as words: a word past the box, a shape past it, a lane out of the plot, an axis word that touches the next. */
export function chartProblems(i: BigIn, size: keyof typeof CHART_SIZES): string[] {
  const sz = CHART_SIZES[size]!, { frame, geo } = bigFrame({ ...i, h: sz.h }, ctxOf('light', sz.w, sz.device)), out: string[] = [];
  const shapes = frame.shapes.filter(paints);
  for (const s of shapes) {
    if (s.k !== 'text' || s.rot) continue;
    const b = wordBox(s), over = Math.max(-b.x0, b.x1 - frame.w, -b.y0, b.y1 - frame.h);
    if (over > 0.5) out.push(`"${s.s}" is ${over.toFixed(1)} px outside the card`);
    if (s.size < 12) out.push(`"${s.s}" is ${s.size} px, under 12`);
  }
  const m = meshBounds(tessellate(shapes));
  if (m && (m.x0 < -2 || m.y0 < -2 || m.x1 > frame.w + 2 || m.y1 > frame.h + 2)) out.push(`shapes reach ${JSON.stringify(m)} outside the ${frame.w} x ${frame.h} card`);
  for (const l of geo.lanes) {
    if (l.t < -0.5 || l.t + l.h > geo.bottom + 0.5) out.push(`lane ${l.id} (${l.t.toFixed(0)}..${(l.t + l.h).toFixed(0)}) is outside the plot (to ${geo.bottom.toFixed(0)})`);
    if (l.h < 34 - 1e-6) out.push(`lane ${l.id} is ${l.h.toFixed(1)} px, under its floor`);
  }
  const ticks = (frame.shapes as TextShape[]).filter((s) => s.k === 'text' && !s.rot && s.y >= geo.bottom + 15 && s.y <= geo.bottom + 22)
    .map((t) => { const b = wordBox(t); return [b.x0, b.x1, t.s] as const; }).sort((p, q) => p[0] - q[0]);
  for (let k = 1; k < ticks.length; k++) if (ticks[k]![0] < ticks[k - 1]![1] - 0.01) out.push(`tick "${ticks[k - 1]![2]}" touches "${ticks[k]![2]}"`);
  return out;
}

/** The Chart of one patient at one preset under one rule, as the card builds it (the window ends at the live edge; "Days" a week of days; "All" the whole stay). */
export function chartIn(p: Patient, preset: (typeof PRESETS)[number], hidden: ReadonlySet<string> | null): BigIn {
  const d = p.data(hidden), { rec, visit } = recordAt(p.head), full = d.empty ? ([0, 1] as const) : fullOf(d.full, [visit.a, visit.b], visit.b);
  const win: [number, number] = preset.span == null ? [full[0], full[1]] : [Math.max(full[0], visit.b - preset.span), visit.b];
  const on = Object.keys(TRACE_KEY_OF).concat(['asc', 'shunt', 'lsm', 'co']).filter((id) => id in d.series);
  return { series: d.series, hvpg: d.hvpg, stentDay: d.stentDay, stentAt: d.stentAt, on, lines: d.lines, meds: d.meds, full, win, cursor: null, h: 600, rec };
}
