// The pick of a lane lens's colour across a lobule vessel (Blood origin, First pass): pickStream, moved out of ink.ts as it was, so the ink worker (ink-worker.ts) carries this
// and the colour maths and nothing of the lenses' tables. ink.ts re-exports it: every caller reads the one rule.
import { fromOklab, toOklab, type Lab, type Rgb } from '../lenses/oklab.ts';
import { STREAM_FLOOR, STREAM_SOFT_EDGE } from '../lenses/stream-melt.ts';

const PHI_K = 0.7978846, PHI_C = 0.044715;
/** The normal distribution's cumulative curve (the tanh form: smooth, monotone, 0 to 1). */
const phi = (x: number): number => 0.5 * (1 + Math.tanh(PHI_K * (x + PHI_C * x * x * x)));
const LAB = new WeakMap<readonly number[], Lab>();
const labOf = (c: Rgb): Lab => { let l = LAB.get(c); if (!l) { l = toOklab(c); LAB.set(c, l); } return l; };
const SH: number[] = [], LAB_OUT: Lab = [0, 0, 0];
/** The colour at `across` (-1 .. 1) of a set of streams laid side by side, each as wide as its weight: its colour into `out`. inkAcross's own pick, for a caller that keeps a place's streams
 *  (lobule3d.ts writeInk keeps them per place along a vessel: worked out again for every vertex, they were most of a 45 to 87 ms frame on a lens change, node).
 *  The streams used to be picked whole (the one under `across`), so two neighbouring vertices of different streams made the GPU blend between unrelated colours across the triangle between them
 *  (the rainbow wedge on the portal venule's disc and the speckle at junctions: Mohammad's screenshot, 4 Dec). Now the colour is the streams' own, melted: each stream's coverage under a gaussian of
 *  STREAM_SOFT_EDGE round `across`, taken in order, and each next stream blended into what stands so far along the hue circle (OKLCh), so orange to violet keeps its colour and teal is not a grey
 *  in between. A single stream is its own colour exactly. */
export function pickStream(st: { cols: readonly Rgb[]; w: readonly number[] }, across: number, out: Rgb): Rgb {
  const n = st.w.length;
  let sum = 0; for (let i = 0; i < n; i++) sum += st.w[i]!;
  if (!(sum > 1e-9)) { const c = st.cols[n - 1]!; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return out; }
  const f = ((Number.isFinite(across) && Math.abs(across) <= 1 ? across : 0) + 1) / 2;
  SH.length = n;
  for (let i = 0; i < n; i++) SH[i] = st.w[i]! / sum;
  // (a stream that is there is never drawn narrower than the floor: the widest gives the width)
  for (let i = 0; i < n; i++) {
    const v = SH[i]!;
    if (v <= 0.004 || v >= STREAM_FLOOR) continue;
    let big = 0; for (let j = 1; j < n; j++) if (SH[j]! > SH[big]!) big = j;
    const need = STREAM_FLOOR - v;
    if (SH[big]! - need >= STREAM_FLOOR) { SH[big] = SH[big]! - need; SH[i] = STREAM_FLOOR; }
  }
  // (the first and last stream that is there reach out past the walls: a stream that is not in the vessel never colours it)
  let first = 0, last = n - 1;
  while (first < n - 1 && !(SH[first]! > 1e-9)) first++;
  while (last > first && !(SH[last]! > 1e-9)) last--;
  let lo = -1e3, edge = 0, L = 0, A = 0, B = 0, tot = 0;
  for (let i = 0; i <= last; i++) {
    edge += SH[i]!;
    if (i < first) continue;
    if (i === first) lo = -1e3;
    const hi = i === last ? 1e3 : edge, cov = phi((hi - f) / STREAM_SOFT_EDGE) - phi((lo - f) / STREAM_SOFT_EDGE);
    lo = hi;
    if (cov <= 1e-6) continue;
    const o = labOf(st.cols[i]!);
    if (tot === 0) { L = o[0]; A = o[1]; B = o[2]; tot = cov; continue; }
    const t = cov / (tot + cov); tot += cov;
    const c0 = Math.hypot(A, B), c1 = Math.hypot(o[1], o[2]), h0 = Math.atan2(B, A);
    let dh = Math.atan2(o[2], o[1]) - h0;
    if (dh > Math.PI) dh -= 2 * Math.PI; else if (dh < -Math.PI) dh += 2 * Math.PI;
    const C = c0 + (c1 - c0) * t, H = h0 + dh * t;
    L += (o[0] - L) * t; A = C * Math.cos(H); B = C * Math.sin(H);
  }
  LAB_OUT[0] = L; LAB_OUT[1] = A; LAB_OUT[2] = B;
  const c = fromOklab(LAB_OUT);
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
  return out;
}
