// A TIFF at the journal's resolution: 8-bit RGB with its sRGB profile, LZW with the horizontal predictor, in strips. Pure: pixels in, bytes out (tests/paper-figure.test.ts).

import { srgbProfile } from './srgb-icc.ts';

/** TIFF's LZW (most significant bit first, the code width stepping up one code early). */
export function lzw(data: Uint8Array): Uint8Array {
  let out = new Uint8Array(Math.max(1024, (data.length >> 2) + 16)), len = 0, acc = 0, bits = 0, width = 9, next = 258;
  const table = new Map<number, number>();
  const push = (b: number): void => {
    if (len === out.length) { const more = new Uint8Array(out.length * 2); more.set(out); out = more; }
    out[len++] = b;
  };
  const emit = (code: number): void => {
    acc = (acc << width) | code; bits += width;
    while (bits >= 8) { bits -= 8; push((acc >>> bits) & 255); }
    acc &= (1 << bits) - 1;
  };
  emit(256);
  if (data.length) {
    let w = data[0]!;
    for (let i = 1; i < data.length; i++) {
      const k = data[i]!, key = w * 256 + k, code = table.get(key);
      if (code !== undefined) { w = code; continue; }
      emit(w); table.set(key, next++); w = k;
      if (next === 4094) { emit(256); table.clear(); next = 258; width = 9; }
      else if (next === 1 << width) width++;
    }
    emit(w);
    // (the reader adds a last entry on that code too, and may step its width before the end code)
    if (++next === 1 << width && width < 12) width++;
  }
  emit(257);
  if (bits) push((acc << (8 - bits)) & 255);
  return out.subarray(0, len);
}

const STRIP_ROWS = 64;
const u16 = (v: number): number[] => [v & 255, (v >>> 8) & 255];
const u32 = (v: number): number[] => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];

/** `rgba` (w × h × 4, alpha dropped) as a little-endian TIFF. `pause` is awaited between strips so a long file does not hold the page. */
export async function tiff(rgba: Uint8ClampedArray | Uint8Array, w: number, h: number, dpi: number, pause: () => Promise<void> = async () => {}): Promise<Uint8Array> {
  const strips: Uint8Array[] = [];
  for (let y0 = 0; y0 < h; y0 += STRIP_ROWS) {
    const rows = Math.min(STRIP_ROWS, h - y0), rgb = new Uint8Array(rows * w * 3);
    for (let r = 0; r < rows; r++) {
      let from = (y0 + r) * w * 4, to = r * w * 3, pr = 0, pg = 0, pb = 0;
      for (let x = 0; x < w; x++, from += 4) {
        const cr = rgba[from]!, cg = rgba[from + 1]!, cb = rgba[from + 2]!;
        rgb[to++] = (cr - pr) & 255; rgb[to++] = (cg - pg) & 255; rgb[to++] = (cb - pb) & 255;
        pr = cr; pg = cg; pb = cb;
      }
    }
    strips.push(lzw(rgb));
    await pause();
  }
  const n = strips.length, TAGS = 14, ifdAt = 8, icc = srgbProfile(), ifdLen = 2 + TAGS * 12 + 4;
  const bitsAt = ifdAt + ifdLen, xAt = bitsAt + 6, yAt = xAt + 8, offAt = yAt + 8, cntAt = offAt + (n > 1 ? n * 4 : 0), iccAt = cntAt + (n > 1 ? n * 4 : 0), dataAt = iccAt + icc.length;
  const offsets: number[] = [];
  let at = dataAt;
  for (const s of strips) { offsets.push(at); at += s.length; }
  const tag = (id: number, type: number, count: number, value: number): number[] => [...u16(id), ...u16(type), ...u32(count), ...(type === 3 && count === 1 ? [...u16(value), 0, 0] : u32(value))];
  const head = [
    0x49, 0x49, 42, 0, ...u32(ifdAt), ...u16(TAGS),
    ...tag(256, 4, 1, w), ...tag(257, 4, 1, h), ...tag(258, 3, 3, bitsAt), ...tag(259, 3, 1, 5), ...tag(262, 3, 1, 2),
    ...tag(273, 4, n, n > 1 ? offAt : offsets[0]!), ...tag(277, 3, 1, 3), ...tag(278, 4, 1, STRIP_ROWS), ...tag(279, 4, n, n > 1 ? cntAt : strips[0]!.length),
    ...tag(282, 5, 1, xAt), ...tag(283, 5, 1, yAt), ...tag(296, 3, 1, 2), ...tag(317, 3, 1, 2), ...tag(34675, 7, icc.length, iccAt), ...u32(0),
    ...u16(8), ...u16(8), ...u16(8), ...u32(dpi), ...u32(1), ...u32(dpi), ...u32(1),
    ...(n > 1 ? [...offsets.flatMap(u32), ...strips.flatMap((s) => u32(s.length))] : []),
  ];
  const file = new Uint8Array(at);
  file.set(head);
  file.set(icc, iccAt);
  strips.forEach((s, i) => file.set(s, offsets[i]!));
  return file;
}
