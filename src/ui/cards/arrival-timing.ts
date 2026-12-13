// What a slide change costs the cards, on the device, in the ?perf report (13 Dec 2026: the next slide's cards are built out of sight while a slide is read, next-cards.ts,
// and the report has to say whether that shows).
// Each slide change is one row: from the render that asked for the new slide's cards (`at`, the press) to the card mounted on the page (`mounted`: its words and instrument are in the DOM)
// and to the cards let in (`ready`: measured, fonts in, numbers in, the arrival gate `go`). `ahead` says the new slide's card had been built out of sight when the press came.
// The card layer is the one writer; the report reads `arrivalLines`. Marks are written at events, never per frame, and only the last few rows are kept.
import { clock } from '../../clock/frame.ts';

export interface ArrivalRow {
  key: string; ahead: boolean; /** real time the change began */ at: number; mounted?: number; ready?: number;
  /** the gates that last held the cards (arrival-gate.ts), and the ones a give-up let through ('' when none): which wait a slow arrival was */
  held?: string; net?: string;
}
const KEEP = 12;
let rows: ArrivalRow[] = [];
let open: ArrivalRow | null = null;

/** A slide change: the words card under `key` is asked for, from `startedAt` (clock.nowReal() when the layer's render began). */
export function beginArrival(key: string, ahead: boolean, startedAt: number): void {
  open = { key, ahead, at: startedAt };
  rows = [...rows.slice(-(KEEP - 1)), open];
}
const stamp = (m: 'mounted' | 'ready', key: string, now: number): void => {
  if (!open || open.key !== key || open[m] !== undefined) return;
  open[m] = Math.max(0, Math.round(now - open.at));
  if (m === 'ready') open = null;
};
/** What holds the cards of the slide under `key` right now (arrival-gate.ts: 'nothing' when open), and which gates a give-up let through. Written when the answer changes, never per frame. */
export interface GateNow { key: string; held: string; net: string; at: number }
let gate: GateNow | null = null;
export function noteGate(key: string, held: string, net: string, now: number = clock.nowReal()): void {
  gate = { key, held, net, at: now };
  if (open && open.key === key) { if (held !== 'nothing') open.held = held; if (net) open.net = net; }
}
export const gateNow = (): GateNow | null => gate;

/** The new card is on the page. */
export const markMounted = (key: string, now: number = clock.nowReal()): void => stamp('mounted', key, now);
/** The cards of the slide are let in. */
export const markReady = (key: string, now: number = clock.nowReal()): void => stamp('ready', key, now);
export function resetArrivalTiming(): void { rows = []; open = null; gate = null; }
export const arrivalRows = (): readonly ArrivalRow[] => rows;

const med = (v: number[]): number | null => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; };
/** The ?perf lines: a median for the changes whose cards were built ahead and for those that were not, then one row per change (ms from the press).
 *  Empty before any change. */
export function arrivalLines(list: readonly ArrivalRow[] = rows): string[] {
  const done = list.filter((r) => r.ready !== undefined);
  if (!list.length) return [];
  const part = (ahead: boolean) => {
    const set = done.filter((r) => r.ahead === ahead), m = med(set.map((r) => r.mounted ?? 0)), k = med(set.map((r) => r.ready!));
    const said = set.length ? `${set.length} changes, median ${m} ms to the card on the page, ${k} ms to the cards let in` : 'none yet';
    return `${ahead ? 'built ahead' : 'not built ahead'}: ${said}`;
  };
  const out = ['slide changes (ms from the press): ' + part(true) + ' · ' + part(false)];
  for (const r of list) {
    const why = `${r.held ? `, last held by ${r.held}` : ''}${r.net ? `, let in by a give-up past ${r.net}` : ''}`;
    out.push(`  ${r.key}${r.ahead ? ' (built ahead)' : ''}: on the page ${r.mounted ?? '-'} / let in ${r.ready ?? '-'}${why}`);
  }
  return out;
}
