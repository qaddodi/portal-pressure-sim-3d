// The snapshot tool's shared shapes (docs/snapshot.md). Pure types: the coordinator, the page's host and the node runner all read them.
import type { LookView } from '../look-states.ts';

/** One picture asked for: everything that makes the page look the way it should. Every field is checked against the registered lists (targets.ts) before anything moves. */
export interface Target {
  id: string;
  preset: string;
  view: LookView;
  look: string;
  /** degrees the figure is turned about its vertical axis (the anatomic view only) */
  orbitDeg: number;
  /** the Tests card's Pressure pane at Half, or nothing open */
  panel: 'none' | 'pressure';
  chevrons: boolean;
}

/** What the page promises about the state it has just reached. The runner compares it with a second reading after the browser's screenshot (verify). */
export interface Ticket {
  id: string;
  revision: number;
  /** the figure's draws since the page started, when the state was reached: a screenshot of this state costs no new draw */
  draw: number;
  /** what the picture is made of: canvas size and pixel ratio, camera, projection, look, view, the figure's switches */
  renderKey: string;
  /** which patient and which moment of the model is shown */
  modelKey: string;
  /** where the cards are: the Tests card's size and place, the window, the figure's room */
  layoutKey: string;
  actualView: LookView;
  actualPreset: string;
}

export interface Verdict { valid: boolean; reasons: string[] }

export interface SnapshotApi {
  /** the page is up and the first figure is drawn */
  ready: Promise<void>;
  prepare(target: Target): Promise<Ticket>;
  verify(ticket: Ticket): Verdict;
  release(ticket: Ticket): void;
  /** what the page can say about itself for the run's log (renderer, canvas size, quality switches); never anything a person typed */
  facts(): Facts;
  /** counters the runner reads: scene draws and what each phase of the last prepare cost (ms) */
  stats(): Stats;
}

export interface Facts { build: string; canvasW: number; canvasH: number; cssW: number; cssH: number; dpr: number; lite: boolean; blur: boolean; look: string; view: string; preset: string }
export interface ClockSnap { framesDrawn: number; figureDraws: number; domFrames: number; holds: string[]; timers: number }
export interface Stats { draws: number; phases: Record<string, number>; revision: number; busyRejects: number; clock?: ClockSnap }

/** The page-side steps one prepare walks through, in order (coordinator.ts). Each takes a fresh `Hold` so a step that finishes late finds the request gone. */
export const PHASES = ['reset', 'model', 'ui', 'settle', 'commit'] as const;
export type SnapPhase = (typeof PHASES)[number];

/** A named failure: the runner prints `code`, saves no picture for the target, and keeps the reason in its report. */
export class SnapshotError extends Error {
  readonly code: string;
  readonly phase: SnapPhase | 'target' | 'busy' | 'verify';
  constructor(code: string, phase: SnapshotError['phase'], message: string) { super(message); this.name = 'SnapshotError'; this.code = code; this.phase = phase; }
}
