// What a stain switch costs, on the device, in the ?perf report (Mohammad, 5 Dec 2026: "why do the stains take a long time to load?"). Each switch is one row: from the click (the stain asked
// for, `begin`) to the plate asked of the worker (`asked`), painted (`painted`: the worker's answer, or the stain already painted ahead), sent to the GPU and about to fade in (`fading`), and
// the fade done (`done`). A stain painted ahead (stain-ahead.ts) shows `ahead` and no paint time. The idle painting ahead leaves its own rows: how long the worker took for a stain's tissue and
// strands. The lobule is the one writer (lobule3d.ts); the report reads `stainTimingLines`. Marks are written at events, never per frame, and only the last few rows are kept.
import { clock } from '../../clock/frame.ts';
import type { StainKind } from './trichrome.ts';

export type SwitchMark = 'asked' | 'painted' | 'fading' | 'done';
export interface SwitchRow { stain: StainKind; ahead: boolean; at: number; marks: Partial<Record<SwitchMark, number>> }
export interface AheadRow { stain: StainKind; ms: number; strands: boolean }
const KEEP = 8;
let switches: SwitchRow[] = [];
let aheads: AheadRow[] = [];
let open: SwitchRow | null = null;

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
/** One stain painted ahead in the background: the worker's time from ask to answer. */
export function noteAhead(stain: StainKind, ms: number, strands: boolean): void { aheads = [...aheads.slice(-(KEEP - 1)), { stain, ms: Math.round(ms), strands }]; }
export function resetStainTiming(): void { switches = []; aheads = []; open = null; }
export const stainSwitchRows = (): readonly SwitchRow[] => switches;

const NAME: Record<StainKind, string> = { hne: 'H&E', trichrome: 'Trichrome', reticulin: 'Reticulin' };
const at = (v: number | undefined): string => (v === undefined ? '-' : `${v}`);
/** The ?perf lines: one per switch (ms from the click) and one per stain painted ahead. Empty before any. */
export function stainTimingLines(rows: readonly SwitchRow[] = switches, painted: readonly AheadRow[] = aheads): string[] {
  if (!rows.length && !painted.length) return [];
  const out = ['stain switches (ms from the click: asked the worker / picture ready / fade starts / fade done):'];
  for (const r of rows) out.push(`  ${NAME[r.stain]}${r.ahead ? ' (painted ahead)' : ''}: ${at(r.marks.asked)} / ${at(r.marks.painted)} / ${at(r.marks.fading)} / ${at(r.marks.done)}`);
  if (painted.length) {
    out.push('stains painted ahead in idle time (worker ms, ask to answer):');
    for (const p of painted) out.push(`  ${NAME[p.stain]}: ${p.ms}${p.strands ? ' with strands' : ' tissue only'}`);
  }
  return out;
}
