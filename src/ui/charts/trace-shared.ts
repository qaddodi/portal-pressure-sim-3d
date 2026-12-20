// What the record's readers share (moved here from the Over time pane when it left the Tests card, WS6): the HVPG's word and severity, the seconds the trace runs behind the newest
// sample, the traces the record keeps, and the beats' own series (the samples of a few seconds, thinned to what a line can show). The beat card of a slide and the vitals card read them;
// the Chart (src/ui/bigtime) reads the record through its own lod.
import { HVPG_CUTS, hvpgSev, HVPG_WORDS, BLEED_WORD } from '../../engine/hales/portal/pressure-cuts.js';
import type { Channel } from '../tests/feed.ts';

/** The traces the record keeps, by the id the feed names them, and the metrics field of the live reading written at the line's end (none: the line's own last second). */
export type TraceId = 'CONF' | 'whvp' | 'RHV' | 'RA' | 'IVCS' | 'VAR' | 'SV' | 'SMV';
export interface TraceDef { id: TraceId; day: string | null }
export const TRACES: readonly TraceDef[] = [
  { id: 'CONF', day: 'pv' }, { id: 'whvp', day: 'whvp' }, { id: 'RHV', day: 'fhvp' }, { id: 'RA', day: 'ra' },
  { id: 'IVCS', day: 'ivc' }, { id: 'VAR', day: null }, { id: 'SV', day: 'sv' }, { id: 'SMV', day: null },
];

/** The seconds a trace's right edge runs behind the newest sample, so the line glides between frames (original LAG_S). */
export const LAG_S = 0.12;
/** The seconds of samples a beats window keeps in view of its scale (original FINE_S). */
const FINE_S = 22;

/** The word of an HVPG: its band's short word, with the bleed line's risk (original wordOf). */
export const BLEED_BAND = `${HVPG_WORDS.danger[0]} · ${BLEED_WORD.toLowerCase()}`;
/** `bleeding`: the patient is bleeding now (the model's `bleeding`), so the band never adds "bleed risk" (Mohammad's pick 4 Dec, Gastric varices 4: "CSPH" alone while bleeding). */
export const hvpgWordOf = (v: number, bleeding = false): string => (v >= HVPG_CUTS.bleed && !bleeding ? BLEED_BAND : HVPG_WORDS[hvpgSev(v) as 'ok'][0]);
export const sevTok = (v: number): 'ok' | 'caution' | 'danger' => hvpgSev(v) as 'ok';

/** What a beats window reads from: the kept record's samples and when each beat began. */
export interface Record_ { t: ArrayLike<number>; ch: Record<Channel, ArrayLike<number>>; beats: ArrayLike<number> }
/** One series in pixels-ready numbers: x (model seconds) and the line. */
export interface Series { x: number[]; mid: number[] }

// the first index with a[i] >= v, and the first with a[i] > v
function lowerBound(a: ArrayLike<number>, v: number): number { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m]! < v) lo = m + 1; else hi = m; } return lo; }
function upperBound(a: ArrayLike<number>, v: number): number { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m]! <= v) lo = m + 1; else hi = m; } return lo; }

/** A series thinned to about two points to a pixel column (a pulsatile trace has thousands of samples; original line()'s stride), its last point kept. */
function thin(s: Series, px: number): Series {
  const n = s.x.length, stride = Math.max(1, Math.floor(n / Math.max(40, px * 2)));
  if (stride === 1) return s;
  const x: number[] = [], mid: number[] = [];
  for (let i = 0; i < n; i += stride) { x.push(s.x[i]!); mid.push(s.mid[i]!); }
  if ((n - 1) % stride) { x.push(s.x[n - 1]!); mid.push(s.mid[n - 1]!); }
  return { x, mid };
}

/** The record's samples of a channel in [x0, x1], thinned to what a line of `px` pixels can show (original series(), the beats window). */
export function seriesOf(rec: Record_, key: Channel, x0: number, x1: number, px: number): Series {
  const t = rec.t, v = rec.ch[key];
  const from = t.length ? Math.max(x0 - 0.05, t[t.length - 1]! - FINE_S) : x0;
  const i0 = lowerBound(t, from), i1 = upperBound(t, x1);
  const x: number[] = [], mid: number[] = [];
  for (let i = i0; i < i1; i++) { x.push(t[i]!); mid.push(v[i]!); }
  return thin({ x, mid }, px);
}
