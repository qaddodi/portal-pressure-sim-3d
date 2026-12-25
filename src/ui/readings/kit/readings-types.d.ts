// Shapes the From readings .js files share (types only).
import type { nextReading, normalise } from '../../../engine/hales/portal/inverse.js';

/** One row of the entry: a model reading, the ascitic albumin or a fact. */
export interface ReadingRow {
  label: string; short: string; unit: string; kind: string; min?: number; max?: number; sigma?: number; floor?: number; sub?: string; note?: string; group?: string;
  grades?: string[]; options?: string[][] | null; soft?: boolean; needs?: string; before?: string;
}
/** What was typed, by row key: a string as typed, or a grade index (callers may hand in anything; it is parsed). */
export type Raw = Record<string, unknown>;
/** A patient's settings by name (lesion severities and side settings). */
export type Settings = Record<string, number>;
export type Reading = ReadingRow & { sigma: number };
export interface Best { p: Settings; chi: number; cost: number; score: number; per: Record<string, number>; pred: Record<string, number | null | undefined> }
export interface Range { lo: number; hi: number; whole: boolean; fixed: boolean }
export interface Why { key: string; entered: number; mine: number | null; theirs: number | null }
export interface Family {
  id: string; label: string; short: string; sub: string; free: number; best: Best; score: number; rating: number; delta: number;
  status: 'best' | 'tie' | 'possible' | 'out'; redundant: string | null; tieGroup: string | null; why: Why[];
  ranges: Record<string, Range>; predicts: Record<string, number[]>; marks: Record<string, string>; gaps: { key: string; entered: number; predicted: number | null; d: number }[]; count: number;
}
/** The engine's rank() result. */
export interface Ranked {
  readings: Record<string, number>; dropped: { key: string; why: string }[]; warnings: { code: string; text: string; keys: string[] }[];
  facts: ReturnType<typeof normalise>['facts']; n: number; ready: boolean; waiting?: boolean; few: boolean;
  fit: { ok: boolean; perReading: number; worst: { key: string; d: number }[]; conflict: string[] };
  healthy: boolean; families: Family[]; possible: number; play: Family[]; next: ReturnType<typeof nextReading>; tieNotes: { ids?: string[]; text: string }[];
}

/** One virtual patient of the live fit: family, settings, readings. */
export interface Point { f: string; p: Settings; r: Record<string, number | null> }
export interface Job { key: string; f: string; p: object; artery: boolean; seq: number }
/** What the live fit needs of a runner worker. */
export interface Runner {
  postMessage(m: unknown): void; terminate(): void;
  onmessage: ((e: MessageEvent) => unknown) | null; onerror: unknown; onmessageerror: unknown;
}
export interface Slot { w: Runner; job: Job | null }
export interface Wait { keys: Set<string>; artery: boolean; onRow: (() => void) | null; resolve: (ok: boolean) => void }
/** A runner's answer to a run message. */
export interface Reply { t: 'row' | 'error'; seq: number; key: string; artery: boolean; row?: unknown[]; message?: string }
export type Timer = ReturnType<typeof setTimeout> | number;
