// The timeline chart as a frame (docs/approved/timeline-chart.md): stacked lanes on one day axis, the medicine bars above them, the event lines and their words, a crosshair that reads every lane.
// A pure function of its inputs and the box (layout from the F mocks, `gen3.mjs`): the lines are the chart GPU's, the words its text layer. Coordinates are CSS px in the box.
import type { ChartCtx } from '../charts/Chart.tsx';
import { contrast, type Rgba } from '../charts/colour.ts';
import { measure } from '../charts/measure.ts';
import { pen, type Frame, type Shape } from '../charts/scene.ts';
import { fmt } from '../charts/fmt.ts';
import { pushSlab } from '../charts/slab.ts';
import { M as SHELL } from '../shell/metrics.ts';
import type { Palette } from '../charts/palette.ts';
import { HVPG_CUTS } from '../../engine/hales/portal/pressure-cuts.js';
import { PSG } from '../../engine/hv-flag.ts';
import { VARIX_NONE_MM, VARIX_LARGE_MM } from '../../engine/hales/portal/grades.js';
import { FLOW_CUTS } from '../../engine/hales/portal/flow-cuts.js';
import { LSM_CUTS } from '../../engine/hales/portal/lsm-cuts.js';
import { SSM_CUTS } from '../../engine/hales/portal/ssm-cuts.js';
import { MAP_BETA_CUT } from '../../engine/hales/portal/kidney-cuts.js';
import { MEASURE_OF, HVPG, HE_CUTS, laneOf, nameAt, type LaneId, type Measure } from './measures.ts';
import { causesOf, ON_LINE, type MarkLine, type MedBar, type Tone } from './marks.ts';
import { maxOf, pointsIn, tickStep, valueAt, type Series } from './record.ts';
import { linearOf, type Pace } from './pace.ts';
import { beadRoom, bedsideDays, bedsideWord, dayWord, joinedSeries, newestOf, viewVisit, type NowPoint } from './view.ts';
import { TRACE_KEY_OF } from './measures.ts';
import { startFrom } from './data.ts';
import type { Band, RecordSource, Visit } from './reader-types.ts';
import { meanWeight, meanWidthS, secPerPx, smoothBand } from './smooth.ts';
import { capPoints, clockWord, decimalsFor, lengthWord, maxBinFor, placeWords, ticksOf, wordW, DAY_S, type AxisWord } from './lod.ts';
import { BASELINE_EM } from '../charts/text-layer.ts';

export interface BigIn {
  /** the record by measure id, in the record's own units (a pressure in mmHg, ascites in L, the shunt as 0..1) */
  series: Readonly<Record<string, Series | undefined>>;
  /** the HVPG, or null while the model's true HVPG is not shown (Budd-Chiari) */
  hvpg: Series | null;
  /** the day the first stent went in, or null: from then on the lane reads the gradient across the stent (the PSG) and no HVPG (hv-flag.ts, F-17) */
  stentDay?: number | null;
  /** the measures drawn, by id */
  on: readonly string[];
  lines: readonly MarkLine[];
  meds: readonly MedBar[];
  /** the whole run, and the days the chart shows */
  full: readonly [number, number];
  win: readonly [number, number];
  /** the day the crosshair is on, or null (the lane titles then read the newest day) */
  cursor: number | null;
  /** a phone: the "+N" group opened by a tap (its first event's id), or null */
  open?: string | null;
  /** the box's height, px */
  h: number;
  /** the bedside visits (default: the record's); each is a piece of its own on the axis */
  visits?: readonly Visit[];
  /** the record the window is drawn from, down to the beats: inside a visit a line is read from its tiers (band or line by the window's width), outside it from the days */
  rec?: RecordSource | null;
  /** the model's own readings at the record's head (view.ts NowPoint): a line's end at now says them, as the header and the dock do */
  now?: NowPoint | null;
  /** Mean: windows of two minutes or less draw the trailing mean of the beats instead of the beats (default Beats) */
  mean?: boolean;
  /** the stay moment the first stent opened (WS4 `Data.stentAt`): the HVPG ends there, the PSG begins; falls back to the stent's day */
  stentAt?: number | null;
}

/** where things are in the box, for the card's pointer (a day from an x) */
export interface Geo {
  w: number; h: number; L: number; R: number; top: number; bottom: number;
  x0: number; x1: number;
  X(day: number): number; dayAt(x: number): number;
  /** the axis, and where each bedside visit stands in px (a tap on one eases the window to it) */
  pace: Pace;
  visits: readonly { visit: Visit; x0: number; x1: number }[];
  lanes: readonly { id: LaneId; t: number; h: number }[];
  /** the phone's "+N" ticks (and an opened group's first line): where a tap opens or closes one */
  groups: readonly { key: string; x: number; n: number }[];
}

// (no EKG lane: owner, 2 Dec, "no need for EKG graph on chart"; the beats still time the bands and the Beats choice)
const WEIGHT: Record<LaneId, number> = { p: 3, hvpg: 1.5, stiff: 1.5, spl: 1.3, plt: 1.3, asc: 1.7, shunt: 1.7, co: 1.4, bp: 1.4, hr: 1.2, vx: 1.3, he: 1.3, habr: 1.2 };
const ORDER: readonly LaneId[] = ['p', 'hvpg', 'stiff', 'spl', 'plt', 'asc', 'shunt', 'co', 'bp', 'hr', 'vx', 'he', 'habr'];
/** which lanes stay when not every chosen one fits: the gradients' lane first (the header's own reading, the HVPG or after a stent the PSG), then the order they are drawn in
 *  (3 Dec audit #3: a phone kept the pressures and left out the lane the header reads) */
export const KEEP: readonly LaneId[] = ['hvpg', ...ORDER.filter((id) => id !== 'hvpg')];
export const ROW_H = 17, MED_H = 24, AXIS_H = 24, GAP = 22;
/** the strip at the top of each lane that holds its title: the lines are drawn below it, so a title never sits on a curve */
export const TITLE_H = 20;

/** The area under a volume's line: its alpha at the line and at the foot (the six 7% bands it replaces stacked to about 35% at the line and 7% at the foot). */
export const AREA_ALPHA = { top: 0.35, foot: 0.04 } as const;
type Grid = Extract<Shape, { k: 'grid' }>;
/** a band of colour smooth in height, across [x0, x1]: `stops` from the foot up (value, colour with its alpha), blended between on the GPU (one grid, two columns) */
export function vWash(x0: number, x1: number, Y: (v: number) => number, max: number, stops: readonly (readonly [number, Rgba])[]): Grid {
  const at = (v: number): Rgba => {
    const i = stops.findIndex(([sv]) => sv >= v);
    if (i <= 0) return stops[Math.max(0, i)]![1];
    const [va, ca] = stops[i - 1]!, [vb, cb] = stops[i]!, t = vb > va ? (v - va) / (vb - va) : 1;
    return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t, ca[3] + (cb[3] - ca[3]) * t];
  };
  const vs = [0, ...stops.map(([v]) => v).filter((v) => v > 0 && v < max), max];
  const ys: number[] = [], cs: number[] = [];
  for (let i = 0; i < 2; i++) for (const v of vs) { ys.push(Y(v)); cs.push(...at(v)); }
  return { k: 'grid', rows: vs.length, xs: [x0, x1], ys, cs };
}
/** the HVPG lane's zone wash: green to 5, green to amber to 10, amber to red to the bleeding cut, red above; its alpha rising with it (the 40 bands' own values, now joined smoothly) */
export function hvpgWash(pal: Palette): (readonly [number, Rgba])[] {
  const k = 1.6, ok = pal.tok('ok'), am = pal.tok('caution'), red = pal.tok('danger');
  return [[0, pal.alpha(ok, 0.08 * k)], [HVPG_CUTS.amber, pal.alpha(ok, 0.08 * k)], [HVPG_CUTS.red, pal.alpha(am, 0.12 * k)], [HVPG_CUTS.bleed, pal.alpha(red, 0.16 * k)], [1e9, pal.alpha(red, 0.16 * k)]];
}
/** a bar that fades out to its right end: `c` at x0, nothing at x1, smooth between (one grid) */
export function hFade(x0: number, x1: number, y: number, h: number, c: Rgba): Grid {
  const c0 = [...c], c1 = [c[0], c[1], c[2], 0];
  return { k: 'grid', rows: 2, xs: [x0, x1], ys: [y, y + h, y, y + h], cs: [...c0, ...c0, ...c1, ...c1] };
}
/** the area under a line down to `base`, `col` at `a.top` alpha at the line fading to `a.foot` at the foot, one column a point of the line */
export function areaFade(pts: readonly number[], base: number, col: Rgba, a: { top: number; foot: number }): Grid {
  const xs: number[] = [], ys: number[] = [], cs: number[] = [];
  for (let i = 0; i < pts.length; i += 2) { xs.push(pts[i]!); ys.push(pts[i + 1]!, base); cs.push(col[0], col[1], col[2], col[3] * a.top, col[0], col[1], col[2], col[3] * a.foot); }
  return { k: 'grid', rows: 2, xs, ys, cs };
}

const OWN_TOKEN: Readonly<Record<string, string>> = { shunt: 'ot-shunt', lsm: 'ot-lsm', asc: 'ot-asc', 'tr-sv': 'origin-spleen', 'tr-smv': 'origin-smv' };
/** a measure's colour, and its ink for words (the palette's `-ink` twin where it has one; the shunt and the origin colours are the figure's own) */
export function colourOf(pal: Palette, tok: string): Rgba {
  if (pal.has(tok)) return pal.tok(tok);
  // (the readings with no trace token of their own wear the look table's Over time colours and the origin lens's; never a colour typed here, UI review C-15)
  const own = OWN_TOKEN[tok];
  if (own && pal.has(own)) return pal.tok(own);
  return pal.tok('text-2');
}
/** the colour as a word wears it: the palette's `-ink` twin, or the colour drawn toward the text colour just far enough to read on the card (4.5:1) */
export function inkOf(pal: Palette, tok: string): Rgba {
  if (pal.has(`${tok}-ink`)) return pal.tok(`${tok}-ink`);
  const c = colourOf(pal, tok), card = pal.tok('surface');
  for (let k = 100; k >= 0; k -= 8) { const m = k === 100 ? c : pal.mix('srgb', c, k, pal.tok('text'), 100 - k); if (contrast(m, card) >= 4.6) return m; }
  return pal.tok('text');
}
/** the measures a frame may end a line for, in lane order: the HVPG first when it is on, then each chosen measure with a record */
const MEASURES_ON = (inp: BigIn): Measure[] => [
  ...(inp.on.includes('hvpg') && inp.hvpg && MEASURE_OF.hvpg ? [MEASURE_OF.hvpg] : []),
  ...ORDER.flatMap((id) => laneOf(id).filter((m) => m.id !== 'hvpg' && inp.on.includes(m.id) && !!inp.series[m.id])),
];
const toneInk = (pal: Palette, t: Tone): Rgba => (t === 'change' ? pal.tok('text') : t === 'ok' ? inkOf(pal, 'ok') : t === 'caution' ? inkOf(pal, 'caution') : t === 'danger' ? inkOf(pal, 'danger') : pal.tok('text-2'));

interface LaneSpec { id: LaneId; ms: readonly Measure[]; max: number; ticks: readonly number[]; tickWords?: (v: number) => string; cuts: readonly { v: number; word: string; below?: boolean; ink: 'text-2' | 'text-3' | 'danger' }[]; fill?: boolean; zone?: boolean }

type Cut = LaneSpec['cuts'][number];
/** Where each cut-off's word stands in a lane of height h whose top is t (cuts lowest first; null where it has no clear place). A word under its line stays inside its lane
 *  (in a short lane "CSPH 10" stood on the axis's own words, 2 Dec); where the room under its line is too short it stands over its line, never pressed up onto it (on a sideways
 *  iPhone the dotted line ran through "CSPH 10", 3 Dec). A word over its line that meets another goes under it where that fits. No cut-off line of its lane, its own or
 *  another's, runs through a word. A word that only grazes the one under it stands up to half a line higher (an iPhone's "Large varix 5 mm" over "Varix seen 2.5 mm"). */
export const cutPlaces = (s: Pick<LaneSpec, 'cuts' | 'max'>, t: number, h: number, fs: number): { cut: Cut; at: [number, number, number] | null }[] => {
  const Y = (v: number) => t + h - v / s.max * (h - TITLE_H), said: [number, number][] = [];
  return [...s.cuts].sort((a, b) => a.v - b.v).map((cut) => {
    // (the word's box stands 4.6 px clear of its line at any text size: 15 and 5 px at 12 px, the place the words had; a fixed 15 put an iPad's 18 px word on its own line)
    const under = Y(cut.v) + 4.6 + fs * BASELINE_EM, over = Y(cut.v) - 3.4 - fs * (1 - BASELINE_EM), fitsUnder = under <= t + h - 3;
    const sides = (cut.below ? [under, over] : [over, under]).filter((c) => c !== under || fitsUnder);
    const place = (c: number): [number, number, number] | null => {
      let cy = c, y0 = cy - fs * BASELINE_EM, y1 = y0 + fs;
      const hits = () => said.find(([a, b]) => y0 < b + 1 && a < y1 + 1);
      const hit = hits(), up = hit ? y1 + 1 - hit[0] : 0;
      if (hit && up <= fs * 0.5) { cy -= up; y0 -= up; y1 -= up; }
      return hits() || s.cuts.some((o) => Y(o.v) > y0 - 1 && Y(o.v) < y1 + 1) ? null : [cy, y0, y1];
    };
    const at = sides.map(place).find((q) => q != null) ?? null;
    if (at) said.push([at[1], at[2]]);
    return { cut, at };
  });
};
/** The height a lane needs so every cut-off keeps its whole word, clear of every cut-off line and below the lane's title row (owner, 3 Dec: "Taller lane for its words"); 0 with no cut-offs */
export const cutsNeed = (s: Pick<LaneSpec, 'cuts' | 'max'>, fs: number): number => {
  if (!s.cuts.length) return 0;
  for (let h = 34; h < 600; h += 2) if (cutPlaces(s, 0, h, fs).every((p) => p.at && p.at[1] >= TITLE_H - 2)) return h;
  return 600;
};

const niceMax = (m: number, floor: number, step: number): number => Math.max(floor, Math.ceil((m * 1.12) / step) * step);
/** the HVPG lane's ticks: every 5 mmHg, every 10 when the lane is tall (a decompensated patient reads above 20) */
const hvpgTicks = (max: number): number[] => { const st = max > 30 ? 10 : 5; return Array.from({ length: Math.floor(max / st) + 1 }, (_, i) => i * st).filter((t) => t <= max - 2); };
/** the highest reading a measure's visit bands reach in the window (raw units), 0 when none: a lane's top takes in the beats' peaks so a band is never clipped */
type Peaks = (id: string) => number;
function specOf(id: LaneId, inp: BigIn, pk: Peaks): LaneSpec | null {
  if (id === 'hvpg') {
    // the gradients' lane: the HVPG with its zones when it is on, the PPG and the EUS-PPG as lines of their own
    // (a stent is in: the HVPG line ends the day before it, and the gradient across the stent, the PPG's line, is drawn after it though it was not chosen: F-17)
    const hv = inp.on.includes('hvpg') ? inp.hvpg : null, stent = inp.stentDay != null && inp.on.includes('hvpg');
    const gs = laneOf('hvpg').filter((m) => m.id !== 'hvpg' && (inp.on.includes(m.id) || (stent && m.id === 'ppg')) && inp.series[m.id]);
    if (!hv && !gs.length) return null;
    const max = niceMax(Math.max(maxOf(hv), pk('hvpg'), ...gs.map((m) => Math.max(maxOf(inp.series[m.id]), pk(m.id)))), 16, 2);
    return { id, ms: gs, max, ticks: hvpgTicks(max), zone: !!hv, cuts: hv ? [{ v: HVPG_CUTS.bleed, word: `Bleed risk ${HVPG_CUTS.bleed}`, ink: 'danger' }, { v: HVPG_CUTS.red, word: `CSPH ${HVPG_CUTS.red}`, ink: 'danger', below: true }] : [] };
  }
  const ms = laneOf(id).filter((m) => inp.on.includes(m.id) && inp.series[m.id]);
  if (!ms.length) return null;
  const peak = Math.max(...ms.map((m) => Math.max(maxOf(inp.series[m.id]), pk(m.id)) * (m.id === 'shunt' ? 100 : 1)));
  if (id === 'p') { const max = niceMax(peak, 24, 4); return { id, ms, max, ticks: max > 40 ? [0, 20, 40, 60].filter((t) => t <= max) : [0, 10, 20, 30].filter((t) => t <= max), cuts: [] }; }
  if (id === 'stiff') {
    // the elastography lane (kPa): the liver's and the spleen's readings; the model's cut-offs for what rules CSPH in (Baveno VIII 1.16: LSM 25, SSM 55), each only while its own line is on
    const max = niceMax(peak, 30, 10), st = max > 60 ? 25 : max > 40 ? 20 : 10, has = (id: string) => ms.some((m) => m.id === id);
    return { id, ms, max, ticks: Array.from({ length: Math.floor(max / st) + 1 }, (_, i) => i * st), cuts: [...(has('ssm') ? [{ v: SSM_CUTS.ruleIn, word: `SSM ${SSM_CUTS.ruleIn}`, ink: 'text-2' as const }] : []), ...(has('lsm') ? [{ v: LSM_CUTS.ruleIn, word: `LSM ${LSM_CUTS.ruleIn}`, ink: 'text-3' as const }] : [])] };
  }
  if (id === 'asc') { const max = niceMax(peak, 3, 1); return { id, ms, max, ticks: Array.from({ length: Math.floor(max) + 1 }, (_, i) => i).filter((t) => max <= 5 || t % 2 === 0), fill: true, cuts: [] }; }   // (no grade lines on the volume axis: the grades are ultrasound-only, moderate or marked distension, not volumes; reviewer, 24 Nov 2026)
  if (id === 'shunt') {
    // the shunt as a share of the splanchnic inflow and the liver's perfusion as a share of healthy: both percents, so one lane (perfusion can run past 100)
    const has = (k: string) => ms.some((m) => m.id === k), max = Math.min(has('perf') ? 140 : 100, niceMax(peak, 70, 10));
    return { id, ms, max, ticks: [0, 20, 40, 60, 80, 100, 120, 140].filter((t) => t <= max), cuts: [...(has('shunt') ? [{ v: FLOW_CUTS.shuntLarge * 100, word: `Large shunt ${Math.round(FLOW_CUTS.shuntLarge * 100)}%`, ink: 'text-2' as const }] : []), ...(has('perf') ? [{ v: FLOW_CUTS.liverLow, word: `Low liver flow ${FLOW_CUTS.liverLow}%`, ink: 'text-3' as const }] : [])] };
  }
  const has = (k: string) => ms.some((m) => m.id === k), upTo = (max: number, st: number): number[] => Array.from({ length: Math.floor(max / st + 1e-9) + 1 }, (_, i) => +(i * st).toFixed(2));
  if (id === 'spl') { const max = niceMax(peak, 20, 2); return { id, ms, max, ticks: upTo(max, max > 30 ? 10 : 5), cuts: [] }; }
  if (id === 'plt') { const max = niceMax(peak, 300, 50); return { id, ms, max, ticks: upTo(max, 100), cuts: [{ v: LSM_CUTS.ruleOutPlt, word: `Platelets ${LSM_CUTS.ruleOutPlt}`, ink: 'text-2' }] }; }
  if (id === 'bp') { const max = niceMax(peak, 120, 20); return { id, ms, max, ticks: upTo(max, max > 140 ? 50 : 25), cuts: has('map') ? [{ v: MAP_BETA_CUT, word: `MAP ${MAP_BETA_CUT}`, ink: 'text-2' }] : [] }; }
  if (id === 'hr') { const max = niceMax(peak, 120, 20); return { id, ms, max, ticks: upTo(max, 40), cuts: [] }; }
  if (id === 'vx') { const max = niceMax(peak, 8, 2); return { id, ms, max, ticks: upTo(max, max > 10 ? 4 : 2), cuts: [{ v: VARIX_LARGE_MM, word: `Large varix ${VARIX_LARGE_MM} mm`, ink: 'text-2' }, { v: VARIX_NONE_MM, word: `Varix seen ${VARIX_NONE_MM} mm`, ink: 'text-3' }] }; }
  if (id === 'he') { const max = peak > 0.55 ? 1 : 0.6; return { id, ms, max, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1].filter((t) => t <= max + 1e-9), cuts: [{ v: HE_CUTS.high, word: `High ${HE_CUTS.high}`, ink: 'text-2' }, { v: HE_CUTS.moderate, word: `Moderate ${HE_CUTS.moderate}`, ink: 'text-3' }] }; }
  if (id === 'habr') { const max = niceMax(peak, 1.5, 0.5); return { id, ms, max, ticks: upTo(max, 0.5), cuts: [] }; }
  const max = niceMax(peak, 9, 3);
  return { id, ms, max, ticks: Array.from({ length: Math.floor(max / 3) + 1 }, (_, i) => i * 3), cuts: [] };
}

/**
 * The ticks a lane can carry: from the foot up, a tick stays only when it is at least `gap` px above the last one kept, so the numbers of a short lane never stack
 * (root cause of "20 15 10 5" printed over each other: the tick list was chosen by the value range alone, never by the lane's height).
 */
export function fitTicks(ticks: readonly number[], max: number, laneH: number, gap: number): number[] {
  const out: number[] = [];
  let last = -Infinity;
  for (const t of [...ticks].sort((a, b) => a - b)) { const y = t / Math.max(1e-9, max) * laneH; if (y - last >= gap - 1e-6) { out.push(t); last = y; } }
  return out;
}

/** a word's keep-out: a rectangle, or a run of text turned -45° (reading up and to the right) from its baseline start (`xs`, `y0`), `a` above the baseline and `d` below it */
type Block = { x0: number; x1: number; y0: number; y1: number } | { xs: number; y0: number; w: number; a: number; d: number };
/** the stretch of a vertical line at `x` that a block covers (with `pad` px around it), or null */
function coverAt(b: Block, x: number, pad: number): [number, number] | null {
  if ('x0' in b) return x >= b.x0 - pad && x <= b.x1 + pad ? [b.y0 - pad, b.y1 + pad] : null;
  const R2 = Math.SQRT1_2, k = (x - b.xs) / R2, lo = Math.max(0, k - b.d - pad), hi = Math.min(b.w, k + b.a + pad);
  if (hi < lo) return null;
  // along the text (u) from lo to hi, the line meets it at y = y0 + R2 (k - 2u)
  const y1 = b.y0 + R2 * (k - 2 * hi), y2 = b.y0 + R2 * (k - 2 * lo);
  return [Math.min(y1, y2) - pad, Math.max(y1, y2) + pad];
}
/** the pieces of the vertical line x from y1 to y2 that no word covers: a line passes behind words, never through them */
export function lineRuns(x: number, y1: number, y2: number, blocks: readonly Block[], pad = 2): [number, number][] {
  const cuts = blocks.map((b) => coverAt(b, x, pad)).filter((c): c is [number, number] => !!c && c[1] > y1 && c[0] < y2).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let at = y1;
  for (const [a, b] of cuts) { if (a > at) out.push([at, a]); at = Math.max(at, b); }
  if (at < y2) out.push([at, y2]);
  return out.filter(([a, b]) => b - a > 1);
}

/** the words of a long label cut in two lines near the middle (an upright label on a phone) */
export function wrap2(t: string, fs: number, limit = 96): string[] {
  if (measure(t, fs, 500) < limit) return [t];
  const w = t.split(' ');
  let best = 1, bd = Infinity;
  for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

/** the room left of the plot (the lane's numbers) and right of it, by the chart's width: the strip under it keeps the same */
/** the room left of the plot is also at least a lane's widest number ("000") and its margins at the words' size `fs`: a tablet's bigger type never runs a lane's numbers past the card's left edge */
export const leadOf = (w: number, fs = 12): { L: number; R: number } => {
  const base = w < 560 ? { L: 38, R: 8 } : { L: 40, R: 12 };
  return { L: Math.max(base.L, Math.ceil(measure('000', fs, 400) + 10)), R: base.R };
};

export function bigFrame(inp: BigIn, c: ChartCtx): { frame: Frame; geo: Geo } {
  const pal = c.pal, fs = Math.max(12, c.type.sm), W = Math.max(120, Math.round(c.w)), H = Math.max(160, Math.round(inp.h));
  const phone = W < 560;
  // an event row's height and its first baseline follow the words' size (a tablet's type is bigger than 12 px): the first row's letters never rise above the card (the nightly walk's iPad finding)
  const rowH = Math.max(ROW_H, Math.ceil(fs * 1.35)), base0 = Math.max(12, Math.ceil(fs * BASELINE_EM) + 2);
  // the plot runs to the card's right edge: a line's reading stands in its lane's title row at the moment read, never in a column of its own (owner, 3 Dec, S3)
  const lead = leadOf(W, fs);
  // (a reading is always said with its name: a bare "12.8" beside four lines read as nobody's, 2 Dec; the room right of the plot widens to the widest, up to its cap below)
  // (the portal gradient is the PSG from the stent's moment on, wherever its name is said: the lane title, its line end, What to graph; 3 Dec audit #20)
  const stent0 = inp.stentAt ?? inp.stentDay;
  const endWord = (m: Measure, v: number, day = inp.win[1]): string => `${nameAt(m, day, stent0)} ${(m.row ?? m.words)(v)}`;
  const endMs = MEASURES_ON(inp);
  const L = lead.L, R = lead.R, plotW = W - L - R;
  const [x0, x1] = inp.win, span = Math.max(1e-6, x1 - x0);
  // the moment the crosshair reads, only while it is inside the window (3 Dec audit #7: a day pinned, then "10 s" chosen, kept driving the lane titles and the axis word from outside it)
  const cursor = inp.cursor != null && inp.cursor >= x0 - 1e-9 && inp.cursor <= x1 + 1e-9 ? inp.cursor : null;
  // one scale across the window (direction A: one clock per view); the pieces only say where each bedside visit is
  const visits = inp.visits ?? inp.rec?.visits() ?? [];
  // (a day's visits are one stretch on one clock: view.ts bedsideDays)
  const pace = linearOf(inp.full, bedsideDays(visits)), p0 = pace.at(x0), pspan = Math.max(1e-6, pace.at(x1) - p0);
  const X = (d: number) => L + (pace.at(d) - p0) / pspan * plotW;
  const dayAt = (x: number) => pace.day(p0 + (x - L) / plotW * pspan);
  const axH0 = AXIS_H;
  const text = pal.tok('text'), t2 = pal.tok('text-2'), t3 = pal.tok('text-3'), hair = pal.alpha(pal.tok('text'), 0.1), hair2 = pal.alpha(pal.tok('text'), 0.2);
  const halo = { color: pal.alpha(pal.tok('surface'), 0.92), w: 3.5 };
  // (colour roles round 2, his pick A, 3 Dec 2026: stays and medicines are time, so ink; their marks in the second ink,
  // their words in the text's ink; never the accent, which is what a tap looks like: docs/approved/colour-roles.md)
  const ink2 = pal.tok('text-2');
  const shapes: Shape[] = [];
  const say = (s: Omit<Extract<Shape, { k: 'text' }>, 'k' | 'size' | 'halo'> & { size?: number; halo?: boolean }): void => { const { halo: h, size, ...rest } = s; shapes.push({ k: 'text', size: size ?? fs, ...(h === false ? {} : { halo }), ...rest }); };

  // ── what is in the window ──
  const inWin = (e: MarkLine): boolean => e.at >= x0 - 1e-6 && e.at <= x1 + 1e-6;
  // what followed what (marks.ts causesOf): a change, or an event nothing caused, is a cause with its line and its words; the events it set off within seconds are marks on the axis
  // (and a dot on their own line where they are a drawn cut-off crossed), never eight headlines of their own (the Chart rethink, direction A)
  // nothing graphed (Clear all, "so I start fresh"): no event lines or words either, only the empty chart's two lines (3 Dec audit #16: the model's events stayed and ran through them)
  const graphed = ORDER.some((id) => specOf(id, inp, () => 0) != null);
  const causes = graphed ? causesOf(inp.lines) : [];
  const followN = new Map(causes.map((c) => [c.head.id, c.follows.filter(inWin).length]));
  // event lines and words for what the learner did (a medicine, a procedure, a change); the model's own events are short marks on the axis in their tone, named in the Story and at
  // the crosshair (owner, 3 Dec, S4: fifteen full-height lines and three rows of words on "Cirrhosis, first bleed", most of them the model's)
  const lines = causes.map((c) => c.head).filter(inWin).filter((e) => e.tone === 'change');
  const follows = [...causes.flatMap((c) => c.follows), ...causes.map((c) => c.head).filter((e) => e.tone !== 'change')].filter(inWin);
  const nWord = (e: MarkLine): string => { const n = followN.get(e.id) ?? 0; return n ? (phone ? ` +${n}` : `${n} followed`) : ''; };
  const meds = inp.meds.filter((m) => m.spans.some((s) => (s.to ?? Infinity) >= x0 && s.from <= x1));
  // ── the words over the plot: event labels in rows (a wide card) or upright (a phone) ──
  type Placed = { e: MarkLine; x: number; r: number; w: number; xs?: number; lift?: number; ls?: string[]; plus?: number };
  const marks: { key: string; x: number; n: number }[] = [];
  const placed: Placed[] = [];
  let top: number;
  // Words never take the lines' room (the Chart rethink, 2 Dec: on a phone the 45° words took the whole plot and no lane was left): the room over the lanes is what the box has after
  // every chosen lane at 60 px, the medicine rows and the axis; labels that do not fit it fold (a "+N" tick on a phone, a line without words on a wide card).
  const nLanes = new Set(endMs.map((m) => m.lane)).size, medsH0 = meds.length ? meds.length * MED_H + 6 : 0;
  const wordRoom = Math.max(0, H - medsH0 - AXIS_H - 18 - (nLanes ? nLanes * 60 + (nLanes - 1) * GAP : 0));
  if (!phone) {
    const end: number[] = [], told = new Set<string>(), maxRows = Math.max(1, Math.min(3, Math.floor((H * 0.25) / rowH), Math.floor((wordRoom - 14) / rowH)));
    for (const e of lines) {
      // the same event again (Ascites forming, four times) keeps its line and loses its words: the first one says it, History lists every day
      if (e.kind === 'event' && told.has(e.label)) { placed.push({ e, x: X(e.at), r: -1, w: 0 }); continue; }
      const nw = nWord(e), w = measure(e.label, fs, e.tone === 'change' ? 600 : 500) + (nw ? 6 + measure(nw, fs, 500) : 0), x = Math.min(X(e.at) + 5, W - 6 - w);
      let r = 0; while (end[r] != null && end[r]! > x - 8) r++;
      // the rows never stand taller than a quarter of the card (a crowd of events piled rows past the card's top, owner 2 Dec), and never more than three (eight changes in a minute stood
      // eight rows tall over the lanes, 2 Dec): a label with no room keeps its line and loses its words; the Story lists every one
      if (r >= maxRows) { placed.push({ e, x: X(e.at), r: -1, w: 0 }); continue; }
      told.add(e.label);
      end[r] = x + w; placed.push({ e, x, r, w });
    }
    top = 6 + Math.max(2, end.length) * rowH + 8;
  } else {
    // a phone sets each label at 45°, reading up and to the right from its line (owner, 24 Nov). A label is one line unless it would stand taller than the band's cap, then two.
    // Labels whose lines are closer than a text line apart cannot all be read: they merge into one "+N" tick at the first of them, and a tap on it opens that group (its labels are then lifted along their lines until none overlaps).
    const told = new Set<string>(), R2 = Math.SQRT1_2, lh = fs * 1.15, capLen = Math.max(96, H * 0.26);
    type Item = { e: MarkLine; x: number; ls: string[]; w: number };
    const items: Item[] = [];
    for (const e of lines) {
      if (e.kind === 'event' && told.has(e.label)) { placed.push({ e, x: X(e.at), r: -1, w: 0, ls: [] }); continue; }
      told.add(e.label);
      const lab = e.label + nWord(e), wt = e.tone === 'change' ? 600 : 500, one = measure(lab, fs, wt), ls = one * R2 > capLen ? wrap2(lab, fs, Math.max(80, capLen / R2 * 0.55)) : [lab];
      items.push({ e, x: X(e.at), ls, w: Math.max(...ls.map((l) => measure(l, fs, wt))) });
    }
    const boxes: { n0: number; n1: number; a0: number; a1: number }[] = [];
    // the band never takes more than 28% of the box: what does not fit in it folds into a "+N" tick.
    // (root cause of the squashed plot: a label with no free lift took any lift it needed, so the band ran to 44% of the box and the lanes were left 44 to 88 px)
    const bandCap = Math.max(36, Math.min(Math.max(72, Math.round(H * 0.28)), wordRoom - 22));
    let band = 36;
    // a label goes in the first of a few lifts (two rows, in effect) where it overlaps no other; with `reach` unlimited it always goes in
    const lay = (it: Item, reach: number): boolean => {
      const len = it.w * R2, xs = Math.min(it.x + 2, W - 6 - len), up = (it.ls.length - 1) * lh;
      for (let lift = 0; lift <= reach; lift += 3) {   // the label's last line starts at (xs, base - lift): n runs across the label, a along it
        if (reach < 1e8 && lift + len + up * R2 + fs > bandCap) break;
        const n1 = (xs - lift) * R2 + lh * 0.7, n0 = n1 - up - lh * 1.6, a0 = (xs + lift) * R2, a1 = a0 + it.w + 6;
        if (boxes.some((b) => n0 < b.n1 && n1 > b.n0 && a0 < b.a1 && a1 > b.a0)) continue;
        boxes.push({ n0, n1, a0, a1 });
        placed.push({ e: it.e, x: it.x, r: 0, w: it.w, xs, lift, ls: it.ls }); band = Math.max(band, lift + len + up * R2 + fs);
        return true;
      }
      return false;
    };
    const rows = lh * 1.42 * 2, groups: Item[][] = [];
    for (const it of items) { if (lay(it, rows)) continue; const g = groups[groups.length - 1]; if (g && g[g.length - 1] === items[items.indexOf(it) - 1]) g.push(it); else groups.push([it]); }
    for (const g of groups) {
      const key = String(g[0]!.e.id);
      marks.push({ key, x: g[0]!.x, n: g.length });
      if (inp.open === key) { for (const it of g) lay(it, 1e9); continue; }
      const pw = measure(`+${g.length}`, fs, 600), px = Math.min(g[0]!.x + 2, W - 6 - pw * R2);
      let lift = 0;   // the tick takes the first lift where it overlaps no word
      for (; lift < 1e4; lift += 3) { const n1 = (px - lift) * R2 + lh * 0.7, n0 = n1 - lh * 1.6, a0 = (px + lift) * R2, a1 = a0 + pw + 4; if (!boxes.some((b) => n0 < b.n1 && n1 > b.n0 && a0 < b.a1 && a1 > b.a0)) { boxes.push({ n0, n1, a0, a1 }); break; } }
      band = Math.max(band, lift + pw * R2 + fs);
      g.forEach((it, i) => placed.push({ e: it.e, x: it.x, r: -1, w: 0, ls: [], xs: px, lift, ...(i === 0 ? { plus: g.length } : {}) }));
    }
    top = 10 + Math.ceil(band) + 12;
  }
  // ── lanes ──
  // ── what the record holds inside the visits in the window: per measure, the tier's band (a pressure) or the slow measure's points, from the coarsest tier whose bin is under half a pixel ──
  const stentX = inp.stentAt ?? inp.stentDay ?? null;
  // the gradient across the stent is drawn from the stent on when it was not chosen by itself: the HVPG ends where it begins (F-17)
  const psgOnly = stentX != null && !inp.on.includes('ppg');
  type Got = { a: number; b: number; band?: Band; slow?: { x: readonly number[]; y: readonly number[] } };
  const got = new Map<string, Got[]>(), peaks = new Map<string, number>();
  if (inp.rec) {
    const want = new Set<string>([...inp.on, ...(stentX != null ? ['ppg'] : [])]);
    for (const id of want) {
      const m = MEASURE_OF[id];
      if (!m || !(inp.series[id] || (id === 'hvpg' && inp.hvpg))) continue;
      const list: Got[] = [];
      for (const pc of pace.pieces) {
        if (!pc.visit) continue;
        let a = Math.max(pc.a, x0), b = Math.min(pc.b, x1);
        if (id === 'hvpg' && stentX != null) b = Math.min(b, stentX);
        if (id === 'ppg' && psgOnly) a = Math.max(a, stentX!);
        if (!(b > a)) continue;
        const mb = maxBinFor(b - a, Math.abs(X(b) - X(a))), tk = TRACE_KEY_OF[id];
        // the mean looks half its width past each edge of the window (smooth.ts), so the record is read that far past it, inside the visit: an edge is then as smooth as the middle
        // (never past the hand-over: the HVPG ends at the stent's second and the gradient across it begins there)
        const lo0 = id === 'ppg' && psgOnly ? Math.max(pc.a, stentX!) : pc.a, hi0 = id === 'hvpg' && stentX != null ? Math.min(pc.b, stentX) : pc.b;
        const pad = meanWidthS(secPerPx(b - a, Math.abs(X(b) - X(a))), 1) / DAY_S / 2 + mb;
        if (tk) {
          const band = inp.rec.band(tk, Math.max(lo0, a - pad), Math.min(hi0, b + pad), mb);
          if (band.n) { list.push({ a, b, band }); for (let i = 0; i < band.n; i++) peaks.set(id, Math.max(peaks.get(id) ?? 0, band.hi[i]!)); }
        }
        else { const sl = inp.rec.slow(m.key, a, b, mb); if (sl && sl.x.length) { list.push({ a, b, slow: sl }); for (const v of sl.y) peaks.set(id, Math.max(peaks.get(id) ?? 0, v)); } }
      }
      got.set(id, list);
    }
  }
  // One record for a measure (the Chart rethink, 2 Dec 2026): the day points with each visit's own first and last readings laid in where the visit stands, and the day points inside
  // a visit left out, so the line between visits and every reading agree with the bedside record. Root cause of the title's "PV 7.9" beside a line ending at 30: the day point,
  // taken before the change, was read where the bedside record had already moved on.
  const joinedOf = new Map<string, Series | null>();
  const joined = (id: string, s: Series | null | undefined): Series | null => {
    if (!joinedOf.has(id)) joinedOf.set(id, joinedSeries(inp.rec, visits, id, s, { hvpgTo: stentX, ppgFrom: psgOnly ? stentX : null }));
    return joinedOf.get(id)!;
  };
  const chosen = ORDER.map((id) => specOf(id, inp, (k) => peaks.get(k) ?? 0)).filter((s): s is LaneSpec => !!s);
  const medRows = meds.length, medsH = medRows ? medRows * MED_H + 6 : 0;
  // how many lanes the box holds: each 60 px or more, a title and a line at the very least (34 px, closer together); the lanes that would not fit are left out and said, never cut off at the foot
  // (a lane with cut-offs is at least as tall as its words need, cutsNeed: owner, 3 Dec, "Taller lane for its words"; a lane that would not fit at that height is left out and said)
  const need = new Map(chosen.map((c) => [c, cutsNeed(c, fs)]));
  const fit = (ax: number) => {
    const avail = H - top - medsH - ax, roomy = chosen.reduce((a, c) => a + Math.max(60, need.get(c)!), 0) + GAP * (chosen.length - 1) <= avail;
    const gap = roomy ? GAP : 10, floor = roomy ? 60 : 34;
    const kept = new Set<LaneSpec>();
    let used = -gap;
    for (const c of [...chosen].sort((a, b) => KEEP.indexOf(a.id) - KEEP.indexOf(b.id))) {
      const hc = Math.max(floor, need.get(c)!);
      if (kept.size && used + gap + hc > avail) continue;
      kept.add(c); used += gap + hc;
    }
    return { avail, gap, floor, specs: chosen.filter((c) => kept.has(c)), left: chosen.length - kept.size };
  };
  // the note that some chosen lanes were left out has a line of its own under the axis words (it used to print over the last lane)
  let axH = axH0, fitted = fit(axH);
  if (fitted.left > 0) { axH = axH0 + 18; fitted = fit(axH); }
  const { avail, gap, floor, specs, left } = fitted;
  const nL = Math.max(1, specs.length);
  // (a box shorter than one lane's need holds that one lane at the box's height: its words keep only the places that are clear)
  const fl = specs.map((s) => Math.max(floor, Math.min(need.get(s)!, avail)));
  const free = Math.max(fl.reduce((a, b) => a + b, 0), avail - gap * (nL - 1)), wsum = specs.reduce((a, s) => a + WEIGHT[s.id], 0) || 1;
  let y = top + medsH;
  // each lane takes its weighted share, but never under the floor: a lane that would be short is held at the floor and the rest share what is left
  // (root cause of a 20 px EKG lane when many lanes are chosen)
  const hs = specs.map((s) => (specs.length ? free * WEIGHT[s.id] / wsum : free)), held = new Set<number>();
  for (let it = 0; it < specs.length; it++) {
    const low = hs.findIndex((h, i) => !held.has(i) && h < fl[i]! - 1e-9);
    if (low < 0) break;
    held.add(low); hs[low] = fl[low]!;
    const left = free - [...held].reduce((a, i) => a + fl[i]!, 0), w = specs.reduce((a, s, i) => (held.has(i) ? a : a + WEIGHT[s.id]), 0) || 1;
    specs.forEach((s, i) => { if (!held.has(i)) hs[i] = left * WEIGHT[s.id] / w; });
  }
  const geoLanes = specs.map((s, i) => { const h = hs[i]!, g = { s, t: y, h }; y += h + gap; return g; });
  const bottom = specs.length ? y - gap : top + medsH + free;
  const frame = (): Frame => ({ w: W, h: bottom + axH, shapes, label: '' });
  // (a visit thinner than a fingertip answers a tap about its bead: view.ts beadRoom)
  const geoVisits = pace.pieces.filter((p) => p.visit).map((p) => { const [a, b] = beadRoom(X(p.a), X(p.b)); return { visit: p.visit!, x0: a, x1: b }; });
  const geo: Geo = { w: W, h: bottom + axH, L, R, top, bottom, x0, x1, X, dayAt, pace, visits: geoVisits, lanes: geoLanes.map((g) => ({ id: g.s.id, t: g.t, h: g.h })), groups: marks };

  // a darker rounded panel behind each lane, its own and without an outline (owner, 24 Nov: "p2 but without outlines"); the last one also holds the day axis
  const panel = pal.dark ? pal.alpha([0, 0, 0, 1], 0.38) : pal.alpha(pal.tok('text'), 0.045), padP = Math.min(4, gap / 2 - 1);
  geoLanes.forEach((g, i) => { const y0 = g.t - padP, y1 = i === geoLanes.length - 1 ? bottom + axH - 2 : g.t + g.h + padP; shapes.push({ k: 'rect', x: 0, y: y0, w: W, h: y1 - y0, r: SHELL.rInner, fill: panel }); });   // (the inner corner, 10 px: corners are 6, 10 and 16, I-11 4 Dec)
  // the words an event line must pass behind, collected as they are set (the event lines are drawn after them)
  const blocks: { b: Block }[] = [];
  const fsH = fs * 0.85, fsD = fs * 0.3;
  const blockText = (x: number, y: number, w: number, anchor: 'start' | 'end' | 'middle' = 'start'): void => {
    const xa = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    blocks.push({ b: { x0: xa, x1: xa + w, y0: y - fsH, y1: y + fsD } });
  };
  // zones, grids, cut-offs
  const cutWords: { g: (typeof geoLanes)[number]; cy: number; y0: number; s: string; ink: Rgba }[] = [];
  for (const g of geoLanes) {
    const Y = (v: number) => g.t + g.h - v / g.s.max * (g.h - TITLE_H);
    // the zone wash, green to red: one smooth blend on the GPU between its stops (rule 5, no visible tone steps; it was 40 bands with a hard edge at 10, I-07 4 Dec); the CSPH cut line at 10 marks the edge
    if (g.s.zone) shapes.push(vWash(L, L + plotW, Y, g.s.max, hvpgWash(pal)));
    for (const t of fitTicks(g.s.ticks, g.s.max, g.h - TITLE_H, fs * 1.35)) {
      shapes.push({ k: 'line', x1: L, y1: Y(t), x2: W - R, y2: Y(t), pen: pen(hair, 1) });
      // (a lane's 0 is said only on the last lane, and there only while it clears the axis words under it: 3 Dec audit #12, an upright iPad's "0" sat on "Day 0")
      const clears = t !== 0 || (g === geoLanes[geoLanes.length - 1] && Y(t) + fs * 0.5 <= bottom + 19 - fs * BASELINE_EM - 1);
      if (clears) say({ x: L - 8, y: Y(t), s: String(t), color: t3, anchor: 'end', baseline: 'middle', halo: false });
    }
    // a cut-off's word stands only where it touches no other cut-off's word, and in the title row only right of the title's words (said once the titles are laid, below): in a
    // short lane the lower cut-off, the first one crossed, keeps its word and the other is its dashed line alone (3 Dec audit #11: "Bleed risk 12" was printed over "CSPH 10")
    for (const { cut, at } of cutPlaces(g.s, g.t, g.h, fs)) {
      const ink = cut.ink === 'danger' ? inkOf(pal, 'danger') : cut.ink === 'text-2' ? t2 : t3;
      shapes.push({ k: 'line', x1: L, y1: Y(cut.v), x2: W - R, y2: Y(cut.v), pen: pen(pal.alpha(ink, 0.75), 1, { dash: [2, 4] }) });
      // (where no place is clear, its dashed line stands alone: the lane's height, cutsNeed, is what keeps that from happening while the box holds the lane at all)
      if (at) cutWords.push({ g, cy: at[0], y0: at[1], s: cut.word, ink });
    }
  }
  // the x axis
  shapes.push({ k: 'line', x1: L, y1: bottom + 0.5, x2: W - R, y2: bottom + 0.5, pen: pen(hair2, 1) });
  const cx = cursor == null ? null : X(cursor);
  // One clock per view (direction A, owner 2 Dec 2026): the axis has one scale. A window inside one day's time at the bedside counts that day's clock (view.ts bedsideDays);
  // any other window is days (or the hours of a day), and each visit in it stands where it truly is: tinted when it is wide enough to see, and always a bead on the axis.
  // (root cause of "0, 3 min, 3 min, 2:30, Day 0, 1 ... 14, 1/3 scale": minutes were carved into a day axis, so one window mixed two clocks and the words repeated.)
  const visitTint = pal.alpha(ink2, pal.dark ? 0.18 : 0.11), visitInk = pal.tok('text');
  const axWords: AxisWord[] = [];
  const addWord = (s: string, x: number, kind: AxisWord['kind'], prio: number, weight = 400): void => {
    const w = wordW(s, fs, weight);
    axWords.push({ s, w, x: Math.max(w / 2 + 1, Math.min(W - w / 2 - 1, x)), kind, prio, weight });
  };
  const inside = viewVisit([x0, x1], visits);
  if (!inside) {
    const y0p = top + medsH, hh = bottom - y0p;
    for (const v of bedsideDays(visits)) {
      if (v.b < x0 || v.a > x1) continue;
      const xa = Math.max(L, X(v.a)), xb = Math.min(W - R, X(v.b)), xm = X((Math.max(x0, v.a) + Math.min(x1, v.b)) / 2);
      if (xb - xa >= 3) shapes.push({ k: 'rect', x: xa, y: y0p, w: xb - xa, h: hh, fill: visitTint });
      shapes.push({ k: 'circle', cx: xm, cy: bottom + 0.5, r: 4, fill: ink2, pen: pen(pal.tok('surface'), 1.5) });
      addWord(lengthWord(v.b - v.a), xm, 'visit', 1, 600);
    }
  }
  for (const t of ticksOf(x0, x1, plotW, 44, inside, tickStep)) {
    const x = X(t.at);
    if (x < L - 0.5 || x > W - R + 0.5) continue;
    shapes.push({ k: 'line', x1: x, y1: bottom, x2: x, y2: bottom + 5, pen: pen(hair2, 1) });
    addWord(t.word, x, 'tick', 3);
  }
  // the crosshair's moment: in a visit it counts that visit's own time ("Day 70 · 5:14.62"), else it is the day (and the hour, in a window under two days)
  if (cx != null && cursor != null) {
    addWord(bedsideWord(cursor, visits, decimalsFor(span)) ?? dayWord(cursor, span), cx, 'cursor', 0, 600);
  }
  for (const w of placeWords(axWords)) {
    const color = w.kind === 'cursor' ? text : w.kind === 'visit' ? visitInk : t3;
    say({ x: w.x, y: bottom + 19, s: w.s, color, weight: w.weight === 400 ? 400 : 600, anchor: 'middle', halo: w.kind === 'cursor' });
  }
  // the medicine bars
  const barTop = top;
  meds.forEach((m, i) => {
    const y0 = barTop + i * MED_H;
    let last = -1e9;
    for (const s of m.spans) {
      if ((s.to ?? Infinity) < x0 || s.from > x1) continue;
      const xa = Math.max(L, X(s.from)), xb = s.to == null ? W - R : Math.min(W - R, X(s.to)), open = s.to == null;
      const fadeW = open ? Math.min(220, (xb - xa) * 0.22) : 0;
      shapes.push({ k: 'rect', x: xa, y: y0 + 15, w: Math.max(2, xb - xa - fadeW), h: 4, r: 2, fill: pal.alpha(ink2, 0.8) });
      // (a medicine still running fades out to the right edge in one smooth blend, never in steps: I-07 4 Dec)
      if (fadeW > 0) shapes.push(hFade(xb - fadeW, xb, y0 + 15, 4, pal.alpha(ink2, 0.8)));
      if (X(s.from) >= L) shapes.push({ k: 'line', x1: X(s.from), y1: y0 + 10, x2: X(s.from), y2: y0 + 24, pen: pen(ink2, 1.5) });
      if (s.to != null && X(s.to) <= W - R) shapes.push({ k: 'line', x1: X(s.to), y1: y0 + 10, x2: X(s.to), y2: y0 + 24, pen: pen(ink2, 1.5) });
      const tx = Math.max(L + 2, X(s.from) + 5);
      if (tx >= last) { say({ x: tx, y: y0 + 11, s: m.name, color: pal.tok('text'), weight: 600 }); blockText(tx, y0 + 11, measure(m.name, fs, 600)); last = tx + measure(m.name, fs, 600) + 8; }
      if (s.to != null && X(s.to) < W - R - 60 && X(s.to) + 6 > last) { say({ x: X(s.to) + 6, y: y0 + 11, s: 'stopped', color: t3 }); blockText(X(s.to) + 6, y0 + 11, measure('stopped', fs, 400)); }
    }
  });
  // lane titles: the name in plain weight and, with the crosshair on a day, that day's reading bold in the measure's ink (without one the title is the name alone: a reading at the left edge would be the newest day's, beside a line that starts somewhere else)
  const stentAt = (day: number | null): boolean => stentX != null && day != null && day >= stentX;
  // a reading at a moment: inside a visit the record's own (the bin the moment falls in), else the day series'
  const readOf = (id: string, s: Series | null | undefined, day: number): number | null => {
    // (at a line's newest moment, the number What to graph says: view.ts newestOf, the model's own when that moment is now; 3 Dec audit #8)
    const jn = joined(id, s);
    if (jn && jn.x.length && Math.abs(day - jn.x[jn.x.length - 1]!) <= 1e-9) return newestOf(jn, MEASURE_OF[id]?.key ?? id, inp.now);
    for (const f of got.get(id) ?? []) {
      if (day < f.a || day > f.b) continue;
      if (f.slow) return valueAt(f.slow as Series, day);
      const b = f.band;
      if (b && b.n) { let lo = 0, hi = b.n - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (b.x[mid]! <= day) lo = mid; else hi = mid - 1; } return b.mean[lo]!; }
    }
    // (the line stops where its data does: past its last moment, or before its first, the crosshair has no reading and no dot. The line drawn is the joined series, so its ends are
    // the ones checked: 3 Dec audit #9, the raw day series of the wedged and free pressures stops at the stent while their joined lines and line ends go on, so their titles had no number)
    const j = joined(id, s);
    if (!j || !j.x.length || day < j.x[0]! - 1e-9 || day > j.x[j.x.length - 1]! + 1e-9) return null;
    return valueAt(j, day);
  };
  // the moment the lanes read (owner, 3 Dec, S3): the crosshair's, else the window's right edge (the header's moment); its readings stand in each lane's title row beside it
  const at = cursor ?? x1, ax = X(at);
  const inTitle = new Set<(typeof geoLanes)[number]>(), rowSpans = new Map<(typeof geoLanes)[number], [number, number][]>();
  for (const g of geoLanes) {
    let x = L + 8;
    const hvAt = readOf('hvpg', inp.hvpg, at);
    // (with no crosshair the moment is the header's, whose hero already says the HVPG large: the lane names it and leaves the number to the hero, 4 Dec 2026, his "no redundant headers", W6)
    const hv = g.s.zone && !stentAt(at) ? [{ name: HVPG.name, val: hvAt == null || cursor == null ? null : fmt(hvAt, 1), ink: inkOf(pal, HVPG.tok) }] : [];
    const parts: { name: string; val: string | null; ink: Rgba }[] = [...hv, ...g.s.ms.map((m) => { const v = readOf(m.id, inp.series[m.id], at); return { name: nameAt(m, at, stent0), val: v == null ? null : m.words(v), ink: inkOf(pal, m.tok) }; })];
    // a title is one line: a part goes in only while it (name, and the reading under the crosshair) fits the card with room left for the "+N" that says how many more there are;
    // the rest is the crosshair's dots and the list (the nightly walk's phone finding: SV and SMV ran past the card)
    // (a title ends where the plot does: the column right of it holds the lines' end readings; 3 Dec audit #10, "FHVP 4.7 +1" was printed over "PV 13.1")
    const room = W - R + 2, more = (n: number) => `+${n}`;
    // (a lane too narrow for even one reading beside the moment's line reads it in the title itself, names and numbers together)
    if (parts.some((p) => p.val)) {
      const tE = parts.reduce((a, p) => a + measure(`${p.name} `, fs, 500) + 18, L + 8) - 6;
      const w1 = Math.min(...parts.filter((p) => p.val).map((p) => measure(`${p.name} ${p.val}`, fs, 600))) + (parts.length > 1 ? 14 + measure(more(parts.length - 1), fs, 600) : 0);
      if (!(Math.max(ax + 10, tE) + w1 <= W - 4 || ax - 10 - w1 >= tE)) inTitle.add(g);
    }
    const titleVal = inTitle.has(g);
    const need = (p: { name: string; val: string | null }) => measure(`${p.name} `, fs, 500) + (p.val && titleVal ? measure(p.val, fs, 600) : 0);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]!, left = parts.length - i - 1, tail = left ? measure(more(left), fs, 600) + 6 : 0;
      if (x + need(p) + tail > room && i > 0) {
        const n = parts.length - i, mw = measure(more(n), fs, 600);
        say({ x: Math.min(x, room - mw), y: g.t + 14, s: more(n), color: t2, weight: 600 }); blockText(Math.min(x, room - mw), g.t + 14, mw);
        x = Math.min(x, room - mw) + mw + 18;
        break;
      }
      const nm = `${p.name} `;
      say({ x, y: g.t + 14, s: nm, color: p.ink, weight: 500 }); blockText(x, g.t + 14, measure(nm.trimEnd(), fs, 500)); x += measure(nm, fs, 500);
      if (p.val && titleVal) { say({ x, y: g.t + 14, s: p.val, color: p.ink, weight: 600 }); blockText(x, g.t + 14, measure(p.val, fs, 600)); x += measure(p.val, fs, 600); }
      x += 18;
    }
    const spans: [number, number][] = [[L, x - 18]];
    rowSpans.set(g, spans);
    // the moment's readings in the title row beside its line, where no line runs: right of it, or left of it near the card's edge; what does not fit is "+N" (owner, 3 Dec, S3)
    if (!titleVal && at >= x0 && at <= x1) {
      // (the HVPG only under a crosshair: at the header's moment the hero says it, W6 above)
      const ms: Measure[] = [...(g.s.zone && !stentAt(at) && cursor != null && MEASURE_OF.hvpg ? [MEASURE_OF.hvpg] : []), ...g.s.ms.filter((m) => cursor != null || m.id !== 'hvpg')];
      const ws: { s: string; ink: Rgba }[] = [];
      for (const m of ms) { const v = readOf(m.id, m.id === 'hvpg' ? inp.hvpg : inp.series[m.id], at); if (v != null) ws.push({ s: endWord(m, v, at), ink: inkOf(pal, m.tok) }); }
      const tw = (q: { s: string }) => measure(q.s, fs, 600), GAP = 14, tE = x - 18 + 12;
      const width = (n: number) => ws.slice(0, n).reduce((a, q) => a + tw(q), 0) + GAP * Math.max(0, n - 1);
      const plus = (n: number) => (n < ws.length ? GAP + measure(more(ws.length - n), fs, 600) : 0), xr = Math.max(ax + 10, tE);
      const right = (n: number) => xr + width(n) + plus(n) <= W - 4, left = (n: number) => ax - 10 - width(n) - plus(n) >= tE;
      let n = ws.length;
      while (n > 1 && !right(n) && !left(n)) n--;
      let wx = right(n) ? xr : ax - 10 - width(n) - plus(n);
      if (n && (right(n) || left(n))) {
        for (const q of ws.slice(0, n)) {
          say({ x: wx, y: g.t + 14, s: q.s, color: q.ink, weight: 600 }); blockText(wx, g.t + 14, tw(q)); spans.push([wx, wx + tw(q)]); wx += tw(q) + GAP;
        }
        if (n < ws.length) {
          const mw = measure(more(ws.length - n), fs, 600);
          say({ x: wx, y: g.t + 14, s: more(ws.length - n), color: t2, weight: 600 }); blockText(wx, g.t + 14, mw); spans.push([wx, wx + mw]);
        }
      }
    }
  }
  for (const c of cutWords) {
    const w = measure(c.s, fs, 400);
    const cx0 = W - R - 4 - w;
    if (c.y0 < c.g.t + TITLE_H - 2 && (rowSpans.get(c.g) ?? [[L, W]]).some(([a, b]) => cx0 < b + 8 && a < W - R - 4 + 8)) continue;
    say({ x: W - R - 4, y: c.cy, s: c.s, color: c.ink, anchor: 'end', size: fs });
    blockText(W - R - 4, c.cy, w, 'end');
  }
  // the note for lanes left out: its own line under the axis words, centred under the plot
  // (where the whole note is wider than the card, an upright iPad's 18 px words in a narrow window, it keeps its first part: nothing runs off the card)
  if (left > 0) {
    const full = `${left} more chosen: no room, turn one off`, s = measure(full, fs, 400) <= W - 8 ? full : `${left} more chosen: no room`;
    say({ x: Math.min(Math.max(L + plotW / 2, measure(s, fs, 400) / 2 + 4), W - measure(s, fs, 400) / 2 - 4), y: bottom + axH0 + 11, s, color: t3, anchor: 'middle', halo: false });
  }
  // event words
  for (const p of placed) {
    const ink = toneInk(pal, p.e.tone), weight = p.e.tone === 'change' ? 600 : 500;
    if (!phone) {
      if (p.r >= 0) {
        const y = p.r * rowH + base0, nw = nWord(p.e);
        say({ x: p.x, y, s: p.e.label, color: ink, weight }); blockText(p.x, y, p.w, 'start');
        // (the count is a word, not a link: the page's quieter ink, never the accent, which is what a tap looks like; 3 Dec audit #21)
        if (nw) say({ x: p.x + measure(p.e.label, fs, weight) + 6, y, s: nw, color: t2, weight: 500 });
      }
    }
    else if (p.plus) {
      const y0 = top - 8 - (p.lift ?? 0), pt = `+${p.plus}`;
      say({ x: p.xs ?? p.x, y: y0, s: pt, color: t2, weight: 600, rot: -45, anchor: 'start' });
      blocks.push({ b: { xs: p.xs ?? p.x, y0, w: measure(pt, fs, 600), a: fsH, d: fsD } });
    }
    else if (p.r >= 0) {
      (p.ls ?? []).forEach((l, i, a) => {
        const k = (a.length - 1 - i) * fs * 1.15 * Math.SQRT1_2, y0 = top - 8 - (p.lift ?? 0) - k, xs = (p.xs ?? p.x) - k;
        say({ x: xs, y: y0, s: l, color: ink, weight, rot: -45, anchor: 'start' });
        blocks.push({ b: { xs, y0, w: measure(l, fs, weight), a: fsH, d: fsD } });
      });
    }
  }
  // event lines (behind the traces), then the traces
  shapes.push({ k: 'clip', x: L, y: 0, w: plotW, h: bottom + 1 });
  for (const p of placed) {
    const ink = toneInk(pal, p.e.tone), line0 = p.plus ? top - 8 - (p.lift ?? 0) : p.r < 0 ? top - 6 : phone ? top - 8 - (p.lift ?? 0) - Math.max(0, p.x - (p.xs ?? p.x)) : p.r * rowH + base0 + 2;
    const x = X(p.e.at), pn = pen(pal.alpha(ink, p.e.tone === 'change' ? 0.85 : 0.55), p.e.tone === 'change' ? 1.6 : 1);
    // the line passes behind every word, its own included (a label set against the box's edge lies across its own line):
    // it is drawn in the pieces no word covers, so no word is ever struck through
    const others = blocks.map((k) => k.b);
    for (const [ya, yb] of lineRuns(x, Math.max(2, line0), bottom, others)) shapes.push({ k: 'line', x1: x, y1: ya, x2: x, y2: yb, pen: pn });
  }
  // the day points stretch over what no visit's tiers cover (the whole window when there is no record)
  const stretches = (id: string): [number, number][] => {
    const cov = (got.get(id) ?? []).map((f): [number, number] => [f.a, f.b]).sort((p, q) => p[0] - q[0]);
    const out: [number, number][] = [];
    let atx = x0;
    for (const [a, b] of cov) { if (a > atx) out.push([atx, a]); atx = Math.max(atx, b); }
    if (atx < x1) out.push([atx, x1]);
    return out;
  };
  for (const g of geoLanes) {
    const Y = (v: number) => g.t + g.h - Math.min(v, g.s.max * 1.02) / g.s.max * (g.h - TITLE_H);
    const line = (pts: number[], col: Rgba, fill: boolean, one: boolean): void => {
      const cp = capPoints(pts, plotW);
      if (fill && cp.length >= 4) {
        const base = Y(0);
        // (the area under a volume: strongest at the line, fading to the foot in one smooth blend, the same weight the six stacked bands gave, without their terraces: I-07 4 Dec)
        shapes.push(areaFade(cp, base, col, AREA_ALPHA));
      }
      if (cp.length >= 4) shapes.push({ k: 'path', pts: cp, pen: pen(col, 2.2, { cap: 'round', join: 'round' }) });
      else if (cp.length === 2 && one) shapes.push({ k: 'circle', cx: cp[0]!, cy: cp[1]!, r: 4, fill: col });   // (one day only: where the reading stands)
    };
    // one measure: the day points where no visit is, then each visit's own record (a band with its mean through it, the beats as a line, or a slow measure's points)
    const measureLine = (id: string, sc: Series | null, col: Rgba, k: number, fill: boolean): void => {
      if (sc) for (const [a, b] of stretches(id)) line(pointsIn(sc, a, b, X, Y), col, fill, sc.x.length === 1);
      for (const f of got.get(id) ?? []) {
        if (f.slow) { line(pointsIn({ x: f.slow.x, y: f.slow.y.map((v) => v * k) }, f.a, f.b, X, Y), col, fill, false); continue; }
        const b = f.band;
        if (!b || !b.n) continue;
        // one continuous model (smooth.ts): the mean through the record, the beats faded in as a pixel falls under 10 px a beat, the band faded out as they come
        const sm = smoothBand(b, secPerPx(f.b - f.a, Math.abs(X(f.b) - X(f.a))), meanWeight(!!inp.mean, span * DAY_S));
        const cnt = sm.x.length, mid: number[] = [], hi: number[] = [], lo: number[] = [];
        // (the record was read past the window for the mean's sake: only the points in view, and one past each side to carry the line to the edge, are drawn)
        let i0 = 0, i1 = cnt - 1;
        while (i0 < cnt - 1 && X(sm.x[i0 + 1]!) < L) i0++;
        while (i1 > i0 && X(sm.x[i1 - 1]!) > L + plotW) i1--;
        for (let i = i0; i <= i1; i++) { const x = X(sm.x[i]!); mid.push(x, Y(sm.line[i]! * k)); hi.push(x, Y(sm.hi[i]! * k)); lo.push(x, Y(sm.lo[i]! * k)); }
        if (i1 > i0 && sm.detail < 0.995) shapes.push({ k: 'band', top: hi, bottom: lo, fill: pal.alpha(col, 0.2 * (1 - sm.detail)) });
        line(mid, col, false, false);
      }
    };
    if (g.s.zone && inp.hvpg) measureLine('hvpg', joined('hvpg', inp.hvpg), colourOf(pal, HVPG.tok), 1, false);
    for (const m of g.s.ms) {
      const sr0 = joined(m.id, inp.series[m.id])!, k = m.id === 'shunt' ? 100 : 1;
      // (the gradient across the stent, when it was not chosen, begins at the stent's day: its day points before it are the PPG's, not the PSG's)
      const sr = m.id === 'ppg' && psgOnly ? startFrom(sr0, Math.floor(stentX!)) : sr0;
      const sc: Series | null = !sr || k === 1 ? sr : { x: sr.x, y: sr.y.map((v) => v * k) };
      measureLine(m.id, sc, colourOf(pal, m.tok), k, !!g.s.fill);
    }
  }
  shapes.push({ k: 'unclip' });
  // each line's end, a dot in its colour; its reading is said in the lane's title row (owner, 3 Dec, S3) and in What to graph
  for (const g of geoLanes) {
    const Y = (v: number) => g.t + g.h - Math.min(v, g.s.max * 1.02) / g.s.max * (g.h - TITLE_H);
    const ms: Measure[] = [...(g.s.zone && inp.hvpg && MEASURE_OF.hvpg ? [MEASURE_OF.hvpg] : []), ...g.s.ms];
    for (const m of ms) {
      const sr = m.id === 'hvpg' ? inp.hvpg : inp.series[m.id], j = joined(m.id, sr);
      // (a measure of one reading is its dot already: no second dot over it)
      if (!j || j.x.length < 2) continue;
      // (after a stent the HVPG is not read: its line stops at the stent; 3 Dec audit #19)
      if (m.id === 'hvpg' && stentX != null && stentX <= x1) continue;
      const last = j.x[j.x.length - 1]!, end = Math.min(x1, last);
      if (end < x0) continue;
      const v = readOf(m.id, sr, end);
      if (v == null) continue;
      shapes.push({ k: 'circle', cx: X(end), cy: Y(v * (m.id === 'shunt' ? 100 : 1)), r: 3, fill: colourOf(pal, m.tok), pen: pen(pal.tok('surface'), 1.4) });
    }
  }
  // what followed each cause: a short mark in its tone on the axis at its moment; one that is a drawn line crossing its drawn cut-off is a dot on that line instead
  for (const f of follows) {
    const x = X(f.at), lane = f.code ? ON_LINE[f.code] : undefined;
    const g = lane ? geoLanes.find((q) => (lane === 'hvpg' ? q.s.zone : q.s.ms.some((m) => m.id === lane))) : undefined;
    const v = g && lane ? readOf(lane, lane === 'hvpg' ? inp.hvpg : inp.series[lane], f.at) : null;
    if (g && v != null) {
      const k = lane === 'shunt' ? 100 : 1, y = g.t + g.h - Math.min(v * k, g.s.max * 1.02) / g.s.max * (g.h - TITLE_H);
      shapes.push({ k: 'circle', cx: x, cy: y, r: 3.6, fill: toneInk(pal, f.tone), pen: pen(pal.tok('surface'), 1.4) });
      continue;
    }
    shapes.push({ k: 'line', x1: x, y1: bottom + 1, x2: x, y2: bottom + 8, pen: pen(toneInk(pal, f.tone), 2, { cap: 'round' }) });
  }
  // the crosshair
  if (cx != null && cursor != null) {
    shapes.push({ k: 'line', x1: cx, y1: phone ? top - 6 : top - 4, x2: cx, y2: bottom, pen: pen(pal.alpha(text, 0.5), 1) });
    for (const g of geoLanes) {
      const Y = (v: number) => g.t + g.h - Math.min(v, g.s.max * 1.02) / g.s.max * (g.h - TITLE_H);
      const dots: { v: number | null; col: Rgba }[] = [...(g.s.zone && !stentAt(cursor) ? [{ v: readOf('hvpg', inp.hvpg, cursor), col: colourOf(pal, HVPG.tok) }] : []),
        ...g.s.ms.map((m) => { const v = readOf(m.id, inp.series[m.id], cursor!); return { v: v == null ? null : m.id === 'shunt' ? v * 100 : v, col: colourOf(pal, m.tok) }; })];
      for (const d of dots) if (d.v != null) shapes.push({ k: 'circle', cx, cy: Y(d.v), r: 3.8, fill: d.col, pen: pen(pal.tok('surface'), 1.6) });
    }
  }
  // an empty chart (nothing chosen, or Clear all): two short lines, so the words fit a phone's plot
  if (!specs.length) {
    const ym = top + medsH + free / 2;
    say({ x: L + plotW / 2, y: ym - fs * 0.7, s: 'Nothing graphed.', color: t2, anchor: 'middle', size: fs, weight: 600 });
    say({ x: L + plotW / 2, y: ym + fs * 0.8, s: 'Choose lines in What to graph.', color: t3, anchor: 'middle', size: fs });
  }
  const f = frame();
  return { frame: { ...f, label: `Chart, day ${Math.round(x0)} to ${Math.round(x1)}: ${specs.map((s) => [...(s.zone ? ['HVPG'] : []), ...s.ms.map((m) => (m.id === 'ppg' && inp.stentDay != null ? `${PSG.name} (${m.name})` : m.name))].join(', ')).join('; ')}.` }, geo };
}

/** The strip under the chart: the whole run as one thin line, the events as ticks, the window between its two grips. */
/** the narrowest the stay strip draws the window's frame, px */
export const STRIP_MIN_PX = 10;
/** The strip's grips as drawn (the controls system's one grip, 2 Dec): a press is taken across the tap size round each (surface/gesture.ts gripReach). */
export const GRIP_W = 6, GRIP_H = 24;
export function stripFrame(inp: BigIn, c: ChartCtx, lead: { L: number; R: number }): { frame: Frame; geo: { L: number; R: number; X(d: number): number; dayAt(x: number): number; h: number } } {
  const pal = c.pal, W = Math.max(120, Math.round(c.w)), H = 34, { L, R } = lead, pw = W - L - R;
  const [f0, f1] = inp.full, fs = Math.max(1e-6, f1 - f0);
  const X = (d: number) => L + (d - f0) / fs * pw, dayAt = (x: number) => f0 + (x - L) / pw * fs;
  const hair2 = pal.alpha(pal.tok('text'), 0.2), shapes: Shape[] = [];
  shapes.push({ k: 'line', x1: L, y1: H - 0.5, x2: W - R, y2: H - 0.5, pen: pen(hair2, 1) });
  for (const e of inp.lines) shapes.push({ k: 'line', x1: X(e.at), y1: 2, x2: X(e.at), y2: H, pen: pen(pal.alpha(toneInk(pal, e.tone), e.tone === 'change' ? 0.8 : 0.45), 1) });
  const lead1 = ['pv', 'wedge', 'hv', 'ivc', 'ra', 'var', 'sv', 'smv'].find((id) => inp.on.includes(id) && inp.series[id]);
  const visits = inp.visits ?? inp.rec?.visits() ?? [];
  // (the strip draws the same one record as the plot: the day points with each visit's own readings laid in, view.ts joinedSeries)
  const s = joinedSeries(inp.rec, visits, lead1 ?? 'hvpg', lead1 ? inp.series[lead1] : inp.hvpg);
  if (s && s.x.length > 1) {
    const peak = Math.max(1e-6, maxOf(s)), Y = (v: number) => H - 5 - v / peak * (H - 12);
    shapes.push({ k: 'path', pts: pointsIn(s, f0, f1, X, Y), pen: pen(pal.alpha(lead1 ? colourOf(pal, MEASURE_OF[lead1]!.tok) : colourOf(pal, HVPG.tok), 0.9), 1.4) });
  }
  // each day's time at the bedside is a bead on the strip, where it truly is (the stay strip as the navigator, direction A step 5): the minutes the plot opens into are seen across the stay
  for (const v of bedsideDays(visits)) {
    if (v.b < f0 || v.a > f1) continue;
    shapes.push({ k: 'circle', cx: X((Math.max(f0, v.a) + Math.min(f1, v.b)) / 2), cy: H - 4, r: 3, fill: pal.tok('text-2'), pen: pen(pal.tok('surface'), 1) });
  }
  // the window's frame is never thinner than a finger's sliver: a 10 s window over 120 days is a few thousandths of a pixel, and the frame was lost (STRIP_MIN_PX, about its middle)
  let a = X(inp.win[0]), b = X(inp.win[1]);
  if (b - a < STRIP_MIN_PX) { const m = (a + b) / 2; a = Math.max(L, Math.min(W - R - STRIP_MIN_PX, m - STRIP_MIN_PX / 2)); b = a + STRIP_MIN_PX; }
  const shade = pal.alpha(pal.tok('surface'), 0.62);
  // (the two shaded ends are one slab with the strip's rounded outer corners, never a rectangle with square ones: his rule, 13 Dec)
  pushSlab(shapes, [...(a > L ? [{ k: 'rect' as const, x: L, y: 0, w: a - L, h: H, fill: shade }] : []), ...(b < W - R ? [{ k: 'rect' as const, x: b, y: 0, w: W - R - b, h: H, fill: shade }] : [])]);
  shapes.push({ k: 'line', x1: a, y1: 0.5, x2: b, y2: 0.5, pen: pen(pal.alpha(pal.tok('text-3'), 0.6), 1) }, { k: 'line', x1: a, y1: H - 0.5, x2: b, y2: H - 0.5, pen: pen(pal.alpha(pal.tok('text-3'), 0.6), 1) });
  // (the one grip of the controls system, surface/gesture.ts gripReach: 6 x 24 drawn, half the tap size taken either side)
  for (const x of [a, b]) shapes.push({ k: 'rect', x: x - GRIP_W / 2, y: H / 2 - GRIP_H / 2, w: GRIP_W, h: GRIP_H, r: GRIP_W / 2, fill: pal.alpha(pal.tok('text-2'), 0.85) });
  return { frame: { w: W, h: H, shapes, label: 'The whole run, with the days shown between two handles.' }, geo: { L, R, X, dayAt, h: H } };
}
