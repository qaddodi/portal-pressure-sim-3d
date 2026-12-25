// The shapes the one pressure monitor (ir/kit/monitor.js) and its scripts share. A reading is NaN until it is taken; `unavailable` is 0 or 1.
import type { SyncWave } from '../kit/trace-types.d.ts';

export type MonColour = 'bg' | 'grid' | 'line' | 'text' | 'bright' | 'free' | 'wedge' | 'pv' | 'ivc' | 'ok' | 'caution' | 'danger';
export type Sev = 'ok' | 'caution' | 'danger';
export type IrValues = Record<string, number>;
/** What the tip reads, written in place by a script's status. */
export interface MonStatus { label: string; num: string; col: MonColour }
/** What a monitor is handed: the phase, the script's clock t (ms), the readings, the model's beat and breath. */
export interface MonState {
  ph: 'idle' | 'enter' | 'abort' | 'run'; t: number; v: IrValues | null; running?: boolean; wave?: SyncWave | null; probing?: boolean; blocked?: boolean; paper?: boolean;
}
export interface MonNotes { idle: string[]; wait: string[]; probe: string[] }
/** A script's procedures laid end to end on one clock (ms). now: NaN before the first has started. */
export interface ScriptClock { S: (kind: string, t: number) => number; total: number; now: (tk: Record<string, number>) => number }
export interface IrResult { show: number; at: number; lo: string; hi: string; key: string; word: string; sev: (v: number) => Sev }
export interface IrScript {
  id?: string; kinds?: string[]; clock?: ScriptClock; start?: number; enterWord?: string; unavailable?: string;
  /** [from, to] on the script's clock. */
  win: [from: number, to: number];
  heads: string[]; notes: MonNotes; abort?: string[];
  /** The trace's mean level at t, NaN where the tip reads nothing. */
  lv: (t: number, v: IrValues) => number;
  keys?: string[]; sev?: (v: number) => Sev;
  segs: [from: number, to: number, col: MonColour][];
  status: (t: number, v: IrValues, st: MonState, o: MonStatus) => void;
  drops: [at: number, word: string, key: string, col: MonColour, dir: number][];
  levels: [at: number, key: string, col: MonColour, word: string][];
  result: IrResult | null;
  ticks: [at: number, word: string][];
  marks?: number[]; secs?: boolean; foot?: [at: number, word: string]; target?: number; targetWord?: string;
  damp: (t: number) => number;
  at?: (t: number, v: IrValues) => number;
  ymax: (v: IrValues) => number;
  /** fp: the slide's numbers, the fallback for a reading not yet taken. */
  vals?: (fp: ReadingFp | null | undefined, o: IrValues, needle?: boolean) => IrValues;
}
/** A slide's numbers as a script's vals reads them (any may be absent or NaN). */
export interface ReadingFp {
  fhvp?: number; whvp?: number; hvpg?: number; ivc?: number; pv?: number; lpv?: number; lhv?: number; eus?: number; at?: { P?: ArrayLike<number> };
  [k: string]: unknown;
}
/** The canvas context the monitor draws on; at runtime ir/ctx-frame.ts FrameCtx, which has the part of it the monitor calls. */
export type MonCtx = CanvasRenderingContext2D & { onGPU?: boolean; end?: () => void };
export interface MonPen { ctx: MonCtx; w: number; h: number }
/** A slide card's script (reading-scripts.js): it also has its own clock, its marks and the values it reads. */
export type ReadingScript = IrScript & Required<Pick<IrScript, 'id' | 'kinds' | 'clock' | 'start' | 'keys' | 'marks' | 'at' | 'vals'>> & { result: IrResult };
/** The slide's procedure as scriptOf is handed it. */
export type ReadingProc = string | { kind?: string; then?: string } | null | undefined;
