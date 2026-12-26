// A kept plate picture packed while it waits (stain-ahead.ts): runs of one pixel as a count and the pixel, the rest as it stands. Lossless, and quick both ways.
// Words: n > 0 is n copies of the next word; n < 0 is the next -n words as they are. The first word is the picture's length in pixels.

import type { PicturePixels } from './mip-chain.ts';

/** A run shorter than this is cheaper left among the pixels as they stand. */
const MIN_RUN = 3;

/** RGBA8 bytes (a length of 4 a pixel, 4-byte aligned) packed; never longer than the picture by more than 3 words. */
export function packPixels(data: Uint8Array | Uint8ClampedArray): Uint8Array {
  if (data.byteLength % 4 !== 0 || data.byteOffset % 4 !== 0) throw new Error('packPixels: not whole aligned pixels');
  const px = new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4), n = px.length;
  const out = new Uint32Array(n + 3);
  let o = 0, i = 0, from = 0;
  out[o++] = n;
  const literals = (to: number): void => {
    if (to === from) return;
    out[o++] = -(to - from);
    out.set(px.subarray(from, to), o);
    o += to - from;
  };
  while (i < n) {
    const v = px[i]!;
    let j = i + 1;
    while (j < n && px[j] === v) j++;
    if (j - i >= MIN_RUN) { literals(i); out[o++] = j - i; out[o++] = v; from = j; }
    i = j;
  }
  literals(n);
  return new Uint8Array(out.buffer.slice(0, o * 4));
}

/** The picture back, byte for byte. */
export function unpackPixels(packed: Uint8Array): Uint8Array {
  const w = new Uint32Array(packed.buffer, packed.byteOffset, packed.byteLength / 4), n = w[0]!, px = new Uint32Array(n);
  let o = 0, i = 1;
  while (o < n) {
    const c = w[i++]! | 0;
    if (c > 0) { px.fill(w[i++]!, o, o + c); o += c; }
    else if (c < 0) { px.set(w.subarray(i, i - c), o); i -= c; o -= c; }
    else throw new Error('unpackPixels: bad stream');
  }
  return new Uint8Array(px.buffer);
}

/** A picture and its levels packed, or unpacked: the same shape, its buffers replaced. */
export const packPicture = (p: PicturePixels): PicturePixels => each(p, packPixels, true);
export const unpackPicture = (p: PicturePixels): PicturePixels => each(p, unpackPixels, false);
function each(p: PicturePixels, f: (d: Uint8Array) => Uint8Array, packed: boolean): PicturePixels {
  return { width: p.width, height: p.height, data: f(p.data), levels: p.levels ? p.levels.map((l) => ({ w: l.w, h: l.h, data: f(l.data) })) : null, packed };
}
