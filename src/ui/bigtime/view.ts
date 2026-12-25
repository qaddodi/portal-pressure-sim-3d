// One clock per view (direction A, owner 2 Dec 2026; the Chart rethink page): what a window of the Chart is. Pure, so the frame, the header and the tests read one rule.
// A window that lies inside one bedside visit is that visit's own minutes, counted from its start. Any other window is days (or the hours of a day), and each visit in it
// stands where it truly is. A window never mixes the two clocks.
import { BT } from './words.ts';
import { clockWord, DAY_S, decimalsFor, minuteOrigin, WORDS_FROM_S } from './lod.ts';
import type { RecordReader, Visit } from './reader-types.ts';
import { MEASURE_OF, TRACE_KEY_OF } from './measures.ts';
import { FOLLOW_S } from './marks.ts';
import type { Bedside } from '../timeline/story.ts';
import { valueAt, type Series } from './record.ts';

/** how far past a visit's edge (a share of the window) a window may reach and still be that visit's: an ease or a pinch that ends a hair outside it stays in minutes */
export const VIEW_TOL = 0.02;

/** Each day's time at the bedside as one stretch: from its first visit's start to its last visit's end. A day's visits share one clock, counted from its first visit's start: a change
 *  that restarts the model's own time cuts a new visit (record.ts GAP_S), and the clock must not restart with it (root cause, 2 Dec: two visits of Day 0, back to back, made a
 *  2 min window a days window, tinted blue end to end, its ticks "0:00 0:00 0:01" and its moments counted from the second visit's start). */
export function bedsideDays<V extends Visit>(visits: readonly V[]): Visit[] {
  const by = new Map<number, Visit>();
  for (const v of visits) { const d = by.get(v.day); by.set(v.day, d ? { a: Math.min(d.a, v.a), b: Math.max(d.b, v.b), day: v.day } : { a: v.a, b: v.b, day: v.day }); }
  return [...by.values()].sort((x, y) => x.a - y.a);
}

/** the bedside day a window is inside (its stretch, `bedsideDays`), or null when the window is days */
export function viewVisit(win: readonly [number, number], visits: readonly Visit[]): Visit | null {
  const [a, b] = win, tol = Math.max(0, b - a) * VIEW_TOL;
  for (const v of bedsideDays(visits)) if (a >= v.a - tol && b <= v.b + tol) return v;
  return null;
}

/** a moment at the bedside on the day's one clock ("Day 0 · 2:30"), or null when no visit holds it. The crosshair, the Story and the axis all count it this way. */
export function bedsideWord(at: number, visits: readonly Visit[], decimals = 0): string | null {
  const d = bedsideDays(visits.filter((v) => at >= v.a - 1e-9 && at <= v.b + 1e-9).slice(0, 1).flatMap((v) => visits.filter((x) => x.day === v.day)))[0];
  return d ? `Day ${d.day} · ${clockWord((at - d.a) * DAY_S, decimals)}` : null;
}

/** what the window is, in the header's words: "Day 0 · at the bedside" inside a visit, "Day 3" for one day or less, else "Days 0 to 12" */
export function viewWord(win: readonly [number, number], visits: readonly Visit[]): string {
  const v = viewVisit(win, visits);
  if (v) return `Day ${v.day} · at the bedside`;
  const a = Math.floor(win[0] + 1e-9), b = Math.floor(win[1] - 1e-9);
  return b <= a ? `Day ${a}` : `Days ${a} to ${b}`;
}

/** a moment outside a visit as the crosshair says it: the day, and its hour when the window is under two days */
export function dayWord(day: number, span: number): string {
  if (span >= 2) return `Day ${Math.round(day)}`;
  // (rounded before the day is cut off it: a moment a hair under midnight read "24:00" of the day before)
  const all = Math.round(day * DAY_S), d = Math.floor(all / DAY_S), s = all - d * DAY_S, h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `Day ${d} · ${h}:${String(m).padStart(2, '0')}`;
}

/** The crosshair's moment along the axis, on the ticks' own clock. A window inside one day never names the day (the header does): "5:14.62", not "Day 70 · 5:14.62". */
export function cursorWord(at: number, win: readonly [number, number], visits: readonly Visit[], span: number): string {
  const inside = viewVisit(win, visits), o = minuteOrigin(win[0], win[1], inside) ?? inside?.a;
  // (no tenths where the ticks are whole minutes: they read a single moment within seconds only)
  if (o != null) return clockWord((at - o) * DAY_S, span * DAY_S >= WORDS_FROM_S ? 0 : decimalsFor(span));
  if (Math.floor(win[0] + 1e-9) === Math.floor(win[1] - 1e-9)) return dayWord(at, span).replace(/^Day \d+ · /, '');
  return bedsideWord(at, visits, decimalsFor(span)) ?? dayWord(at, span);
}

/** a bedside visit's hit room on the axis, px: a visit thinner than this (a 5 min visit on a 10 day window is under a pixel) is tapped by its bead */
export const BEAD_HIT_PX = 24;
/** the x room a visit answers a tap in: its true width, widened about its middle to `BEAD_HIT_PX` */
export function beadRoom(x0: number, x1: number): [number, number] {
  if (x1 - x0 >= BEAD_HIT_PX) return [x0, x1];
  const m = (x0 + x1) / 2;
  return [m - BEAD_HIT_PX / 2, m + BEAD_HIT_PX / 2];
}

/** the time a reading at a moment is the mean of, seconds: one breath (the readout's own window, engine display-mean.js) */
export const READ_S = 4;
/** a measure's mean on the bedside record from a to b (stay days): a pressure's bins' means, or a slow measure's last point; null where the record holds none */
export function meanOver(rec: Pick<RecordReader, 'band' | 'slow'>, id: string, a: number, b: number, last = true): number | null {
  const m = MEASURE_OF[id];
  if (!m || !(b > a)) return null;
  const tk = TRACE_KEY_OF[id], w = b - a;
  if (tk) {
    const bd = rec.band(tk, a, b, w);
    if (!bd.n) return null;
    let sum = 0;
    for (let i = 0; i < bd.n; i++) sum += bd.mean[i]!;
    return sum / bd.n;
  }
  const sl = rec.slow(m.key, a, b, w);
  return sl && sl.y.length ? sl.y[last ? sl.y.length - 1 : 0]! : null;
}

/** The bedside record as the Story reads it (story.ts Bedside): a reading over the breath ending at a moment inside a visit, and when a change made there has settled */
export function bedsideOf(rec: Pick<RecordReader, 'band' | 'slow' | 'visits'>): Bedside {
  const visitOf = (at: number): Visit | null => { for (const v of rec.visits()) if (at >= v.a - 1e-9 && at <= v.b + 1e-9) return v; return null; };
  return {
    read(id, at) { const v = visitOf(at); return v ? meanOver(rec, id, Math.max(v.a, at - READ_S / DAY_S), Math.max(at, Math.min(v.b, v.a + READ_S / DAY_S))) : null; },
    settled(at) { const v = visitOf(at); return v ? Math.min(v.b, at + FOLLOW_S / DAY_S) : null; },
  };
}

/** how much of a visit's edge one reading means: the last (or first) breath, as the bedside reads it */
export const EDGE_S = 4;

/** One record for a measure (the Chart rethink, 2 Dec 2026): the day points with each visit's own first and last readings laid in where the visit stands, and the day points inside a visit
 *  left out, so the line between visits and every reading agree with the bedside record. Root cause of the title's "PV 7.9" beside a line ending at 30: the day point, taken before the change,
 *  was read where the bedside record had already moved on. The one place the Chart's lines, their end readings and What to graph's readings come from. `cut`: the HVPG ends at the stent,
 *  and the PSG begins there. */
export function joinedSeries(rec: Pick<RecordReader, 'band' | 'slow'> | null | undefined, visits: readonly Visit[], id: string, s: Series | null | undefined,
  cut: { hvpgTo?: number | null; ppgFrom?: number | null } = {}): Series | null {
  if (!s || !rec || !visits.length) return s ?? null;
  const edge = (a: number, b: number, last: boolean): number | null => {
    const w = Math.min(b - a, EDGE_S / DAY_S);
    return meanOver(rec, id, last ? b - w : a, last ? b : a + w, last);
  };
  const pts: [number, number, number][] = [];
  for (let i = 0; i < s.x.length; i++) { const x = s.x[i]!; if (!visits.some((v) => x > v.a + 1e-9 && x < v.b - 1e-9)) pts.push([x, s.y[i]!, 0]); }
  for (const v of visits) {
    let a = v.a, b = v.b;
    if (id === 'hvpg' && cut.hvpgTo != null) b = Math.min(b, cut.hvpgTo);
    if (id === 'ppg' && cut.ppgFrom != null) a = Math.max(a, cut.ppgFrom);
    if (!(b > a)) continue;
    const va = edge(a, b, false), vb = edge(a, b, true);
    if (va != null) pts.push([a, va, 1]);
    if (vb != null) pts.push([b, vb, 1]);
  }
  // in time order; at one moment the bedside reading wins over a day point
  pts.sort((p, q) => p[0] - q[0] || p[2] - q[2]);
  const x: number[] = [], y: number[] = [];
  for (const [px, py] of pts) { if (x.length && Math.abs(x[x.length - 1]! - px) < 1e-9) { y[y.length - 1] = py; continue; } x.push(px); y.push(py); }
  return x.length ? { x, y } : s;
}

/** The model's own readings at the record's newest moment: the day record's newest point, which every frame rewrites (feed.ts noteDay), by record key, and the stay moment it stands at.
 *  The Chart's header and the dock read the same frame's numbers. */
export interface NowPoint { at: number; v: Readonly<Record<string, number>> }
/** how near the record's head a line's newest moment stands to be read as now: a second, in stay days */
const NOW_EPS = 1 / DAY_S;
/** A line's reading at its newest moment: the model's own number there when that moment is now (the header's and the dock's number), else the record's. Root cause of the header's
 *  "HVPG 2.3" over a line ending "HVPG 2.4" on a new stay (3 Dec): the line's end was the mean of the last 4 s of the beating trace, the header the model's mean of the same moment. */
export function newestOf(j: Series, key: string, now: NowPoint | null | undefined): number | null {
  const last = j.x[j.x.length - 1]!, v = now && Math.abs(last - now.at) <= NOW_EPS ? now.v[key] : undefined;
  return v != null && Number.isFinite(v) ? v : valueAt(j, last);
}

/** A measure's reading now: the end of its one record (`joinedSeries`), the same number the line's end says while the window ends at now. What to graph reads it (owner, 2 Dec:
 *  "the numbers on the right should be live"), never the crosshair's moment. `now`: the model's readings at the record's head (newestOf). */
export function liveReading(rec: Pick<RecordReader, 'band' | 'slow'> | null | undefined, visits: readonly Visit[], id: string, s: Series | null | undefined,
  end: number, cut: { hvpgTo?: number | null } = {}, now: NowPoint | null = null): number | null {
  // (after the stent the HVPG is not read: its record stops there, and its last reading is not today's; 3 Dec audit #19)
  if (id === 'hvpg' && cut.hvpgTo != null && end > cut.hvpgTo) return null;
  const j = joinedSeries(rec, visits, id, s, cut);
  if (!j) return null;
  return end >= j.x[j.x.length - 1]! - 1e-12 ? newestOf(j, MEASURE_OF[id]?.key ?? id, now) : valueAt(j, end);
}

/** A live Chart redraws when its newest moment has moved a pixel (owner, 2 Dec: "how fast is the chart updating? it seems slow"; it was a fixed 4 a second, so a 10 s window's
 *  line end jumped 25 px): never faster than a 30 Hz frame, never slower than the readings need (4 a second). `span` in stay days, `px` the plot's width. */
export const LIVE_FAST_MS = 33, LIVE_SLOW_MS = 250;
/** a phone's fastest live redraw: 15 a second, so the sheet does not keep its GPU at full work (2 Dec: "gets hot") */
export const LIVE_PHONE_MS = 66;
/** how long the figure under a phone's Chart waits between its own draws (clock.setFigureBehind): it is a blurred strip at the top, five times a second is plenty */
export const FIGURE_BEHIND_PHONE_MS = 200;
export function liveEvery(span: number, px: number, fastest = LIVE_FAST_MS): number {
  return Math.max(fastest, Math.min(LIVE_SLOW_MS, (span * DAY_S * 1000) / Math.max(1, px)));
}
/** What a live redraw draws between the page's own updates: the window slid to the record's head (the whole run, when no window is set, grows to it), and the run reaching it. */
export function liveWin(win: readonly [number, number], full: readonly [number, number], head: number | null, whole: boolean): { win: [number, number]; full: [number, number] } {
  if (head == null || head <= win[1]) return { win: [win[0], win[1]], full: [full[0], full[1]] };
  const d = head - win[1];
  return { win: whole ? [win[0], head] : [win[0] + d, head], full: [full[0], Math.max(full[1], head)] };
}

/** What the Chart's plot crossfades on (3 Dec audit #17: turning a line on or off, Clear all and Show the usual changed the whole plot in one frame): the lines chosen and the bars and changes
 *  hidden. A window that moves or a live redraw is set at once: the window eases itself (use-glide.ts), and the live edge moves a pixel at a time. */
export const laneKey = (ids: readonly string[], hidden: ReadonlySet<string>): string => `${ids.join(',')}|${[...hidden].sort().join(',')}`;

/** The chart's name for a screen reader (its hidden table's caption): the window in the head's own words, then each lane's lines; `psg` renames the PPG after a stent. */
export function chartName(a: number, b: number, lanes: readonly { zone?: boolean; ms: readonly { id: string; name: string }[] }[], psg: string | null): string {
  const lines = lanes.map((l) => [...(l.zone ? ['HVPG'] : []), ...l.ms.map((m) => (m.id === 'ppg' && psg ? `${psg} (${m.name})` : m.name))].join(', '));
  return `Chart, ${BT.range(a, b).toLowerCase()}: ${lines.join('; ')}.`;
}
