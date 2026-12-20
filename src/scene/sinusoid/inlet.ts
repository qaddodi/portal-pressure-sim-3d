// The sinusoid's inlet: the last portal venule, its focal narrowing and the funnel into the first channel, as ONE vessel with the sinusoid (docs/approved/sinusoid-inlet.md).
// The inlet is not a part of its own: it is the sinusoid's lumen half width H and Disse width D moved upstream of the junction, here on the CPU and in the vertex shader (sinusoid-shape.ts).
import { UM } from './layout.ts';
import { clamp } from '../../shared/num.ts';

/** Places and sizes (µm): the venule meets the sinusoid at `xJ` (clear of the sieve plates and nuclei, layout.ts SEED),
 *  its lumen is narrowest over `xN` (half length `w`), `patent` its open half width. */
export const INLET = { xJ: -19.5, xN: -27, w: 6, patent: 6.6 } as const;
/** The funnel: the venule becomes the sinusoid over FUNNEL µm before `xJ`. */
export const FUNNEL = 6;
/** A portrait room shows about 37 µm of the sinusoid, so while the inlet is drawn the camera's middle moves this far (µm)
 *  toward the portal end and the throat stays in the room (19 Dec, iPhone). */
export const PORTRAIT_UPSTREAM_UM = 21;
/** The narrowest lumen drawn, as a share of `patent` (the shell's fitted range, sinusoid-shape.ts SHAPE_NODES; the framed tract's least is 0.45). */
export const RN_MIN = 0.4;
/** Where the narrowed venule's name points from (µm off the axis): its leader ends 0.6 inside, in the wall at the narrowing. */
export const WALL_MARK = 8.6;

/** The state it is drawn from (view `cur`, eased): `inl` how much shows, `inr` the lumen at the narrowing against the patent venule's. */
export interface InletState { inl: number; inr: number }
export const INLET_REST: InletState = { inl: 0, inr: 1 };

export const inletOn = (S: Pick<InletState, 'inl'>): boolean => S.inl > 0.004;

const smooth01 = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

/** How much of the vessel at `x` is venule (0 at the junction and in the sinusoid, 1 upstream of the funnel), times how much the inlet shows. */
export const venuleShare = (x: number, S: Pick<InletState, 'inl'>): number => clamp(S.inl, 0, 1) * smooth01((INLET.xJ - x) / FUNNEL);
/** The wall's tissue and the blood's colour blend from the sinusoid's to the venule's over `run` µm upstream of `from`, across the throat: no edge anywhere (19 Dec). */
export const BLEND = { from: INLET.xJ + 4, run: 22 } as const;
export const blendShare = (x: number, S: Pick<InletState, 'inl'>): number => clamp(S.inl, 0, 1) * smooth01((BLEND.from - x) / BLEND.run);
/** The narrowing's profile at `x` (1 over the stenosis, 0 away from it). */
export const stenosisAt = (x: number): number => Math.exp(-(((x - INLET.xN) / INLET.w) ** 4));
/** The lumen at the narrowing as drawn (a share of `patent`). */
export const throatShare = (S: Pick<InletState, 'inr'>): number => clamp(S.inr, RN_MIN, 1);
/** The venule's own lumen half width at `x`, the sinusoid's small waviness left out (it rides on both). */
export const venuleRadius = (x: number, S: Pick<InletState, 'inr'>): number => INLET.patent * (1 - (1 - throatShare(S)) * stenosisAt(x));

/** The sinusoid's rest waviness (sinusoid-shape.ts restHalfW less the lumen). */
const wob = (x: number): number => 0.15 * Math.sin(x * 0.11 + 1.3);

/** The host's width functions with the inlet laid in: the lumen narrows into the venule's, and Disse takes up the difference, so the plates never move (the venule's wall is the band between). */
export interface WidthGeom { halfW(x: number): number; disseW(x: number): number; wallIn(x: number): number; hepIn(x: number): number }
export function inletGeom(base: WidthGeom, S: InletState): WidthGeom {
  const halfW = (x: number): number => {
    const h = base.halfW(x), k = venuleShare(x, S);
    return k <= 0 ? h : h + k * (venuleRadius(x, S) + wob(x) - h);
  };
  const disseW = (x: number): number => (venuleShare(x, S) <= 0 ? base.disseW(x) : base.disseW(x) + base.halfW(x) - halfW(x));
  const wallIn = (x: number): number => halfW(x) + UM.endo;
  return { halfW, disseW, wallIn, hepIn: (x) => wallIn(x) + disseW(x) };
}

/** The flow coordinate's run (µm) over which the blood slows back after the narrowing, deep in the ends' blur upstream (sinusoid3d END_BLUR). */
export const CATCH_UP: readonly [number, number] = [-148, -128];
const STEP = 0.25, X_LO = -260, X_HI = INLET.xJ + 1;
/** Where the blood is for a place `s` in its steady flow: it speeds through the narrowing by the lumen's share (speed times width holds, so it reads as dense there),
 *  and makes the time up over CATCH_UP: `x` is `s` itself outside [CATCH_UP[0], xJ], so nothing wraps or jumps where it can be seen. */
export function inletAlong(S: InletState): (s: number) => number {
  if (!inletOn(S)) return (s) => s;
  // s(x) = x + E(x): E falls through the throat (e < 0) and rises over CATCH_UP by the same amount, so E is 0 on both sides
  const n = Math.round((X_HI - X_LO) / STEP), sx = new Float64Array(n + 1), e = (x: number) => -venuleShare(x, S) * (1 - throatShare(S)) * stenosisAt(x);
  let lost = 0;
  for (let i = 0; i < n; i++) lost -= e(X_LO + (i + 0.5) * STEP) * STEP;
  const [c0, c1] = CATCH_UP, bump = (x: number) => (x > c0 && x < c1 ? Math.sin(Math.PI * (x - c0) / (c1 - c0)) ** 2 : 0);
  let bumpSum = 0;
  for (let i = 0; i < n; i++) bumpSum += bump(X_LO + (i + 0.5) * STEP) * STEP;
  let E = 0;
  sx[0] = X_LO;
  for (let i = 0; i < n; i++) { const xm = X_LO + (i + 0.5) * STEP; E += (e(xm) + (lost / bumpSum) * bump(xm)) * STEP; sx[i + 1] = X_LO + (i + 1) * STEP + E; }
  return (s) => {
    if (s <= sx[0]! || s >= sx[n]!) return s;
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (sx[m]! <= s) lo = m; else hi = m; }
    return X_LO + (lo + (s - sx[lo]!) / (sx[hi]! - sx[lo]!)) * STEP;
  };
}
