// The strand lines packed as two typed arrays (the plate worker makes them; strand-lines.ts lays them on the page as geometry).
import { LINE_MIN_HALF_PX, type StrandLine } from './strands.ts';

/** Each side of a line is at least this many device px wide. */
export const MIN_HALF_PX = LINE_MIN_HALF_PX;
/** One vertex: plate px x, y, an unused z, the normal (x, y), the side (-1 or 1 across the ribbon), the half width in plate px,
 *  the arrival (0 to 1, 1 never), the alpha, the hue, the kind (2 fibre, 3 rim). */
export const LINE_STRIDE = 11;

export interface LineBuffers { data: Float32Array; index: Uint32Array }
/** The lines as two typed arrays the page uses as they are (made in the worker, transferred): a vertex pair for each sample, two triangles for each stretch between samples. */
export function packStrandLines(lines: readonly StrandLine[]): LineBuffers {
  let nv = 0, ni = 0;
  for (const l of lines) { const n = l.x.length; if (n < 2) continue; nv += 2 * n; ni += 6 * (n - 1); }
  const data = new Float32Array(nv * LINE_STRIDE), index = new Uint32Array(ni);
  let v = 0, k = 0;
  for (const l of lines) {
    const n = l.x.length; if (n < 2) continue;
    const base = v;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const o = v * LINE_STRIDE;
      data[o] = l.x[i]!; data[o + 1] = l.y[i]!; data[o + 3] = l.nx[i]!; data[o + 4] = l.ny[i]!; data[o + 5] = side; data[o + 6] = l.hw[i]!; data[o + 7] = l.t[i]!;
      data[o + 8] = l.al; data[o + 9] = l.hue; data[o + 10] = l.layer;
      v++;
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = base + 2 * i, b = a + 1, c = a + 2, d = a + 3;
      index[k++] = a; index[k++] = b; index[k++] = c; index[k++] = b; index[k++] = d; index[k++] = c;
    }
  }
  return { data, index };
}
