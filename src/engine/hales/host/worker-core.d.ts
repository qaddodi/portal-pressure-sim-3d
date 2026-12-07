// The host's entry as the app sees it (worker-core.js is untyped JavaScript); the messages are in protocol.d.ts.
import type { ToWorker } from './protocol.d.ts';

/** One per thread. `post` is the thread's postMessage; `handle` takes one `ToWorker` message and resolves when it is done. */
export interface Core {
  handle(msg: ToWorker): Promise<void>;
  engine(): unknown;
  dispose(): void;
}
/** `post` receives `FromWorker` messages (protocol.d.ts); `M` lets a listener narrow what it takes, as a test's does. */
export function createCore<M = unknown>(post: (msg: M, transfer?: Transferable[]) => void, opts?: { baked?: Map<string, unknown> }): Core;
/** The key a loaded patient's snapshot is kept under (preset id, days or undefined, seed); a build bakes snapshots under it and hands them to createCore as `baked`. */
export function keptKey(id: string, days: number | undefined, seed: number): string;
/** The play bar's step key: one `step` message moves the model this many model seconds on the bedside clock, or this many days on the disease clock, then pauses it. */
export const STEP_HEMO_S: number;
export const STEP_DAYS: number;
