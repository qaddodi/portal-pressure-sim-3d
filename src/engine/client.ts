// The page's end of the simulation worker. It owns the worker, sends actions, matches answers to requests by reqId, and hands every
// engine frame to `onFrame`. A WorkerLike can be a real Worker or (in tests, and as the fallback) the host running on this thread.
import type { FromWorker, ToWorker, EngineFrame } from './hales/host/protocol.d.ts';

export interface WorkerLike {
  postMessage(msg: unknown, transfer?: Transferable[]): void;
  terminate?(): void;
  onmessage: ((e: { data: FromWorker }) => void) | null;
  onerror?: ((e: unknown) => void) | null;
  onmessageerror?: ((e: unknown) => void) | null;
}

export interface ClientHandlers {
  /** `foreign`: the worker holds a patient the page turned down (see `onForeignPatient`); the frame is for nobody on screen, so the page takes in nothing of it (it only acknowledges the paint). */
  onFrame(f: EngineFrame, foreign?: boolean): void;
  onCrash(message: string): void;
  /** The page's real-time wait (`clock.afterReal`, never scaled): runs fn once after ms and returns how to cancel it. Without it nothing times out (tests that need no watchdog). */
  after?(fn: () => void, ms: number): () => void;
  /** Told true when requests were waiting and the worker went silent for `stallMs`, false at the next sign of life. */
  onStall?(stalled: boolean): void;
  /** How long a worker may say nothing while a request waits before every waiting request is rejected as stalled. Default `STALL_MS`. */
  stallMs?: number;
  /** A patient switch the stall gave up on has been answered after all, and no other switch waits: the worker now holds a patient the page said it could not open, while every label still names the one before.
   *  The page puts the labelled patient back in the worker and resolves true; a false or a throw leaves the worker unusable, so the client crashes (the page never shows one patient under another's name). */
  onForeignPatient?(): Promise<boolean>;
}

/** A worker that has said nothing at all (no frame, no step, no answer) for this long while a request waits is stalled: the request is rejected, so a card never hangs for ever (review 3 Dec, item 8). */
export const STALL_MS = 15000;

type Reply = Extract<FromWorker, { reqId: number }>;
/** One slide of a 'sequence': the model's fingerprint (the readings a table or a handout prints) and the parameters it ended on. */
export interface SeqStep { type: 'seqStep'; reqId: number; i: number; fp: Record<string, number | null>; params: unknown; [k: string]: unknown }

export class EngineClient {
  private nextId = 1;
  private waiting = new Map<number, { resolve(m: FromWorker): void; reject(e: Error): void; stall?(e: Error): void }>();
  private steps = new Map<number, (m: SeqStep) => void>();
  private worker: WorkerLike;
  private h: ClientHandlers;
  /** Why the worker is gone, once it is: every later request is refused with it at once (nothing waits on a worker that will not answer). */
  private dead: Error | null = null;
  private cancelWatch: (() => void) | null = null;
  private stalled = false;
  /** `preset` requests (a patient switch) not yet answered, those the stall rejected included: the worker goes on with them, so it answers them late (`lost`).
   *  The worker answers in the order it works, so a frame that arrives while one is pending was built for the patient before it. */
  private switches = 0;
  private lost = new Set<number>();
  /** The worker holds a patient the page turned down and the page is putting its own back: frames of these moments are the wrong patient's. */
  private foreign = false;
  constructor(worker: WorkerLike, h: ClientHandlers) {
    this.worker = worker; this.h = h;
    worker.onmessage = (e) => this.receive(e.data);
    // A worker that could not load or threw (error), or sent what the page cannot read (messageerror), is a crash like the worker's own 'crash' message:
    // the status says so and every request still waiting is rejected, so the boot (and any card awaiting an answer) never hangs on it.
    worker.onerror = (e) => { (e as { preventDefault?: () => void } | null)?.preventDefault?.(); this.crash(`The simulation worker failed: ${String((e as { message?: string } | null)?.message || 'it could not be loaded or it stopped')}`); };
    worker.onmessageerror = () => this.crash('The simulation worker sent a message the page could not read.');
  }

  /** Whether a patient switch has been asked and not answered: frames that arrive now belong to the patient being left (the page's epoch; adoptFrame ignores their parameters). */
  get switching(): boolean { return this.switches > 0; }

  /** Fire and forget. */
  send(msg: ToWorker) { if (!this.dead) this.worker.postMessage(msg); }

  /** Send a message the worker answers (it carries a reqId back); resolves with the answer, rejects with the worker's error. */
  request<T extends FromWorker = FromWorker>(msg: ToWorker): Promise<T> {
    const reqId = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      if (this.dead) { reject(this.dead); return; }
      const isSwitch = msg.type === 'preset';
      if (isSwitch) this.switches++;
      this.waiting.set(reqId, {
        resolve: (m) => { if (isSwitch) this.switches--; (resolve as (m: FromWorker) => void)(m); },
        reject: (e) => { if (isSwitch) this.switches--; reject(e); },
        // (a stall rejects the page's wait, never the worker's work: it will still load that patient, so the switch stays counted until it answers, and `take` hears how it ended)
        stall: isSwitch ? (e) => { this.lost.add(reqId); reject(e); } : undefined,
      });
      this.worker.postMessage({ ...msg, reqId });
      this.watch();
    });
  }

  /** A chain of steps worked out off screen, each from the one before (preset, params, days…): the worker posts each as it is ready; this resolves with all of them. */
  sequence(steps: unknown[], base?: unknown): Promise<SeqStep[]> {
    const reqId = this.nextId++, got: SeqStep[] = [];
    return new Promise<SeqStep[]>((resolve, reject) => {
      if (this.dead) { reject(this.dead); return; }
      this.steps.set(reqId, (m) => { got[m.i] = m; });
      this.waiting.set(reqId, { resolve: () => { this.steps.delete(reqId); resolve(got); }, reject: (e) => { this.steps.delete(reqId); reject(e); } });
      this.worker.postMessage({ type: 'sequence', steps, base, reqId });
      this.watch();
    });
  }

  /** (Re)starts the silence watch: it runs while a request waits and any message from the worker restarts it. */
  private watch() {
    this.cancelWatch?.(); this.cancelWatch = null;
    const after = this.h.after;
    if (!after || this.dead || this.waiting.size === 0) return;
    this.cancelWatch = after(() => {
      this.cancelWatch = null;
      if (this.dead || this.waiting.size === 0) return;
      this.stalled = true;
      this.h.onStall?.(true);
      const err = new Error(`The simulation did not answer for ${Math.round((this.h.stallMs ?? STALL_MS) / 1000)} s.`);
      const all = [...this.waiting.values()]; this.waiting.clear(); this.steps.clear();
      for (const w of all) { if (w.stall) w.stall(err); else w.reject(err); }
    }, this.h.stallMs ?? STALL_MS);
  }

  private receive(m: FromWorker) {
    if (this.stalled) { this.stalled = false; this.h.onStall?.(false); }
    try { this.take(m); } finally { this.watch(); }
  }

  private take(m: FromWorker) {
    if (m.type === 'frame') { this.h.onFrame(m, this.foreign); return; }
    if (m.type === 'seqStep') { this.steps.get(m.reqId)?.(m as unknown as SeqStep); return; }
    if (m.type === 'crash') { this.crash(m.message); return; }
    const reqId = (m as { reqId?: number }).reqId;
    if (reqId == null) return;
    if (this.lost.delete(reqId)) { this.switches--; if (m.type === 'presetLoaded') this.putBack(); return; }
    const w = this.waiting.get(reqId);
    if (!w) return;
    this.waiting.delete(reqId);
    if (m.type === 'error') w.reject(new Error(m.message)); else w.resolve(m as Reply);
  }

  /** A switch the page gave up on was loaded by the worker after all. When no other switch waits (one that does will settle which patient the worker holds), the worker holds a patient the page turned down
   *  while every label names the one before: frames are marked `foreign` until the page has put its patient back, and a page that cannot crashes the client rather than show one patient under another's name. */
  private putBack() {
    if (this.dead || this.switches > 0) return;
    this.foreign = true;
    let done: Promise<boolean>;
    try { done = this.h.onForeignPatient ? this.h.onForeignPatient() : Promise.resolve(false); } catch { done = Promise.resolve(false); }
    done.catch(() => false).then((ok) => {
      this.foreign = false;
      if (!ok) this.crash('The simulation is on a different patient than the one shown, and could not go back. Reload to carry on.');
    });
  }

  /** The worker is gone (its own crash message, an error event, a boot that never answered): tell the app once, then fail everything that waits. */
  crash(message: string) {
    if (this.dead) return;
    this.dead = new Error(message);
    this.h.onCrash(message);
    this.failAll(this.dead);
  }

  private failAll(err: Error) { const all = [...this.waiting.values()]; this.waiting.clear(); for (const w of all) w.reject(err); this.lost.clear(); this.switches = 0; }

  dispose() { this.cancelWatch?.(); this.cancelWatch = null; this.dead ??= new Error('engine client disposed'); this.failAll(this.dead); this.worker.onerror = null; this.worker.onmessageerror = null; this.worker.terminate?.(); this.worker.onmessage = null; }
}

// What the page tells the engine about itself (review 3 Dec, item 5; the worker has listened since "Holding 120 Hz, always" §3.2, and nothing ever spoke). It lives here, not in a file of its own: the boot entry's file count is at its ceiling.
//  - `visibility`: sent when the page is hidden (visibilitychange, pagehide) and shown again (visibilitychange, pageshow), and once at the start when it opens hidden. A hidden page used to keep the
//    worker ticking every 33 ms and posting a frame about every 95 ms for nobody.
//  - `ackPaint` / `painted`: the page switches acknowledgement on, and says `painted` once the clock has drawn the frame it was given (the clock's last phase), so the worker never builds a frame the
//    page could not paint (and holds a slider's input for the paint, at most ACK_MAX_MS in the worker). A hidden page paints nothing; the worker is not ticking then and the cap covers the rest.
export interface PageTarget {
  visibilityState?: string;
  addEventListener(type: string, fn: (e: unknown) => void): void;
  removeEventListener(type: string, fn: (e: unknown) => void): void;
}
export interface PageLink {
  /** Call after each engine frame the page has taken in: `painted` goes once the clock has drawn it. */
  framed(): void;
  dispose(): void;
}

/** `send` posts to the worker; `doc` and `win` are the page's document and window (injected in tests); `afterPaint(fn)` runs fn once after the clock's next drawn frame. */
export function linkPage(send: (m: ToWorker) => void, doc: PageTarget, win: PageTarget, afterPaint: (fn: () => void) => void): PageLink {
  let hiddenNow = false, waiting = false, dead = false;
  const tell = (visible: boolean) => { if (visible === !hiddenNow && sent) return; hiddenNow = !visible; sent = true; send({ type: 'visibility', visible }); };
  let sent = false;
  const onVis = () => tell(doc.visibilityState !== 'hidden');
  const onHide = () => tell(false);
  const onShow = () => tell(true);
  doc.addEventListener('visibilitychange', onVis);
  win.addEventListener('pagehide', onHide);
  win.addEventListener('pageshow', onShow);
  if (doc.visibilityState === 'hidden') tell(false);
  send({ type: 'ackPaint', on: true });
  return {
    framed() {
      if (waiting || dead) return;
      waiting = true;
      afterPaint(() => { waiting = false; if (!dead) send({ type: 'painted' }); });
    },
    dispose() {
      dead = true;
      doc.removeEventListener('visibilitychange', onVis);
      win.removeEventListener('pagehide', onHide);
      win.removeEventListener('pageshow', onShow);
      send({ type: 'ackPaint', on: false });
    },
  };
}
