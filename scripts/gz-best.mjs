// The smallest gzip of some bytes the build can make (20 Dec 2026 audit H3): Zopfli, which any gunzip reads, about 3% under zlib level 9 on the baked geometry (the boot's 2,164 kB file pair: 71 kB).
// The page's reader is unchanged; the result is checked to unzip to the same bytes and to be no larger, else zlib's answer stands. Seconds, not milliseconds: bakes only.
import { gunzipSync, gzipSync } from 'node:zlib';
import { gzip } from '@gfx/zopfli';

/** @param {Uint8Array} bytes @param {number} [iterations] @returns {Promise<Buffer>} */
export async function gzipBest(bytes, iterations = 15) {
  const plain = gzipSync(bytes, { level: 9 });
  try {
    const z = await new Promise((done, fail) => gzip(bytes, { numiterations: iterations }, (e, out) => (e ? fail(e) : done(Buffer.from(out)))));
    if (z.length < plain.length && Buffer.compare(gunzipSync(z), Buffer.from(bytes)) === 0) return z;
  } catch (e) { console.warn(`gz-best: zopfli failed (${e}); zlib's answer is used`); }
  return plain;
}
