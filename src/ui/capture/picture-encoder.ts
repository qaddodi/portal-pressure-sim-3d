// The one picture encoder of the page (picture-encode.ts): a finished canvas is encoded as a PNG or JPEG in a worker where the browser has one, else by `toBlob` on the page's thread as
// before. Settings > Capture screen and the audit capture (debug/audit/capture-shot.ts) share it. Safari's `canvas.toBlob` does its work on the page's own thread (about 100 ms for an
// iPhone-sized picture, a few hundred ms for a laptop's), which freezes the page; here the page only hands a bitmap over.
import { CanvasEncoder, type EncodeWorkerLike } from './picture-encode.ts';

/** `toBlob` on the page's thread, the way the picture was always encoded: the bytes, or null when the browser gave none. */
export const pageEncode = (c: HTMLCanvasElement, type: string, quality?: number): Promise<Uint8Array | null> =>
  new Promise<Blob | null>((ok) => c.toBlob(ok, type, quality)).then(async (b) => (b ? new Uint8Array(await b.arrayBuffer()) : null));

export const pictureEncoder = new CanvasEncoder<HTMLCanvasElement>({
  make: (): EncodeWorkerLike | null => (typeof Worker === 'undefined' || typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined' ? null
    : new Worker(new URL('./picture-encode-worker.ts', import.meta.url), { type: 'module' })),
  bitmapOf: (c) => createImageBitmap(c),
  fallback: pageEncode,
});
