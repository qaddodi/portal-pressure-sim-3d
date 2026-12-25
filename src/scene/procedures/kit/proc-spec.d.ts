// The types of proc-anim.js's tables (its procedures, measurements, grafts, endoscopic treatments and plugs) and of what their functions take.
import type { Params } from '../../../shared/params-type.ts';
import type { Metrics } from '../../../engine/hales/host/protocol.js';
import type { ProcFrame, ProcStops } from './proc-anim-types.js';

/** The patient's params as a procedure reads and patches them (a test hands a part; a stent let out keeps whatever it had). */
export type ProcParams = Omit<Partial<Params>, 'tips'> & { tips?: { on?: boolean; d?: number } };
/** The live frame's metrics, with the ones the checks and readings here name. */
export type ProcMetrics = Metrics & { pv: number; ivc: number; ppg: number; gastricVarix?: { d?: number } | null };
export type ProcModel = { P?: ArrayLike<number>; metrics?: ProcMetrics };
/** Event times by name, ms from the start. */
export type EventTimes = Record<string, number>;
/** A spec's table: every one says when the way out starts and when it is over; one that changes the model says when. */
export type ProcTimes = EventTimes & { end: number; back: number; apply?: number };
/** A run's readings by name (NaN until taken). */
export type ProcReads = Record<string, number>;
/** [id, word, caption, short word, shot, vessel, station names, point along the vessel, the teaching card's short line]. */
export type ProcStep = [string, string, string, string, string, string | null, string[], number, string?];
/** A step of a spec that has no marks of its own: its callout is made from it, so it names a vessel. */
export type DrawnStep = [string, string, string, string, string, string, string[], number, string?];
export type StepMark = { edges: string[]; label: string; num: string; word: string; kind: string; f: number; pin: boolean; ghost: boolean };

export interface ProcSpec {
  name: string; label: string; T: ProcTimes; stops: number[]; steps: ProcStep[];
  can(p: ProcParams, m?: ProcMetrics | null): string;
  apply(p: ProcParams): ProcParams;
  had(p: ProcParams): boolean;
  undo(p: ProcParams): ProcParams;
  before: ProcParams;
  offered?(p: ProcParams): boolean;
  capture?(i: number, rd: ProcReads, f?: ProcModel | null): void;
  marks?(i: number, rd?: ProcReads): StepMark[];
  labels?(t: number, rd: ProcReads, f: ProcModel | null | undefined, out: object[]): object[];
  markT?: number[];
  measure?: boolean; graft?: boolean; holdEnd?: boolean; holdT?: number; parkMs?: number; readAs?: number;
  balloonSpan?: string; route?: string; ring1?: string; ring2?: string; columnColor?: string; device?: string;
  shotMs?: Record<string, number>; shotOpt?: Record<string, object>;
}

/** A graft: whether it is offered is asked of the patient even before there is one. */
export type GraftSpec = ProcSpec & { offered(p: ProcParams | null | undefined): boolean };
/** A play with another target: always says whether it is offered. */
export type PlugSpec = ProcSpec & { offered(p: ProcParams): boolean };

export type ProcCan = (p: ProcParams, m?: ProcMetrics | null) => string;
export type ProcPatch = (p: ProcParams) => ProcParams;
export type ProcHad = (p: ProcParams) => boolean;
/** A measurement's or a scope's frame writer (procFrame): the times, the time, the catheter's way out, its opacity, the step and its shot, the record. */
export type FrameFill = (T: EventTimes, t: number, back: number, opacity: number, step: number, shot: string, f: ProcFrame) => ProcFrame;
export type GradFill = (T: EventTimes, t: number, back: number, opacity: number, step: number, shot: string, stops: ProcStops | null, f: ProcFrame, from: number) => ProcFrame;
export type ReachFill = (P: ProcSpec, T: EventTimes, t: number, back: number, opacity: number, step: number, shot: string, f: ProcFrame) => ProcFrame;
