// The picture encoder (docs/snapshot.md): the finished screen is handed to a worker as a bitmap and encoded there, so the page's thread is free (Settings > Capture screen, the audit capture).
// Safari's `canvas.toBlob` does its work on the page's own thread (about 100 ms a picture on an iPhone 18 Pro, the `enc_start_ms` of his 12 Dec run: constant, 76 to 159 ms), where the page
// waited on it before it could begin the next slide. Where the browser has no worker, no OffscreenCanvas encoder or no `createImageBitmap`, the encoder is not used and the picture is
// encoded as before (`fallback`). Pure of the page: the worker, the bitmap and the fallback are handed in, a Node test drives it (tests/picture-encode.test.ts).

export interface EncodeReply { id?: number; bytes?: Uint8Array; error?: string; ready?: boolean }
export interface EncodeWorkerLike {
  postMessage(m: unknown, t?: Transferable[]): void;
  onmessage: ((e: MessageEvent) => void) | null;
  onerror: ((e: ErrorEvent) => void) | null;
  terminate?(): void;
}
/** One picture on its way: its bytes when they are made (null when the encoder gave none), and the moment the canvas has been copied and may be changed or let go. */
export interface Encoding { bytes: Promise<Uint8Array | null>; taken: Promise<void> }
export interface EncoderDeps<C> {
  /** The worker, or null where the browser has none. */
  make(): EncodeWorkerLike | null;
  /** A transferable copy of the canvas as it stands now (`createImageBitmap`); the copy is made when this is called. */
  bitmapOf(c: C): Promise<ImageBitmap>;
  /** The picture encoded on the page's own thread, as before. */
  fallback(c: C, type: string, quality?: number): Promise<Uint8Array | null>;
}

export class CanvasEncoder<C> {
  private w: EncodeWorkerLike | null = null;
  private state: 'new' | 'starting' | 'ready' | 'dead' = 'new';
  private id = 0;
  private readonly pending = new Map<number, (b: Uint8Array | null) => void>();
  /** how many pictures went to the worker and how many were encoded on the page, for the run's README */
  readonly used = { worker: 0, page: 0 };
  private readonly deps: EncoderDeps<C>;
  private readonly waiting: (() => void)[] = [];
  private readonly roomWaiters: (() => void)[] = [];
  constructor(deps: EncoderDeps<C>) { this.deps = deps; }

  /** Starts the worker (once). The first pictures taken before it says it is ready are encoded on the page, so a run never waits for it to load. */
  warm(): void {
    if (this.state !== 'new') return;
    let w: EncodeWorkerLike | null = null;
    try { w = this.deps.make(); } catch { w = null; }
    if (!w) { this.state = 'dead'; this.note(); return; }
    this.w = w; this.state = 'starting';
    w.onmessage = (e) => {
      const d: EncodeReply = e.data;
      if (d.ready !== undefined) { this.state = d.ready ? 'ready' : 'dead'; if (!d.ready) this.stop(); this.note(); return; }
      const ok = d.id === undefined ? undefined : this.pending.get(d.id);
      if (!ok) return;
      this.pending.delete(d.id!);
      this.makeRoom();
      // (a picture the worker could not encode ends its use: the next ones are made on the page)
      if (d.error !== undefined || !d.bytes) { this.state = 'dead'; this.stop(); this.note(); ok(null); return; }
      ok(d.bytes);
    };
    w.onerror = () => { this.state = 'dead'; this.stop(); this.note(); };
  }

  private note(): void { for (const f of this.waiting.splice(0)) f(); }
  private makeRoom(): void { for (const f of this.roomWaiters.splice(0)) f(); }

  /** Ends once fewer than `max` pictures wait in the worker (at once where no worker is used). A run that takes pictures faster than they are encoded would otherwise hand the worker a bitmap
   *  of every one (5 MB each at 880 x 1472) with the page's own canvases beside them: the page of his 13 Dec run of eaf2ff76 was lost. */
  async whenBelow(max: number): Promise<void> {
    while (this.state === 'ready' && this.pending.size >= max) await new Promise<void>((ok) => { this.roomWaiters.push(ok); });
  }

  /** Starts the worker if it is not, and ends once it has said it is ready or cannot be used (at once where that is already so). For a single picture, where the worker has not had a first
   *  picture to warm on: the caller races it with a short wait so a slow worker never holds the picture back. */
  settled(): Promise<void> {
    this.warm();
    if (this.state === 'ready' || this.state === 'dead') return Promise.resolve();
    return new Promise<void>((ok) => { this.waiting.push(ok); });
  }

  private stop(): void {
    const p = [...this.pending.values()];
    this.pending.clear();
    try { this.w?.terminate?.(); } catch { /* (already gone) */ }
    this.w = null;
    for (const ok of p) ok(null);
    this.makeRoom();
  }

  /** Encodes the canvas as it stands now. The copy is made inside this call; `taken` says when it has been, and a canvas must not be changed or let go before that. */
  encode(c: C, type: string, quality?: number): Encoding {
    this.warm();
    const w = this.w;
    if (this.state !== 'ready' || !w) { this.used.page++; return { bytes: this.deps.fallback(c, type, quality), taken: Promise.resolve() }; }
    this.used.worker++;
    const id = ++this.id;
    const bytes = new Promise<Uint8Array | null>((ok) => { this.pending.set(id, ok); });
    const taken = this.deps.bitmapOf(c).then(
      (bitmap) => {
        try { w.postMessage({ id, bitmap, type, ...(quality === undefined ? {} : { quality }) }, [bitmap]); }
        catch { this.pending.get(id)?.(null); this.pending.delete(id); this.makeRoom(); }
      },
      // (the browser would not copy the canvas: this picture is encoded on the page, the canvas is still whole until `taken` ends)
      () => {
        const ok = this.pending.get(id); this.pending.delete(id); this.makeRoom();
        if (ok) { this.used.page++; this.used.worker--; void this.deps.fallback(c, type, quality).then(ok, () => ok(null)); }
      },
    );
    return { bytes, taken };
  }
}
