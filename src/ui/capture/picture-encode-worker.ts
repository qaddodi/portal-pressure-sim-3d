// The picture's encoder, off the page's thread (picture-encode.ts): a bitmap of the finished screen comes in, a JPEG or PNG goes back as bytes. Safari's `canvas.toBlob` encodes on the
// page's own thread, where the call itself held it about 100 ms for one 880 x 1472 picture in his iPhone run of 12 Dec (timing.csv `enc_start_ms`); here the page only hands the bitmap over.
// Pure of the page: it reads nothing of the app.
interface Ask { id: number; bitmap: ImageBitmap; type: string; quality?: number }

// (a browser that cannot draw into an OffscreenCanvas here, or cannot encode one, says so once: the page then encodes as it always did)
const able = typeof OffscreenCanvas !== 'undefined' && typeof OffscreenCanvas.prototype.convertToBlob === 'function';
let canvas: OffscreenCanvas | null = null;

// (one picture at a time: they share the one canvas, and a shot that took 90 ms was drawn onto it while the one before was still being encoded, which took 220 to 480 ms. The page asks one
//  after another and the queue answers in the same order, so a picture waits only for the ones it came after)
let queue: Promise<void> = Promise.resolve();

self.onmessage = (e: MessageEvent<Ask>): void => {
  const { id, bitmap, type, quality } = e.data;
  queue = queue.then(async () => {
    try {
      // (one canvas for the batch: every picture of a run is the same size)
      if (!canvas || canvas.width !== bitmap.width || canvas.height !== bitmap.height) canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas context in the worker');
      // ('copy': the whole canvas takes the picture, nothing of the one before is left under it)
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const blob = await canvas.convertToBlob({ type, ...(quality === undefined ? {} : { quality }) });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      postMessage({ id, bytes }, { transfer: [bytes.buffer] });
    } catch (err) {
      try { bitmap.close(); } catch { /* (already let go) */ }
      postMessage({ id, error: String((err as Error)?.message ?? err) });
    }
  });
};
postMessage({ ready: able });
