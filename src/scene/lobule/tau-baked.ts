// The collagen's arrival times (collagen-tau.ts) worked out ONCE, when the site is built (scripts/bake-lobule-tau.mjs writes `lobule/collagen-tau.bin`): they depend only on the lobule's fixed
// geometry and the painter's code, and working them out is about 9 s of CPU on a laptop, 20 s and more on a phone (the freeze after load, 1 Dec). The plate worker reads the file instead
// and works them out itself only when there is none (`npm run dev`, a bake that failed, no DecompressionStream). The build hands the page the bake's signature (VITE_LOBULE_TAU): the address
// carries it, so a file from another build is never read, and with no signature nothing is fetched.
/** Where the baked file is, next to the page. */
export const TAU_BAKED = 'lobule/collagen-tau.bin';
const MAGIC = 0x55415450;   // 'PTAU'
const VERSION = 1;
const HEAD = 20;

/** The file's bytes (before gzip): a header (magic, version, size n, the vein's radius it was made for) and the three channels one after another (R, G, B: the bytes pack better than RGBA). */
export function encodeTau(rgba: Uint8Array, n: number, cvR: number): Uint8Array {
  const N = n * n, out = new Uint8Array(HEAD + 3 * N), dv = new DataView(out.buffer);
  dv.setUint32(0, MAGIC, true); dv.setUint32(4, VERSION, true); dv.setUint32(8, n, true); dv.setFloat64(12, cvR, true);
  for (let c = 0; c < 3; c++) { const o = HEAD + c * N; for (let k = 0; k < N; k++) out[o + k] = rgba[4 * k + c]!; }
  return out;
}
/** The RGBA texels again (A whole), or null when the bytes are not a file for this size and this vein. A new array each call (the worker hands its buffer over). */
export function decodeTau(bytes: ArrayBuffer, n: number, cvR: number): Uint8Array | null {
  const N = n * n;
  if (bytes.byteLength !== HEAD + 3 * N) return null;
  const dv = new DataView(bytes);
  if (dv.getUint32(0, true) !== MAGIC || dv.getUint32(4, true) !== VERSION || dv.getUint32(8, true) !== n || dv.getFloat64(12, true) !== cvR) return null;
  const src = new Uint8Array(bytes, HEAD), out = new Uint8Array(4 * N);
  for (let k = 0; k < N; k++) { out[4 * k] = src[k]!; out[4 * k + 1] = src[N + k]!; out[4 * k + 2] = src[2 * N + k]!; out[4 * k + 3] = 255; }
  return out;
}
/** The page's address of the baked file for this build (absolute, so the worker can read it), or undefined with no baked file (no signature from the build, or off a page). */
export function bakedTauUrl(): string | undefined {
  const env = (import.meta as { env?: { BASE_URL?: string; VITE_LOBULE_TAU?: string } }).env;
  const sig = env?.VITE_LOBULE_TAU;
  if (!sig || typeof document === 'undefined') return undefined;
  try { return new URL(`${env?.BASE_URL ?? '/'}${TAU_BAKED}?v=${sig.slice(0, 16)}`, document.baseURI).href; } catch { return undefined; }
}
/** The worker's read of the file: the unzipped bytes, or null on any failure (the worker then works the times out itself). */
export async function readBakedTau(url: string | undefined): Promise<ArrayBuffer | null> {
  if (!url || typeof fetch === 'undefined' || typeof DecompressionStream === 'undefined') return null;
  try {
    const r = await fetch(url);
    if (!r.ok || !r.body) return null;
    return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } catch { return null; }
}
