// What a TIPS row of "What happened" opens to: the route, the stent, and the numbers on the day before it and a week after (pure; the series and the entry's saved parameters go in).
import { valueAt, type Series } from './record.ts';
import { fmt } from '../charts/fmt.ts';
import { BT } from './words.ts';
import { PSG } from '../../engine/hv-flag.ts';
import { tenthGap } from '../text/line.ts';

/** the last reading before a day (a step has two points on its day: the one before the change is the earlier) */
export function before(s: Series | null | undefined, day: number): number | null {
  if (!s || !s.x.length) return null;
  let i = -1; for (let k = 0; k < s.x.length; k++) { if (s.x[k]! < day - 1e-9) i = k; else break; }
  const v = i < 0 ? s.y[0]! : s.y[i]!;
  return Number.isFinite(v) ? v : null;
}
/** The reading just before an action that acts at once (a tap, a band): the earlier of the two points its own day has (a step records one before and one after it), else the last reading
 *  before the day. A tap reads the belly of ITS day, not of the day before: the belly refills about 0.4 L a day, so yesterday's reading is not the volume the tap drained. */
export function beforeAction(s: Series | null | undefined, day: number): number | null {
  if (!s || !s.x.length) return null;
  const k = s.x.findIndex((x) => Math.abs(x - day) < 1e-9);
  if (k < 0 || s.x[k + 1] == null || Math.abs(s.x[k + 1]! - day) >= 1e-9) return before(s, day);
  return Number.isFinite(s.y[k]!) ? s.y[k]! : null;
}
/** how long after a procedure the "after" number is read: the model has settled by then */
export const SETTLE_DAYS = 8;

export interface Params { tips?: { on?: boolean; d?: number }; stentGeom?: Record<string, { len?: number } | undefined> }
export const isTips = (keys: readonly string[] | undefined, p: unknown): boolean => !!keys?.includes('tips') && !!(p as Params | null | undefined)?.tips?.on;

export function tipsFacts(p: Params, day: number, end: number, ser: { shunt?: Series | undefined; pv?: Series | undefined; ivc?: Series | undefined; hvpg?: Series | null; asc?: Series | undefined }): [string, string][] {
  const after = Math.min(end, day + SETTLE_DAYS), d = p.tips?.d ?? 8, len = p.stentGeom?.TIPS?.len ?? 8;
  const pair = (s: Series | null | undefined, w: (v: number) => string): string | null => { const a = before(s, day), b = valueAt(s, after); return a == null || b == null ? null : `${w(a)} → ${w(b)}`; };
  // (the gradient as the pin line and the dock print it: the difference of the two readings at a tenth each, text/line.ts tenthGap; bug hunt S-5: the raw difference printed 4.5 beside 4.4)
  const ppg = ser.pv && ser.ivc ? { x: ser.pv.x, y: ser.pv.y.map((v, i) => tenthGap(v, valueAt(ser.ivc, ser.pv!.x[i]!) ?? NaN) ?? NaN) } : null;
  const rows: [string, string | null][] = [
    [BT.route, BT.tipsRoute],
    [BT.stent, `${d} mm × ${len} cm`],
    ['Shunt fraction', pair(ser.shunt, (v) => `${Math.round(v * 100)}%`)],
    // (a TIPS is a stent: no HVPG is written beside it, the gradient across it is, with its target: hv-flag.ts PSG, F-17)
    [PSG.name, pair(ppg, (v) => fmt(v, 1)) && `${pair(ppg, (v) => fmt(v, 1))} mmHg, ${PSG.tail}`],
    ['Ascites', pair(ser.asc, (v) => `${fmt(v, 1)} L`)],
  ];
  return rows.filter((r): r is [string, string] => r[1] != null);
}

/** "HVPG 11.6 · PV 15.9 · PPG 11.4" at a day */
export function readingsAt(day: number, ser: { pv?: Series | undefined; ivc?: Series | undefined; hvpg?: Series | null }, stented = false): string {
  // (with a stent in, the HVPG is hidden and the gradient across the stent is shown against its target: hv-flag.ts PSG, F-17)
  const h = stented ? null : valueAt(ser.hvpg, day), pv = valueAt(ser.pv, day), ivc = valueAt(ser.ivc, day);
  const gap = pv != null && ivc != null ? tenthGap(pv, ivc) : null;
  const gradient = gap == null ? false : stented ? `${PSG.short} ${fmt(gap, 1)}` : `PPG ${fmt(gap, 1)}`;
  return [h != null && `HVPG ${fmt(h, 1)}`, pv != null && `PV ${fmt(pv, 1)}`, gradient].filter(Boolean).join(' · ');
}
