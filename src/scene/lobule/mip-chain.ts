// The picture's lower levels, made in the worker (Mohammad, 5 Dec 2026, Mac Safari ?perf at 51fc894e: one frame of 107 to 148 ms in "lobule 3d update"
// per stain switch, the GPU making the 13 levels of the 4096 x 2048 strands after the last band). `generateMipmap` blocks the page's thread;
// the same levels are made here from the finished picture and sent a level a step, so no frame waits for them.
// Pure and exact: the same 2 x 2 average of stored bytes (premultiplied, as the bitmap's own) with the same rounding a GPU's box filter gives;
// tests/mip-chain.test.ts compares it with a plain reference.
export interface MipLevel { w: number; h: number; data: Uint8Array }

/** Premultiplies straight RGBA bytes in place (what a canvas holds, and so what a bitmap made from it holds). Rounded to the nearest. */
export function premultiplyInPlace(d: Uint8ClampedArray | Uint8Array): void {
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]!;
    if (a === 255) continue;
    d[i] = Math.round((d[i]! * a) / 255); d[i + 1] = Math.round((d[i + 1]! * a) / 255); d[i + 2] = Math.round((d[i + 2]! * a) / 255);
  }
}

/** The rows of a picture in the other order (`flipY`: a bitmap made with imageOrientation 'flipY' holds the canvas's last row first). A new array. */
export function flipRows(d: Uint8ClampedArray | Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(d.length), row = w * 4;
  for (let y = 0; y < h; y++) out.set(d.subarray((h - 1 - y) * row, (h - y) * row), y * row);
  return out;
}

/** Every level below level 0 (level 1 first, down to 1 x 1): each texel the mean of the 2 x 2 above it, rounded half up, an edge of an odd size repeated. `d0` is level 0 as the GPU holds it. */
export function mipChain(d0: Uint8ClampedArray | Uint8Array, w: number, h: number): MipLevel[] {
  const out: MipLevel[] = [];
  let src: Uint8ClampedArray | Uint8Array = d0, sw = w, sh = h;
  while (sw > 1 || sh > 1) {
    const dw = Math.max(1, sw >> 1), dh = Math.max(1, sh >> 1), dst = new Uint8Array(dw * dh * 4);
    for (let y = 0; y < dh; y++) {
      const y0 = Math.min(2 * y, sh - 1) * sw, y1 = Math.min(2 * y + 1, sh - 1) * sw;
      for (let x = 0; x < dw; x++) {
        const x0 = Math.min(2 * x, sw - 1), x1 = Math.min(2 * x + 1, sw - 1), a = (y0 + x0) * 4, b = (y0 + x1) * 4, c = (y1 + x0) * 4, e = (y1 + x1) * 4, o = (y * dw + x) * 4;
        dst[o] = (src[a]! + src[b]! + src[c]! + src[e]! + 2) >> 2; dst[o + 1] = (src[a + 1]! + src[b + 1]! + src[c + 1]! + src[e + 1]! + 2) >> 2;
        dst[o + 2] = (src[a + 2]! + src[b + 2]! + src[c + 2]! + src[e + 2]! + 2) >> 2; dst[o + 3] = (src[a + 3]! + src[b + 3]! + src[c + 3]! + src[e + 3]! + 2) >> 2;
      }
    }
    out.push({ w: dw, h: dh, data: dst }); src = dst; sw = dw; sh = dh;
  }
  return out;
}

/** What the worker makes of a painted canvas's pixels (`straight`, as getImageData gives them): the levels below the one the bitmap holds, in the bitmap's own order and values. */
export function levelsOfCanvas(straight: Uint8ClampedArray | Uint8Array, w: number, h: number): MipLevel[] {
  premultiplyInPlace(straight);
  return mipChain(flipRows(straight, w, h), w, h);
}

/**
 * A finished picture as the GPU will hold it, in bytes: level 0 (rows last-first, as a 'flipY' bitmap holds them; premultiplied when asked) and, when asked, every level below it.
 * The worker hands these over instead of a bitmap (iPhone ?perf at 00e43f8b, 5 Dec 2026: 170 to 250 ms frames in "lobule 3d update" on each stain switch). A bitmap could only go to the GPU
 * in bands by cutting each band out of it on the page (createImageBitmap with a crop), and WebKit makes each cut a copy of the picture on the page's own thread: 16 cuts of the
 * 4096 x 2048 strands at the start of every upload. Bytes go in bands as they are (a row range of one array, materials/warm.ts), with nothing cut and nothing made on the page.
 */
export interface PicturePixels { width: number; height: number; data: Uint8Array; levels: MipLevel[] | null;
  /** `data` and each level's are packPixels streams, not pixels: unpacked before the picture is laid (pack-pixels.ts) */ packed?: boolean }

/**
 * What the worker makes of a painted canvas's pixels (`straight`, as getImageData gives them, changed in place): the picture's bytes in the GPU's row order,
 * premultiplied or not, with its levels or not.
 */
export function pictureOfCanvas(straight: Uint8ClampedArray | Uint8Array, w: number, h: number, premultiply: boolean, levels: boolean): PicturePixels {
  if (premultiply) premultiplyInPlace(straight);
  const data = flipRows(straight, w, h);
  return { width: w, height: h, data, levels: levels ? mipChain(data, w, h) : null };
}

/** The same picture at half the size: its first lower level becomes the picture. One made without levels stands as it is. */
export function dropTop(p: PicturePixels): PicturePixels {
  const [top, ...rest] = p.levels ?? [];
  return top ? { width: top.w, height: top.h, data: top.data, levels: rest } : p;
}
