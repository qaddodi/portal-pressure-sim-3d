// The snapshot runner's shapes (scripts/snapshot.mjs, snapshot-lib.mjs, snapshot-failures.mjs), for the typecheck only.
import type { ClockSnap, Facts, Ticket } from '../src/debug/snapshot/types.ts';

export interface Device { id: string; w: number; h: number; dpr: number; touch?: boolean; phone?: boolean }

export interface SnapshotOpts {
  base: string; set: string; device: string; benchmark: boolean; out: string; baseline: string; shots: number; boots: number; probes: boolean; noSandbox: boolean;
  startCapMs: number; shotCapMs: number; microCapMs: number; dpr: number; headed: boolean;
  only?: string; press?: string; profile?: boolean; trace?: boolean; talk?: string; count?: number; from?: number; passes?: number;
  /** a test's hands: set up the context's routes, or change the page between the picture and its check */
  routes?: (ctx: any) => unknown;
  afterShot?: (P: Opened) => unknown;
}

/** One page on one screen size, as openPage hands it back. `ctx`, `page` and `cdp` are Playwright's, which is not a dependency of this repo. */
export interface Opened {
  ctx: any; page: any; cdp?: any;
  errors: { phase: string; kind: string; text: string }[];
  marks: { loadMs?: number; apiMs?: number; readyMs?: number };
  env: { webgl2: boolean; renderer: string | null; facts: Facts };
  setPhase: (p: string) => void;
  bootMs: number;
}

export interface Timings { prepareMs?: number; screenshotMs?: number; writeMs?: number }

/** One shot's record. */
export interface Shot {
  id: string; target: any; ok: boolean; reason: string; timings: Timings; ticket: Ticket | null; bytes: number; sha: string;
  draws: { before?: number; atTicket?: number; after?: number; duringScreenshot?: number };
  code?: string; sceneDraws?: number; trace?: string[]; phases?: Record<string, number>; phasesAtStop?: Record<string, number>;
  unsupported?: boolean; expected?: boolean; quarantined?: boolean; attempt?: number; firstAttempt?: { reason: string; code?: string; timings: Timings };
}

/** What an A, B, A pair came to. */
export interface Repeat {
  of: string; repeat: string; reasons: string[]; changed0: number | null; changed12: number | null;
  ok?: boolean; total?: number; pathA?: string; pathB?: string; diffPath?: string;
}

type Summary = ReturnType<typeof import('./snapshot-lib.mjs').summary>;

export interface Probe { name: string; screenshotMs?: number; draws?: number; bytes?: number; error?: string }
export interface Methods { error?: string; playwright?: Summary; cdp?: Summary; pixelsDiffer?: number; identical?: boolean }

/** The --benchmark part of a run's report. */
export interface Bench {
  shots: number; boots: never[]; probes?: Probe[]; methods?: Methods;
  warm?: Record<string, { prepare: Summary; screenshot: Summary; failures: number }>;
  warmAll?: { prepare: Summary; screenshot: Summary; failures: number; shots: number };
  phases?: Record<string, Summary>; drawsDuringScreenshot?: Summary; clockBefore?: ClockSnap; clockAfter?: ClockSnap; sceneDrawsWarm?: number;
}

/** run.json's head. */
export interface Run {
  id: string; set: string; device: string; viewport: { w: number; h: number; dpr: number }; commit: string; browser: string; sandbox: boolean; renderer: string | null;
  facts: Facts; base: string; serverMs: number; bootMs: number; marks: Opened['marks']; startedAt: string;
  pageErrors?: Opened['errors']; totalMs?: number; benchmark?: Bench;
}
