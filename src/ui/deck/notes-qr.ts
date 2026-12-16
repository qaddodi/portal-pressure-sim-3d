// Minimal pure-TypeScript ISO/IEC 18004 QR Code SVG encoder (Byte mode, ECC Level L, Versions 2-6).
// Used on printed lecture-note covers to deep-link back to the interactive 3D talk on any phone or tablet.

/** GF(256) exp/log tables with primitive polynomial 0x11d. */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, v = 1; i < 255; i++) {
  EXP[i] = v;
  EXP[i + 255] = v;
  LOG[v] = i;
  v <<= 1;
  if (v & 0x100) v ^= 0x11d;
}
const gfMul = (a: number, b: number): number => (a && b ? EXP[LOG[a]! + LOG[b]!]! : 0);

/** Reed-Solomon generator polynomial of degree `ec`. */
function rsGen(ec: number): Uint8Array {
  let g = new Uint8Array([1]);
  for (let i = 0; i < ec; i++) {
    const next = new Uint8Array(g.length + 1);
    for (let j = 0; j < g.length; j++) {
      next[j]! ^= g[j]!;
      next[j + 1]! ^= gfMul(g[j]!, EXP[i]!);
    }
    g = next;
  }
  return g;
}

/** Reed-Solomon remainder of `data` divided by generator of degree `ec`. */
function rsEncode(data: Uint8Array, ec: number): Uint8Array {
  const gen = rsGen(ec);
  const rem = new Uint8Array(ec);
  for (const byte of data) {
    const factor = byte ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[ec - 1] = 0;
    for (let j = 0; j < ec; j++) rem[j]! ^= gfMul(gen[j + 1]!, factor);
  }
  return rem;
}

/** Version specs for ECC Level L (single block versions 2..5, two blocks for version 6). */
interface VerSpec { v: number; size: number; dataBytes: number; ecPerBlock: number; blocks: number; align: readonly number[] }
const VERSIONS: readonly VerSpec[] = [
  { v: 2, size: 25, dataBytes: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
  { v: 3, size: 29, dataBytes: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
  { v: 4, size: 33, dataBytes: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
  { v: 5, size: 37, dataBytes: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
  { v: 6, size: 41, dataBytes: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
];

/** Encodes UTF-8 `text` into a square boolean matrix (size x size) with mask 0 (ECC Level L). */
export function qrMatrix(text: string): { size: number; dark: Uint8Array } {
  const bytes = new TextEncoder().encode(text);
  // Byte mode header: 4-bit mode (0100) + 8-bit length + payload + 4-bit terminator
  const spec = VERSIONS.find((s) => bytes.length + 2 <= s.dataBytes) ?? VERSIONS.at(-1)!;
  const payload = bytes.slice(0, spec.dataBytes - 2);
  const bits: number[] = [];
  const push = (val: number, len: number): void => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(0b0100, 4);
  push(payload.length, 8);
  for (const b of payload) push(b, 8);
  push(0, Math.min(4, spec.dataBytes * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < bits.length / 8; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b]!;
    data[i] = v;
  }
  const pad = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < spec.dataBytes; i++, p ^= 1) data[i] = pad[p]!;

  // Interleave data and EC codewords across blocks
  const bSize = spec.dataBytes / spec.blocks;
  const dBlocks: Uint8Array[] = [];
  const eBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.subarray(b * bSize, (b + 1) * bSize);
    dBlocks.push(slice);
    eBlocks.push(rsEncode(slice, spec.ecPerBlock));
  }
  const codewords: number[] = [];
  for (let i = 0; i < bSize; i++) for (const blk of dBlocks) codewords.push(blk[i]!);
  for (let i = 0; i < spec.ecPerBlock; i++) for (const blk of eBlocks) codewords.push(blk[i]!);

  const N = spec.size;
  const dark = new Uint8Array(N * N);
  const fn = new Uint8Array(N * N);
  const setFn = (r: number, c: number, isDark: boolean): void => {
    if (r >= 0 && r < N && c >= 0 && c < N) { fn[r * N + c] = 1; dark[r * N + c] = isDark ? 1 : 0; }
  };

  // Finder patterns + separators
  const finder = (r0: number, c0: number): void => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const in7 = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const on = in7 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(r0 + dr, c0 + dc, on);
      }
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);

  // Alignment pattern (bottom-right)
  const ar = spec.align[1]!, ac = spec.align[1]!;
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      setFn(ar + dr, ac + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
    }
  }

  // Timing patterns + dark module
  for (let i = 8; i < N - 8; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
  setFn(4 * spec.v + 9, 8, true);

  // Reserve format info bits (ECC L = 01, Mask 0 = 000 -> format bits 111011111000100)
  const fmt = 0b111011111000100;
  for (let i = 0; i < 6; i++) setFn(8, i, ((fmt >> (14 - i)) & 1) === 1);
  setFn(8, 7, ((fmt >> 8) & 1) === 1);
  setFn(8, 8, ((fmt >> 7) & 1) === 1);
  setFn(7, 8, ((fmt >> 6) & 1) === 1);
  for (let i = 0; i < 6; i++) setFn(5 - i, 8, ((fmt >> (5 - i)) & 1) === 1);
  for (let i = 0; i < 7; i++) setFn(N - 1 - i, 8, ((fmt >> (14 - i)) & 1) === 1);
  for (let i = 0; i < 8; i++) setFn(8, N - 8 + i, ((fmt >> (7 - i)) & 1) === 1);

  // Place data + EC bits in zigzag columns with Mask 0 ((r + c) % 2 === 0)
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const up = ((right + 1) & 2) === 0;
    for (let step = 0; step < N; step++) {
      const r = up ? N - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (fn[r * N + c]) continue;
        const bit = bitIdx < totalBits ? (codewords[bitIdx >> 3]! >> (7 - (bitIdx & 7))) & 1 : 0;
        bitIdx++;
        dark[r * N + c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
      }
    }
  }
  return { size: N, dark };
}

/** Crisp vector QR SVG (one compound path) for a talk's deep link. */
export function qrSvg(url: string, label = 'Open interactive 3D talk'): string {
  const { size, dark } = qrMatrix(url);
  const quiet = 2, vb = size + quiet * 2;
  const runs: string[] = [];
  for (let r = 0; r < size; r++) {
    let c = 0;
    while (c < size) {
      if (!dark[r * size + c]) { c++; continue; }
      const start = c;
      while (c < size && dark[r * size + c]) c++;
      runs.push(`M${start + quiet} ${r + quiet}h${c - start}v1h-${c - start}Z`);
    }
  }
  return `<svg class="qr-svg" viewBox="0 0 ${vb} ${vb}" role="img" aria-label="${label}"><path d="${runs.join('')}" fill="currentColor"/></svg>`;
}

/** Public app deep link for a talk id. */
export const TALK_QR_BASE = 'https://qaddodi.github.io/portal-pressure-sim-3d/';
export const talkQrUrl = (id: string): string => `${TALK_QR_BASE}?talk=${encodeURIComponent(id)}`;
