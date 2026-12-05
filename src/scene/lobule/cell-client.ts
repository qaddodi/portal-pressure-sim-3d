// The page's side of the cell worker (cell-worker.ts): the cell plate's data (hepatocytes.ts CellData: the distance field, the healthy and the cirrhotic layouts and the morph between
// them) is built off the page's thread and handed over whole, its buffers moved, not copied. iPhone ?perf at 1286beef: the morph alone was built on the page a slice every frame the
// Lobule was shown, 2.7 ms of a typical frame's 6 and the frames held at full rate for it. Null to `done` when there is no worker (node, an old browser, a failed worker): the plate
// then builds on the page in steps, as before.
import type { CellData } from './hepatocytes.ts';

/** The worker's answer: the data, or what went wrong. */
export interface CellReply { data?: CellData; error?: string }
/** The worker as the client uses it (a test hands in a stand-in). */
export interface CellWorkerLike { onmessage: ((e: MessageEvent<CellReply>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; postMessage(m: unknown): void; terminate(): void }

/** Every buffer of the data, each once (the cirrhotic map is also the morph's last keyframe): moved to the page with the answer. */
export function cellDataBuffers(d: CellData): ArrayBuffer[] {
  const out = new Set<ArrayBuffer>();
  const add = (a: ArrayBufferView | undefined): void => { if (a && a.buffer instanceof ArrayBuffer) out.add(a.buffer); };
  add(d.sd); add(d.sdPx); add(d.healthy.ids); add(d.cirrhosis.ids);
  for (const f of d.morph?.frames ?? []) add(f);
  return [...out];
}

export class CellClient {
  private readonly make: () => CellWorkerLike;
  private dead: boolean;
  private w: CellWorkerLike | null = null;
  private done: ((d: CellData | null) => void) | null = null;
  /** `make` makes the worker (a test's stand-in); left out, it is the real cell worker, where the browser has one. */
  constructor(make?: () => CellWorkerLike) {
    this.make = make ?? (() => new Worker(new URL('./cell-worker.ts', import.meta.url), { type: 'module' }));
    this.dead = make ? false : typeof Worker === 'undefined';
  }
  get available(): boolean { return !this.dead; }
  /** Asks for the data once; `done` gets it, or null when the worker cannot make it (the caller builds it itself). The worker is let go after its one answer. */
  ask(done: (d: CellData | null) => void): void {
    if (this.dead || this.done) { if (this.dead) done(null); return; }
    this.done = done;
    const end = (d: CellData | null): void => { const f = this.done; this.done = null; this.w?.terminate(); this.w = null; if (!d) this.dead = true; f?.(d); };
    try {
      const w = this.w = this.make();
      w.onmessage = (e) => end(e.data.data ?? null);
      w.onerror = () => end(null);
      w.postMessage({});
    } catch { end(null); }
  }
  dispose(): void { this.w?.terminate(); this.w = null; this.done = null; }
}
