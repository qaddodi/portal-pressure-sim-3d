// The page's decoder for the AI exports: a captured JPEG to a small preview (WebP where the browser can write one, else a low-quality JPEG: Safari has long refused WebP in a canvas) and a
// signature of its light and dark (review-model.ts lumaGrid) that survives the encoder's noise. One decode a picture, at the size the preview is, never the full picture twice; the work goes
// through `createImageBitmap` with a resize where the browser takes one, so a big capture is not held at full size. Runs after the capture, never in it.
import { lumaGrid } from './review-model.ts';
import type { ImageTool, Thumb } from './review-pack.ts';

type Surface = HTMLCanvasElement;

// (a page canvas, original only: an OffscreenCanvas is for the workers alone, tests/webgl-budget.test.ts; the preview is small and made after the run)
const surface = (w: number, h: number): Surface => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const encodeTo = (c: Surface, type: string, q: number): Promise<Blob | null> => new Promise((ok) => { c.toBlob((b) => ok(b), type, q); });

/** Preview sizes: a WebP is smaller for its quality, so it gets more pixels; the JPEG fallback is kept small so a pack stays about the same size. */
const SIZES = { webp: { portrait: 220, landscape: 400, quality: 0.7 }, jpeg: { portrait: 168, landscape: 320, quality: 0.55 } } as const;

/** The decoder of this page. The format is chosen on the first picture (a 1 px canvas asked for a WebP and checked by what came back). */
export function browserImageTool(): ImageTool {
  let kind: 'webp' | 'jpeg' | null = null;
  const pick = async (): Promise<'webp' | 'jpeg'> => {
    if (kind) return kind;
    const b = await encodeTo(surface(2, 2), 'image/webp', 0.5);
    kind = b && b.type === 'image/webp' ? 'webp' : 'jpeg';
    return kind;
  };
  return {
    async thumb(jpg, size): Promise<Thumb | null> {
      try {
        const k = await pick(), blob = new Blob([jpg as BlobPart], { type: 'image/jpeg' });
        let w = 0, h = 0, bmp: ImageBitmap;
        if (size && size.w > 0 && size.h > 0) {
          const s = SIZES[k], target = size.h >= size.w ? s.portrait : s.landscape;
          w = Math.min(size.w, target); h = Math.max(1, Math.round((w * size.h) / size.w));
          // (a browser that does not take the resize options gives the picture whole; drawImage below scales it either way)
          bmp = await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' }).catch(() => createImageBitmap(blob));
        } else {
          bmp = await createImageBitmap(blob);
          const s = SIZES[k], target = bmp.height >= bmp.width ? s.portrait : s.landscape;
          w = Math.min(bmp.width, target); h = Math.max(1, Math.round((w * bmp.height) / bmp.width));
        }
        const c = surface(w, h), ctx = c.getContext('2d');
        if (!ctx) { bmp.close(); return null; }
        ctx.drawImage(bmp, 0, 0, w, h); bmp.close();
        const sig = lumaGrid(ctx.getImageData(0, 0, w, h).data, w, h);
        const out = await encodeTo(c, k === 'webp' ? 'image/webp' : 'image/jpeg', SIZES[k].quality);
        if (!out) return null;
        return { bytes: new Uint8Array(await out.arrayBuffer()), type: out.type === 'image/webp' ? 'image/webp' : 'image/jpeg', sig };
      } catch { return null; }
    },
  };
}
