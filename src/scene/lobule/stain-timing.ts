// What a stain switch costs, on the device, in the ?perf report (Mohammad, 5 Dec 2026: "why do the stains take a long time to load?"). Each switch is one row: from the click (the stain asked
// for, `begin`) to the plate asked of the worker (`asked`), painted (`painted`: the worker's answer, or the stain already painted ahead), sent to the GPU and about to fade in (`fading`), and
// the fade done (`done`). A stain painted ahead (stain-ahead.ts) shows `ahead` and no paint time. The idle painting ahead leaves its own rows: how long the worker took for a stain's tissue and
// strands. The lobule is the one writer (lobule3d.ts); the report reads `stainTimingLines`. Marks are written at events, never per frame, and only the last few rows are kept.
import { clock } from '../../clock/frame.ts';
import type { StainKind } from './trichrome.ts';

export type SwitchMark = 'asked' | 'painted' | 'fading' | 'done';
export interface SwitchRow { stain: StainKind; ahead: boolean; at: number; marks: Partial<Record<SwitchMark, number>>; /** why the picture was not already painted, when it was not */ why?: string }
export interface AheadRow { stain: StainKind | null; ms: number; strands: boolean; next?: boolean }
const KEEP = 8;
let switches: SwitchRow[] = [];
let aheads: AheadRow[] = [];
let open: SwitchRow | null = null;
/** Kept pictures closed because the model or look moved on, in all (each is a painting wasted). */
let dropped = 0;

/** A stain is asked for (the click): a new row, from now. */
export function beginSwitch(stain: StainKind): void {
  open = { stain, ahead: false, at: clock.now(), marks: {} };
  switches = [...switches.slice(-(KEEP - 1)), open];
}
/** A mark on the switch now open, in ms from the click (the first of each kind only). `ahead` says the picture was already painted. */
export function markSwitch(m: SwitchMark, ahead?: boolean): void {
  if (!open) return;
  if (ahead) open.ahead = true;
  if (open.marks[m] === undefined) open.marks[m] = Math.round(clock.now() - open.at);
  if (m === 'done') open = null;
}
/** One stain painted ahead in the background (none: the Gross; `next`: for the next slide's patient): the worker's time from ask to answer. */
export function noteAhead(stain: StainKind | null, ms: number, strands: boolean, next = false): void {
  aheads = [...aheads.slice(-(KEEP - 1)), { stain, ms: Math.round(ms), strands, ...(next ? { next } : {}) }];
}
/** Says why the switch now open found no picture painted ahead. */
export function whySwitch(why: string): void { if (open) open.why = why; }
/** Pictures closed as stale. */
export function noteDropped(n: number): void { dropped += n; }
export function resetStainTiming(): void { switches = []; aheads = []; open = null; dropped = 0; }
export const stainSwitchRows = (): readonly SwitchRow[] => switches;

const NAME: Record<StainKind, string> = { hne: 'H&E', trichrome: 'Trichrome', reticulin: 'Reticulin' };
const at = (v: number | undefined): string => (v === undefined ? '-' : `${v}`);
/** The ?perf lines: one per switch (ms from the click) and one per stain painted ahead. Empty before any. */
export function stainTimingLines(rows: readonly SwitchRow[] = switches, painted: readonly AheadRow[] = aheads): string[] {
  if (!rows.length && !painted.length) return [];
  const out = ['stain switches (ms from the click: asked the worker / picture ready / fade starts / fade done):'];
  for (const r of rows) {
    const m = r.marks, why = r.why ? ` [${r.why}]` : '';
    out.push(`  ${NAME[r.stain]}${r.ahead ? ' (painted ahead)' : ''}: ${at(m.asked)} / ${at(m.painted)} / ${at(m.fading)} / ${at(m.done)}${why}`);
  }
  if (painted.length || dropped) {
    out.push(`stains painted ahead in idle time (worker ms, ask to answer; ${dropped} kept pictures closed as stale):`);
    for (const p of painted) out.push(`  ${p.stain ? NAME[p.stain] : 'Gross'}${p.next ? ' (next slide)' : ''}: ${p.ms}${p.strands ? ' with strands' : ' tissue only'}`);
  }
  return out;
}
